// Inventory links only. Caller identifies the camp chest and checks eligibility,
// slot compatibility, plot references and item grants. IDs use m.ents hex.
// retrieve/store: chest <-> pack. equip: chest (or pack) -> empty slot.
// exchange: chest <-> occupied slot. unequip: equipped -> chest.
// For exchange/unequip supply the wearer's CurrentTemplate in raw hex.
const L = require('./lsmf.js'), G = require('./graph.js')
const inv = 'game.inventory.', worn = inv+'v0.WieldingComponent'
const last = inv+'v0.WieldedComponent', history = inv+'v0.WieldingHistoryComponent'
const inverse = ['v0.IsCurrent','v0.IsOriginal','v0.IsLatest','v1.IsPrevious']
  .map(k => 'game.'+k+'OwnerComponent')
const none = 0xffffffffffffffffn
function check(ok,why) {
  if (!ok) throw Error('Storage transfer: '+why)
}
function first(entries) {
  const keys = new Set(entries.map(x => x.key))
  let n = 0
  while (keys.has(n)) n++
  return n
}

function inspect(b,plan) {
  const m = L.parse(b), end = m.u(16)+48
  check(end <= b.length && L.checksum(b) === b.readBigUInt64LE(8),'bad NewAge checksum')
  const ix = new Map(m.ents.map((id,i) => [id,i]))
  check(ix.size === m.ents.length,'duplicate IDs')
  function entity(id) {
    check(ix.has(id),'unknown entity')
    return ix.get(id)
  }
  function row(name,size,e) {
    const p = m.col(name,size).get(e)
    check(p !== undefined,'missing '+name)
    return p
  }
  function ref(p,name,size) {
    const t = m.types.get(name), q = m.ref(p)
    check(t?.size === size && q >= t.off && q < t.off+t.n*size &&
      (q-t.off)%size === 0 && q+size <= end,'invalid '+name)
    return q
  }
  function id(p) {
    if (m.ref(p) === -1) return null
    const q = ref(p,'core.v0.EntityId',16)
    return b.toString('hex',q,q+16)
  }
  function range(p,size) {
    const a = m.ref(p), z = m.ref(p+8)
    check(a === -1 ? z === -1 : a <= z && z <= end,'invalid list')
    return m.range(p,size)
  }
  const {character,chest,item,other} = plan
  const who = entity(character), store = entity(chest)
  row('game.character.v0.CharacterComponent',1,who)
  check(!m.own.get('game.character.v0.CharacterComponent').has(store),'expected storage')
  const wanted = new Set([item])
  if (other) wanted.add(other)
  const boxes = new Map(), locations = new Map()
  for (const owner of [who,store]) {
    const p = row(inv+'v0.OwnerComponent',24,owner)
    const entries = range(p,8), main = id(p+16)
    check(entries.length === (owner === who ? 2 : 1),'unsupported inventories')
    for (const q of entries) {
      const bag = entity(id(q)), ownerRef = row(inv+'v1.IsOwnedComponent',8,bag)
      check(id(ownerRef) === m.ents[owner],'incorrect bag owner')
      const name = owner === store ? 'chest' : id(q) === main ? 'pack' : 'gear'
      check(!boxes.has(name) && (owner !== store || id(q) === main),'ambiguous container')
      const box = row(inv+'v1.ContainerComponent',32,bag)
      const info = row(inv+'v1.ContainerDataComponent',8,bag)
      const order = b.readUInt32LE(info+4), keys = range(box,2).map(k => b.readUInt16LE(k))
      const slots = range(box+16,8)
      check(slots.length === keys.length && new Set(keys).size === keys.length,'bad slots')
      const list = slots.map((ptr,i) => {
        const at = ref(ptr,inv+'v0.ContainerSlotData',16)
        check(b.readUInt32LE(at+8) < order,'bad slot order')
        return {key:keys[i],ptr,at,item:id(at)}
      })
      check(first(list) === b.readUInt16LE(info),'stale free slot')
      boxes.set(name,{box,info,order,list,bagRef:q,ownerRef})
    }
  }
  check(boxes.size === 3,'missing container')
  // A second reference outside the requested containers is also a conflict.
  const seen = new Set()
  for (const p of m.col(inv+'v1.ContainerComponent',32).values())
    for (const q of range(p+16,8)) {
      const key = id(ref(q,inv+'v0.ContainerSlotData',16))
      if (!wanted.has(key)) continue
      check(!seen.has(key),'duplicate item')
      seen.add(key)
    }
  for (const [name,box] of boxes) for (const entry of box.list) {
    if (!wanted.has(entry.item)) continue
    const e = entity(entry.item)
    for (const kind of ['NewStack','StackMember','Owner'])
      check(!m.own.get(inv+'v0.'+kind+'Component')?.has(e),'stack or container')
    check(!m.own.get(inv+'v0.WieldingHistoryComponent')?.has(e),'complex wielding history')
    const data = ref(row(inv+'v0.MemberComponent',8,e),inv+'v0.MemberData',16)
    check(id(data) === id(box.bagRef) && b.readUInt16LE(data+8) === entry.key,'member mismatch')
    const w = m.col(worn,8).get(e)
    check(name === 'gear' ? w !== undefined && id(w) === character : w === undefined,'wearer mismatch')
    const h = row('game.v2.OwneeHistoryComponent',24,e)
    const fields = [row('game.v0.OwneeCurrentComponent',8,e),h,h+8,h+16]
    const owners = fields.map(id)
    check(owners[0] === (name === 'chest' ? null : character),'current owner mismatch')
    check(name === 'chest' ? (owners.every(x => !x) || (owners[1] && owners[2])) :
      owners[1] && owners[2] === character,'unsupported history')
    const reverse = inverse.map((type,i) => {
      const col = m.col(type,16)
      check(col.size && col.size === m.types.get(type).n,'unknown owner layout')
      let found = null
      for (const [j,p] of col) for (const q of range(p,8)) if (id(q) === entry.item) {
        check(!found,'duplicate inverse')
        found = {owner:m.ents[j],p,q}
      }
      check((found?.owner ?? null) === owners[i],'unresolved or inconsistent '+type)
      return found
    })
    locations.set(entry.item,{name,e,data,entry,fields,owners,reverse})
  }
  check(locations.size === wanted.size,'item not in selected inventories')
  return {m,end,boxes,locations,row,range}
}

