const test = require('node:test')
const assert = require('node:assert/strict')
const L = require('../src/lsmf.js')
const transfer = require('../src/inventory.js').transferInventory

// Synthetic LSMF. Character 0 has a pack (2) and equipment (3), chest 1
// owns inventory 4, character 9 owns pack 10. With nested=true the chest
// holds bag 11, whose inventory 12 contains stack 5 + 13.
function fixture(nested=false) {
  const b = Buffer.alloc(8192), types = []
  let next = 48
  const alloc = n => { const p=next; next+=n; return p }
  const u = (p,v) => b.writeBigUInt64LE(BigInt(v),p)
  const ref = (p,q) => u(p,q-48)
  function range(p,q,n) {
    ref(p,q)
    ref(p+8,q+n)
  }
  function table(name,size,count,owners) {
    const at = alloc(size*count)
    types.push({name,size,count,owners,at})
    return at
  }
  const level = table('core.v0.Level',32,1)
  const count = nested ? 14 : 11
  const ids = table('core.v0.EntityId',16,count)
  const entity = i => ids+16*i
  range(level,ids,count*16)
  for (let i=0;i<count;i++) b[entity(i)] = i+1
  const inv = 'game.inventory.'
  const owners = nested ? [0,1,9,11] : [0,1,9]
  const bags = nested ? [2,3,4,10,12] : [2,3,4,10]
  const items = nested ? [5,6,7,8,11,13] : [5,6,7,8]
  const component = (name,size,entities) => table(name,size,entities.length,entities)
  const owner = component(inv+'v0.OwnerComponent',24,owners)
  const owned = component(inv+'v1.IsOwnedComponent',8,bags)
  const boxes = component(inv+'v1.ContainerComponent',32,bags)
  const info = component(inv+'v1.ContainerDataComponent',8,bags)
  const slots = table(inv+'v0.ContainerSlotData',16,nested ? 5 : 4)
  const members = component(inv+'v0.MemberComponent',8,items)
  const data = table(inv+'v0.MemberData',16,items.length)
  const worn = component(inv+'v0.WieldingComponent',8,[6,8])
  ref(worn,ids)
  ref(worn+8,ids)
  const cur = component('game.v0.OwneeCurrentComponent',8,items)
  const hist = component('game.v2.OwneeHistoryComponent',24,items)
  const lists = ['Current','Original','Latest','Previous'].map((name,i) =>
    component('game.v'+(i===3?1:0)+'.Is'+name+'OwnerComponent',16,[0,9]))
  component('game.character.v0.CharacterComponent',1,[0,9])
  component('game.camp.v1.ChestComponent',1,[1])
  alloc(5)
  const refs = alloc(8*bags.length)
  owners.forEach((e,i) => {
    const q = refs+(i ? i+1 : 0)*8
    range(owner+24*i,q,i ? 8 : 16)
    ref(owner+24*i+16,entity(bags[i ? i+1 : 0]))
  })
  const contents = [[[7,0]],[[6,1],[8,2]],[[nested ? 11 : 5,0]],[]]
  if (nested) contents.push([[5,0]])
  b.fill(255,cur,cur+8*items.length)
  b.fill(255,hist,hist+24*items.length)
  contents.forEach((entries,i) => {
    ref(refs+8*i,entity(bags[i]))
    ref(owned+8*i,entity([0,0,1,9,11][i]))
    const keys = alloc(8), values = alloc(entries.length*8)
    range(boxes+32*i,keys,entries.length*2)
    range(boxes+32*i+16,values,entries.length*8)
    b.writeUInt32LE(i===1||i===3?0:1,info+8*i)
    b.writeUInt32LE(4,info+8*i+4)
    entries.forEach(([e,key],j) => {
      const k = items.indexOf(e), at = slots+16*k
      b.writeUInt16LE(key,keys+2*j)
      ref(values+8*j,at)
      ref(at,entity(e))
      b.writeUInt32LE(j,at+8)
      ref(members+8*k,data+16*k)
      ref(data+16*k,entity(bags[i]))
      b.writeUInt16LE(key,data+16*k+8)
      if (e>=6 && e<=8) for (const p of [cur+8*k,hist+24*k,hist+24*k+8]) ref(p,ids)
    })
  })
  lists.forEach((p,i) => {
    b.fill(255,p+16,p+32)
    if (i===3) return b.fill(255,p,p+16)
    const q = alloc(24)
    range(p,q,24)
    for (let k=0;k<3;k++) ref(q+8*k,entity(6+k))
  })
  if (nested) {
    ref(members+40,data+80)
    ref(data+80,entity(12))
    const roots = component(inv+'v0.StackMemberComponent',8,[5,13])
    ref(roots,entity(5))
    ref(roots+8,entity(5))
    const stack = table(inv+'v0.Stack',32,1)
    ref(component(inv+'v0.NewStackComponent',8,[5]),stack)
    const roster = alloc(16), quantities = alloc(16)
    range(stack,roster,16)
    range(stack+16,quantities,16)
    ref(roster,entity(5))
    ref(roster+8,entity(13))
    b.writeUInt16LE(1,quantities+8)
    b.writeUInt32LE(3,quantities+4)
    b.writeUInt32LE(7,quantities+12)
  }
  const mapped = types.filter(t => t.owners)
  const maps = alloc(32*mapped.length)
  range(level+16,maps,32*mapped.length)
  mapped.forEach((t,i) => {
    const q = alloc(4*t.count), p = maps+i*32
    t.owners.forEach((e,j) => b.writeUInt32LE(e,q+4*j))
    range(p,q,4*t.count)
    u(p+16,types.indexOf(t))
    u(p+24,t.count)
  })
  b.write('LSMF')
  b.writeUInt32LE(0x08000101,4)
  const names = next
  ref(16,names)
  for (const t of types) {
    t.start = next-names
    next += b.write(t.name,next)
  }
  b.writeUInt32LE(next-names,32)
  b.writeUInt16LE(types.length,36)
  for (const t of types) {
    u(next,t.start)
    b.writeUInt32LE(t.name.length,next+8)
    b.writeUInt32LE(t.size,next+24)
    u(next+32,t.count)
    ref(next+40,t.at)
    next += 48
  }
  const source = L.seal(b.subarray(0,next)), {ents} = L.parse(source)
  return {source,ents,lists,info}
}

