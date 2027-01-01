// NewAge only. Caller checks eligibility, plot links, flags and campaign roster.
// Each move names the top-level owners and ALL instance IDs of one stack.
// A destination is always the main pack or camp chest. IDs use L.parse hex.
'use strict'
const L = require('./lsmf')
const I = 'game.inventory.'
const inverse = ['v0.IsCurrent','v0.IsOriginal','v0.IsLatest','v1.IsPrevious']
  .map(k=>'game.'+k+'OwnerComponent')
function check(ok,why) { if (!ok) throw Error('Inventory: '+why) }
function first(slots) {
  let i=0
  while(slots.has(i)) i++
  check(i<65535,'container full')
  return i
}
function read(b) {
  const m=L.parse(b), end=m.u(16)+48, ids=m.ents
  check(end<=b.length && L.checksum(b)===b.readBigUInt64LE(8),'checksum')
  const ix=new Map(ids.map((id,i)=>[id,i]))
  check(ix.size===ids.length,'duplicate entity')
  function row(t,size,j) {
    const p=m.col(t,size).get(j)
    check(p!==undefined && p>=48 && p+size<=end,'missing '+t)
    return p
  }
  function ptr(p,t,size) {
    const a=m.types.get(t), q=m.ref(p)
    check(a?.size===size && q>=a.off && q+size<=Math.min(end,a.off+a.n*size) &&
      (q-a.off)%size===0,'invalid '+t)
    return q
  }
  function range(p,size) {
    const x=m.ref(p), y=m.ref(p+8)
    check(x===-1 ? y===-1 : x<=y && y<=end,'list bounds')
    return m.range(p,size)
  }
  const origin=m.ref(m.types.get('core.v0.Level').off)
  function id(p) {
    if(m.ref(p)===-1) return null
    const q=ptr(p,'core.v0.EntityId',16)
    return b.toString('hex',q,q+16)
  }
  function entity(u) { check(ix.has(u),'unknown entity'); return ix.get(u) }
  function ref(u) {
    if(u===null) return 0xffffffffffffffffn
    const q=origin+entity(u)*16
    check(b.toString('hex',q,q+16)===u,'entity lookup')
    return BigInt(q-48)
  }
  const has=(t,u)=>m.own.get(t)?.has(entity(u))
  const character=u=>has('game.character.v0.CharacterComponent',u)
  const chest=u=>has('game.camp.v1.ChestComponent',u)
  const owner=bag=>id(row(I+'v1.IsOwnedComponent',8,entity(bag)))
  function main(u) {
    const p=row(I+'v0.OwnerComponent',24,entity(u)), bag=id(p+16)
    check(owner(bag)===u && range(p,8).map(id).filter(i=>i===bag).length===1,'bag ownership')
    return bag
  }
  function member(u) {return ptr(row(I+'v0.MemberComponent',8,entity(u)),I+'v0.MemberData',16)}
  const slotsByItem=new Map(), boxes=new Map()
  const key=p=>b.readUInt16LE(p)
  for(const [e,p] of m.col(I+'v1.ContainerComponent',32)) {
    const keys=range(p,2), values=range(p+16,8)
    check(keys.length===values.length,'slot lengths')
    const slots=new Map()
    for(const [i,v] of values.entries()) {
      const q=ptr(v,I+'v0.ContainerSlotData',16), u=id(q), k=key(keys[i])
      check(!slots.has(k),'duplicate slot')
      slots.set(k,q)
      if(u) slotsByItem.set(u,(slotsByItem.get(u)||0)+1)
    }
    boxes.set(ids[e],{p,slots})
  }
  function box(u) {
    const v=boxes.get(u)
    check(v,'missing box')
    if(v.info===undefined) {
      v.info=row(I+'v1.ContainerDataComponent',8,entity(u))
      v.order=m.b.readUInt32LE(v.info+4)
      check(key(v.info)===first(v.slots) && [...v.slots.values()].every(q=>b.readUInt32LE(q+8)<v.order),'stale slots')
    }
    return v
  }
  function locate(u) {
    const p=member(u), bag=id(p), k=key(p+8), at=box(bag).slots.get(k)
    check(at!==undefined,'member mismatch')
    let top=owner(bag), current=bag
    const seen=new Set()
    while(true) {
      check(!seen.has(top) && main(top)===current,'nested bag or equipment mismatch')
      seen.add(top)
      if(character(top)||chest(top)) break
      const a=member(top)
      current=id(a)
      const q=box(current).slots.get(key(a+8))
      check(q!==undefined && id(q)===top && slotsByItem.get(top)===1,'broken nested bag')
      top=owner(current)
    }
    return {bag,k,at,top}
  }
  // Never infer a singleton from an unreadable stack membership table.
  for(const name of ['v0.StackMemberComponent','v0.NewStackComponent']) {
    const table=m.types.get(I+name)
    if(table?.n) check(m.col(I+name,8).size===table.n,'unknown stack layout')
  }
  const grouped=new Map()
  for(const [e,p] of m.col(I+'v0.StackMemberComponent',8)) {
    const root=id(p)
    if(!grouped.has(root)) grouped.set(root,new Set())
    grouped.get(root).add(ids[e])
  }
  function stack(items) {
    const loc=locate(items[0]), root=id(loc.at)
    check(items.includes(root) && slotsByItem.get(root)===1,'missing or duplicate stack root')
    for(const u of items) {
      const p=member(u)
      check(id(p)===loc.bag && key(p+8)===loc.k && (u===root || !slotsByItem.has(u)),'mixed locations')
      check(!has(I+'v0.OwnerComponent',u) && !has(I+'v0.WieldingComponent',u),'container or equipped')
    }
    const group=grouped.get(root)
    if(!group) {
      check(items.length===1 && !has(I+'v0.StackMemberComponent',root) &&
        !has(I+'v0.NewStackComponent',root),'invalid singleton')
    } else {
      check(items.length===group.size && items.every(x=>group.has(x)),'incomplete stack')
      const p=ptr(row(I+'v0.NewStackComponent',8,entity(root)),I+'v0.Stack',32)
      const members=range(p,8).map(id), seen=new Set(), entries=range(p+16,8)
      check(members.length===items.length && new Set(members).size===items.length &&
        members.every(u=>group.has(u)),'invalid roster')
      for(const q of entries) {
        check(key(q)<members.length && b.readUInt32LE(q+4)>0,'invalid quantity')
        seen.add(key(q))
      }
      check(seen.size===members.length,'empty stack member')
    }
    return loc
  }
  const lists=new Map(), reverse=inverse.map(t=>{
    const result=new Map(), col=m.col(t,16)
    check(col.size && col.size===m.types.get(t).n,'unknown ownership layout')
    for(const [e,p] of col) {
      const entries=range(p,8).map(q=>b.readBigUInt64LE(q))
      lists.set(p,entries)
      for(const q of range(p,8)) {
        const u=id(q)
        result.set(u,result.has(u)?false:ids[e])
      }
    }
    return result
  })
  function links(u) {
    const j=entity(u), h=row('game.v2.OwneeHistoryComponent',24,j)
    const fields=[row('game.v0.OwneeCurrentComponent',8,j),h,h+8,h+16]
    const values=fields.map(id)
    check(values.every((x,i)=>(reverse[i].get(u)??null)===x),'inconsistent ownership')
    return {fields,values}
  }
  return {end,character,chest,main,box,stack,links,lists,ref,member,
    list:(i,u)=>row(inverse[i],16,entity(u))}
}
exports.transferInventory=function(b,moves) {
  check(Array.isArray(moves)&&moves.length,'empty plan')
  const s=read(b), out=Buffer.from(b.subarray(0,s.end)), extra=[]
  const touched=new Set(), edited=new Set(), seen=new Set(), expected=new Map()
  let top=s.end
  function append(p,data) {
    const pad=(8-data.length%8)%8
    out.writeBigUInt64LE(BigInt(top-48),p)
    out.writeBigUInt64LE(BigInt(top+data.length-48),p+8)
    extra.push(data,Buffer.alloc(pad))
    top+=data.length+pad
  }
  function edit(i,owner) {
    const p=s.list(i,owner)
    edited.add(p)
    return s.lists.get(p)
  }
  // Each slot record travels with its stack. Only the container indexes
  // and inverse ownership lists change length.
  for(const move of moves) {
    check(move && Object.keys(move).length===3 &&
      ['from','to','items'].every(k=>Object.hasOwn(move,k)),'invalid move')
    const {from,to,items}=move
    check(Array.isArray(items)&&items.length,'missing items')
    for(const u of items) {check(!seen.has(u),'duplicate move'); seen.add(u)}
    const {bag,k,at,top:src}=s.stack(items)
    check(src===from && (s.character(to)||s.chest(to)) && !(s.chest(from)&&s.chest(to)),'wrong route')
    const dst=s.main(to), a=s.box(bag), z=s.box(dst)
    check(dst!==bag && a.slots.delete(k) && z.order<0xffffffff,'invalid destination')
    const slot=first(z.slots)
    z.slots.set(slot,at)
    out.writeUInt32LE(z.order++,at+8)
    touched.add(bag);touched.add(dst)
    for(const u of items) {
      const p=s.member(u)
      out.writeBigUInt64LE(s.ref(dst),p)
      out.writeUInt16LE(slot,p+8)
      const {fields,values}=s.links(u), [cur,orig,last]=values
      check(s.chest(src)?cur===null:cur===src&&last===src,'wrong owner')
      // Camp storage has no current owner. Preserve the latest holder
      // while stored and record that holder as previous on withdrawal.
      let next=values
      if(src!==to) {
        if(s.chest(to)) next=[null,orig,last,cur]
        else if(last===null) {
          check(orig===null && values[3]===null,'ambiguous first owner')
          next=[to,to,to,null]
        } else next=[to,orig,to,last]
      }
      expected.set(u,next)
      for(const [i,v] of next.entries()) {
        const old=values[i]
        if(old===v)continue
        if(old!==null) {
          const list=edit(i,old), pos=list.findIndex(x=>b.toString('hex',Number(x)+48,Number(x)+64)===u)
          check(pos>=0,'missing inverse');list.splice(pos,1)
        }
        if(v!==null) edit(i,v).push(s.ref(u))
        out.writeBigUInt64LE(s.ref(v),fields[i])
      }
    }
  }
  for(const bag of touched) {
    const {p,info,order,slots}=s.box(bag)
    const keys=Buffer.alloc(slots.size*2), refs=Buffer.alloc(slots.size*8)
    let i=0
    for(const [k,q] of slots) {keys.writeUInt16LE(k,2*i);refs.writeBigUInt64LE(BigInt(q-48),8*i++)}
    append(p,keys);append(p+16,refs)
    out.writeUInt16LE(first(slots),info);out.writeUInt32LE(order,info+4)
  }
  for(const p of edited) {
    const entries=s.lists.get(p), raw=Buffer.alloc(entries.length*8)
    entries.forEach((v,i)=>raw.writeBigUInt64LE(v,i*8))
    append(p,raw)
  }
  out.writeBigUInt64LE(BigInt(top-48),16)
  // Reparse the sealed copy before handing it back to the caller.
  const result=L.seal(Buffer.concat([out,...extra,b.subarray(s.end)])), after=read(result)
  for(const {items,to} of moves) {
    const loc=after.stack(items)
    check(loc.top===to && loc.bag===after.main(to),'unexpected destination')
    for(const u of items) check(after.links(u).values.every((v,i)=>v===expected.get(u)[i]),'wrong history')
  }
  for(const bag of touched) {
    const x=s.box(bag), y=after.box(bag)
    check(y.order===x.order && y.slots.size===x.slots.size &&
      [...x.slots].every(([k,q])=>y.slots.get(k)===q),'unexpected slots')
  }
  return result
}