// Repack the three contiguous arrays and corresponding entity maps. A
// last-wearer row occupies 16 bytes and an equipped row occupies 8.
// Never shift a neighbouring type or guess pointers in an unknown schema.
function room(m,end) {
  const t = m.types.get(worn), tail = t.off+t.n*8
  const limit = Math.min(end,...[...m.types.values()].filter(x => x.n && x.off >= tail).map(x => x.off))
  check(limit < end,'cannot establish wearer table boundary')
  return {tail,limit}
}
function repack(state,out,changes) {
  const {m,end} = state, b = m.b
  const tables = [last,history,worn].map((name,i) => {
    const size = i === 2 ? 8 : 16, t = m.types.get(name)
    const rows = new Map([...m.col(name,size)].map(([e,p]) => [e,b.subarray(p,p+size)]))
    const map = m.maps.find(x => x.name === name)
    check(rows.size && rows.size === t.n && map?.n === t.n,'unsupported equipment tables')
    const lv = m.types.get('core.v0.Level')
    const p = m.range(lv.off+16,32).find(q => m.u(q+16) === t.i && m.ref(q) === map.s)
    check(p !== undefined && m.ref(p+8) === map.e,'invalid equipment map')
    return {t,map,p,rows,size}
  })
  for (const {e,equipping,value} of changes) {
    const [remove,add] = equipping ? [tables[0],tables[2]] : [tables[2],tables[0]]
    check(remove.rows.delete(e) && !add.rows.has(e),'expected one wear record')
    add.rows.set(e,value)
  }
  let data = tables[0].t.off, index = tables[0].map.s
  const {tail,limit} = room(m,end)
  for (const {t,map,size} of tables) {
    check(data === t.off && index === map.s,'non-adjacent equipment tables')
    data += t.n*size
    index = map.e
  }
  data = tables[0].t.off
  index = tables[0].map.s
  const directory = end+b.readUInt32LE(32)
  for (const {t,rows,p,size} of tables) {
    const stop = data+rows.size*size
    check(rows.size && stop <= limit && (stop <= tail || b.subarray(tail,stop).every(x => !x)),
      'no space for last-wearer row')
    const meta = directory+48*t.i
    out.writeBigUInt64LE(BigInt(rows.size),meta+32)
    out.writeBigUInt64LE(BigInt(data-48),meta+40)
    out.writeBigUInt64LE(BigInt(index-48),p)
    out.writeBigUInt64LE(BigInt(rows.size),p+24)
    for (const [e,value] of [...rows].sort((a,b) => a[0]-b[0])) {
      out.writeUInt32LE(e,index)
      value.copy(out,data)
      index += 4
      data += size
    }
    out.writeBigUInt64LE(BigInt(index-48),p+8)
  }
  check(index === tables[2].map.e,'map length changed')
  if (data < tail) out.fill(0,data,tail)
  return tables
}