function state(b,e) {
  const m = L.parse(b)
  assert.equal(L.checksum(b),b.readBigUInt64LE(8))
  const inv = 'game.inventory.'
  const at = name => m.own.get(name).get(e)
  const id = p => m.ref(p) < 0 ? null : b[m.ref(p)]-1
  const member = m.ref(at(inv+'v0.MemberComponent'))
  const h = at('game.v2.OwneeHistoryComponent')
  return {bag:id(member),key:b.readUInt16LE(member+8),
    equipped:m.own.get(inv+'v0.WieldingComponent').has(e),
    owners:[at('game.v0.OwneeCurrentComponent'),h,h+8,h+16].map(id)}
}

test('bulk exchange preserves input, owner links and free-slot padding',()=>{
  const {source,ents,info}=fixture()
  source.writeUInt16LE(4242,info+2)
  L.seal(source)
  const before=Buffer.from(source)
  const out=transfer(source,[
    {from:ents[1],to:ents[0],items:[ents[5]]},
    {from:ents[0],to:ents[1],items:[ents[7]]}])
  assert.deepEqual(source,before)
  assert.deepEqual(state(out,5),{bag:2,key:1,equipped:false,owners:[0,0,0,null]})
  assert.deepEqual(state(out,7),{bag:4,key:0,equipped:false,owners:[null,0,0,0]})
  assert.equal(out.readUInt16LE(info+2),4242)
  assert.deepEqual(state(out,6),state(source,6))
})
test('empty a chest and refill it without losing the item',()=>{
  const {source,ents}=fixture()
  const [to,from]=ents, items=[ents[5]]
  const out=transfer(source,[{from,to,items}])
  const back=transfer(out,[{from:to,to:from,items}])
  assert.deepEqual(state(back,5),{bag:4,key:0,equipped:false,owners:[null,0,0,0]})
})
test('reject stale plans, repeated moves, equipped items and mixed slots',()=>{
  const {source,ents}=fixture(),before=Buffer.from(source)
  const p={from:ents[1],to:ents[0],items:[ents[5]]}
  for(const plan of [[],[p,p],[{...p,from:ents[0]}],[{...p,items:[ents[6]]}],
    [{...p,items:[ents[5],ents[7]]}],[{...p,to:ents[3]}]]) {
    assert.throws(()=>transfer(source,plan),/Inventory/)
    assert.deepEqual(source,before)
  }
})
test('reject corrupted checksums and stale inverse records',()=>{
  const {source,ents,lists}=fixture()
  const p={from:ents[0],to:ents[1],items:[ents[7]]}
  source[L.parse(source).ref(lists[0])+8]^=16
  assert.throws(()=>transfer(source,[p]),/checksum/)
  assert.throws(()=>transfer(L.seal(source),[p]),/ownership/)
})

test('retrieve a nested stack, transfer between packs and return to camp',()=>{
  const {source,ents}=fixture(true)
  const items=[ents[13],ents[5]]
  const take=transfer(source,[{from:ents[1],to:ents[0],items}])
  const give=transfer(take,[{from:ents[0],to:ents[9],items}])
  const back=transfer(give,[{from:ents[9],to:ents[1],items}])
  for (const i of [5,13]) {
    assert.deepEqual(state(take,i),{bag:2,key:1,equipped:false,owners:[0,0,0,null]})
    assert.deepEqual(state(give,i),{bag:10,key:0,equipped:false,owners:[9,0,9,0]})
    assert.deepEqual(state(back,i),{bag:4,key:1,equipped:false,owners:[null,0,9,9]})
  }
  assert.deepEqual(state(back,11),state(source,11))
  function amounts(b) {
    const m=L.parse(b)
    return m.range(m.types.get('game.inventory.v0.Stack').off+16,8).map(p=>b.readUInt32LE(p+4))
  }
  for (const b of [take,give,back]) assert.deepEqual(amounts(b),[3,7])
})

test('reject incomplete stacks, moving the bag itself and late failures atomically',()=>{
  const {source,ents}=fixture(true), before=Buffer.from(source)
  const move={from:ents[1],to:ents[0]}
  for (const i of [5,13,11]) {
    assert.throws(()=>transfer(source,[
      {from:ents[0],to:ents[9],items:[ents[7]]},
      {...move,items:[ents[i]]}
    ]),/stack|container/)
    assert.deepEqual(source,before)
  }
})

test('unsupported destinations and missing owner lists fail closed',()=>{
  const {source,ents}=fixture()
  const p={from:ents[0],to:ents[1],items:[ents[7]]}
  assert.throws(()=>transfer(source,[{...p,slot:3}]),/invalid move/)
  const m=L.parse(source)
  const map=m.maps.find(x=>x.name==='game.v1.IsPreviousOwnerComponent')
  source.writeUInt32LE(1,map.s)
  assert.throws(()=>transfer(L.seal(source),[p]),/missing game.v1.IsPreviousOwnerComponent/)
})