exports.transferStorage = (b,plan) => {
  const {action,item,other,character,slot,template} = plan
  const routes = new Map([['retrieve',['chest','pack']],['store',['pack','chest']],
    ['equip',['chest','gear']],['equipPack',['pack','gear']],
    ['unequip',['gear','chest']],['exchange',['chest','gear']]])
  check(routes.has(action),'unknown action')
  const [src,dst] = routes.get(action), swap = action === 'exchange'
  check(swap ? other && other !== item : other === undefined,'unexpected exchange item')
  if (swap || src === 'gear') check(typeof template === 'string' && /^[a-f0-9]{32}$/.test(template) &&
    !/^0+$/.test(template),'missing wearer template')
  const state = inspect(b,plan), {m,end,boxes,locations,range,row} = state
  const a = boxes.get(src), z = boxes.get(dst), x = locations.get(item), y = locations.get(other)
  check(x.name === src && (!swap || y.name === dst),'wrong source')
  if (dst === 'gear' || src === 'gear') {
    check(Number.isInteger(slot) && slot >= 0 && slot <= 18,'invalid equipment slot')
    if (src === 'gear') check(x.entry.key === slot,'unexpected source slot')
    if (dst === 'gear') check(swap ? y.entry.key === slot : !z.list.some(r => r.key === slot),
      'occupied or incorrect destination')
  }
  // A standalone unequip needs eight additional bytes. Only relocate data
  // when the upstream graph knows every pointer. Re-resolve after growth.
  if (src === 'gear') {
    const {tail,limit} = room(m,end)
    if (limit-tail < 8) {
      const g = G.walk(b)
      check(!g.unknown.size,'cannot grow unknown schema')
      const grow = G.grow(g)
      grow.put(tail,Buffer.alloc(8))
      const built = grow.build()
      const error = G.intact(g,built.b,built,0)
      check(!error,'growth failed: '+error)
      const grown = L.parse(built.b), gap = room(grown,grown.u(16)+48)
      check(gap.limit-gap.tail >= 8,'cannot grow wearer table')
      return exports.transferStorage(built.b,plan)
    }
  }
  const out = Buffer.from(b), extra = [], changes = [], lists = new Map()
  let top = end
  function append(p,bytes) {
    out.writeBigUInt64LE(BigInt(top-48),p)
    out.writeBigUInt64LE(BigInt(top+bytes.length-48),p+8)
    const padding = (8-bytes.length%8)%8
    extra.push(bytes,Buffer.alloc(padding))
    top += bytes.length+padding
  }
  function saveBox(box,added) {
    const keys = Buffer.alloc(box.list.length*2)
    box.list.forEach((r,i) => keys.writeUInt16LE(r.key,2*i))
    append(box.box,keys)
    append(box.box+16,Buffer.concat(box.list.map(r => b.subarray(r.ptr,r.ptr+8))))
    out.writeUInt16LE(first(box.list),box.info)
    out.writeUInt32LE(box.order+added,box.info+4)
  }
  const value = p => b.subarray(p,p+8)
  function edit(p) {
    if (!lists.has(p)) lists.set(p,range(p,8))
    return lists.get(p)
  }
  function move(r,target,name,key) {
    value(target.bagRef).copy(out,r.data)
    out.writeUInt16LE(key,r.data+8)
    const [cur,orig,latest,prev] = r.fields
    const holder = target.ownerRef
    let next
    if (name === 'chest') next = [null,orig,latest,cur]
    else if (!r.owners[2]) next = [holder,holder,holder,null]
    else if (r.name === 'chest') next = [holder,orig,holder,latest]
    else next = [cur,orig,latest,prev]
    for (const [i,p] of next.entries()) {
      const v = p === null ? none : b.readBigUInt64LE(p)
      out.writeBigUInt64LE(v,r.fields[i])
      if (p === r.fields[i] || v === b.readBigUInt64LE(r.fields[i])) continue
      const old = r.reverse[i]
      if (old) {
        const entries = edit(old.p), pos = entries.indexOf(old.q)
        check(pos >= 0,'missing inverse reference')
        entries.splice(pos,1)
      }
      if (v !== none) {
        const owner = p === latest ? r.owners[2] : character
        edit(row(inverse[i],16,m.ents.indexOf(owner))).push(r.entry.at)
      }
    }
    if (name === 'gear') changes.push({e:r.e,equipping:true,value:value(holder)})
    if (r.name === 'gear') changes.push({e:r.e,equipping:false,value:Buffer.from(template,'hex')})
  }
  const key = dst === 'gear' ? slot : first(z.list)
  check(key < 65535,'container full')
  move(x,z,dst,key)
  if (swap) {
    move(y,a,src,x.entry.key)
    value(x.entry.at).copy(out,y.entry.at)
    value(y.entry.at).copy(out,x.entry.at)
  } else {
    a.list.splice(a.list.indexOf(x.entry),1)
    z.list.push({...x.entry,key})
    out.writeUInt32LE(z.order,x.entry.at+8)
    saveBox(a,0)
    saveBox(z,1)
  }
  for (const [p,entries] of lists) append(p,Buffer.concat(entries.map(value)))
  // Never-worn items may have no last-wearer record to convert. Adding
  // a new component needs a complete graph, unlike a bounded repack.
  const insert = dst === 'gear' && !swap && !m.own.get(last)?.has(x.e)
  const tables = changes.length && !insert ? repack(state,out,changes) : []
  out.writeBigUInt64LE(BigInt(top-48),16)
  let result = L.seal(Buffer.concat([out.subarray(0,end),...extra,out.subarray(end)]))
  if (insert) {
    const g = G.walk(result)
    check(!g.unknown.size,'cannot grow unknown schema')
    const grow = G.grow(g)
    grow.have(worn,x.e,Buffer.alloc(8),[[0,m.ref(z.ownerRef)]])
    const built = grow.build()
    const error = G.intact(g,built.b,built,1)
    check(!error,'growth failed: '+error)
    const grown = L.parse(built.b), t = grown.types.get(worn)
    const map = grown.maps.find(v => v.name === worn)
    const pairs = [...grown.col(worn,8)].map(([e,p]) => [e,built.b.readBigUInt64LE(p)])
    check(pairs.length === t.n && t.n === map.n,'invalid new wearer map')
    pairs.sort((a,b) => a[0]-b[0]).forEach(([e,v],i) => {
      built.b.writeUInt32LE(e,map.s+4*i)
      built.b.writeBigUInt64LE(v,t.off+8*i)
    })
    result = L.seal(built.b)
  }
  const after = inspect(result,plan)
  for (const [name,box] of boxes) {
    const next = after.boxes.get(name)
    check(next.list.length === box.list.length && next.order === box.order+Number(!swap && name === dst),
      'container size or order changed')
    box.list.forEach((entry,i) => {
      const expected = swap && entry.item === item ? other : swap && entry.item === other ? item : entry.item
      check(next.list[i].key === entry.key && next.list[i].item === expected,'unexpected container edit')
    })
  }
  for (const [id,r] of locations) {
    const n = after.locations.get(id)
    check(n.name === (id === item ? dst : src) &&
      n.entry.key === (id === item ? key : x.entry.key),'wrong destination')
    const expected = n.name === 'chest' ? [null,r.owners[1],character,character] :
      r.name === 'chest' ? [character,r.owners[1] ?? character,character,r.owners[2]] : r.owners
    check(n.owners.every((owner,i) => owner === expected[i]),'incorrect ownership transition')
  }
  for (const {t,rows,size} of tables) for (const [e,bytes] of rows) {
    const p = after.row(t.name,size,e)
    check(result.subarray(p,p+size).equals(bytes),'equipment map changed')
  }
  return result
}
