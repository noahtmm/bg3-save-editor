const test = require('node:test')
const assert = require('node:assert/strict')
const L = require('../src/lsmf.js')
const move = require('../src/storage.js').transferStorage

// Synthetic LSMF. One character, one chest, three containers and four items.
// Entity 5 is stored without an owner, 6 and 8 are equipped, 7 is in the pack.
function fixture() {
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
  const ids = table('core.v0.EntityId',16,9)
  const entity = i => ids+16*i
  range(level,ids,9*16)
  for (let i=0;i<9;i++) b[entity(i)] = i+1
  const inv = 'game.inventory.'
  const owner = table(inv+'v0.OwnerComponent',24,2,[0,1])
  const bags = table(inv+'v1.IsOwnedComponent',8,3,[2,3,4])
  const boxes = table(inv+'v1.ContainerComponent',32,3,[2,3,4])
  const info = table(inv+'v1.ContainerDataComponent',8,3,[2,3,4])
  const slots = table(inv+'v0.ContainerSlotData',16,4)
  const members = table(inv+'v0.MemberComponent',8,4,[5,6,7,8])
  const data = table(inv+'v0.MemberData',16,4)
  const last = table(inv+'v0.WieldedComponent',16,2,[5,7])
  const history = table(inv+'v0.WieldingHistoryComponent',16,1,[0])
  const worn = table(inv+'v0.WieldingComponent',8,2,[6,8])
  const cur = table('game.v0.OwneeCurrentComponent',8,4,[5,6,7,8])
  const hist = table('game.v2.OwneeHistoryComponent',24,4,[5,6,7,8])
  const lists = ['Current','Original','Latest','Previous'].map((name,i) =>
    table('game.v'+(i===3?1:0)+'.Is'+name+'OwnerComponent',16,1,[0]))
  table('game.character.v0.CharacterComponent',1,1,[0])
  alloc(7)
  b.fill(42,last,last+32)
  b.fill(81,history,history+16)
  ref(worn,ids)
  ref(worn+8,ids)
  const refs = alloc(24)
  range(owner,refs,16)
  range(owner+24,refs+16,8)
  ref(owner+16,entity(2))
  ref(owner+40,entity(4))
  const contents = [[[7,0]],[[6,1],[8,2]],[[5,0]]]
  b.fill(255,cur,cur+32)
  b.fill(255,hist,hist+96)
  contents.forEach((entries,i) => {
    ref(refs+8*i,entity(2+i))
    ref(bags+8*i,entity(i===2?1:0))
    const keys = alloc(8), values = alloc(entries.length*8)
    range(boxes+32*i,keys,entries.length*2)
    range(boxes+32*i+16,values,entries.length*8)
    b.writeUInt32LE(i===1?0:1,info+8*i)
    b.writeUInt32LE(4,info+8*i+4)
    entries.forEach(([e,key],j) => {
      const k = e-5, at = slots+16*k
      b.writeUInt16LE(key,keys+2*j)
      ref(values+8*j,at)
      ref(at,entity(e))
      b.writeUInt32LE(j,at+8)
      ref(members+8*k,data+16*k)
      ref(data+16*k,entity(2+i))
      b.writeUInt16LE(key,data+16*k+8)
      if (e!==5) for (const p of [cur+8*k,hist+24*k,hist+24*k+8]) ref(p,ids)
    })
  })
  lists.forEach((p,i) => {
    if (i===3) return b.fill(255,p,p+16)
    const q = alloc(24)
    range(p,q,24)
    for (let k=0;k<3;k++) ref(q+8*k,entity(6+k))
  })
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
  const plan = {character:ents[0],chest:ents[1],item:ents[5]}
  return {source,plan,ents,lists,data,info}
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
const template = '0a'.repeat(16)
test('retrieve ownerless item, store it and keep the depositor', () => {
  const {source,plan} = fixture(), before = Buffer.from(source)
  const pack = move(source,{...plan,action:'retrieve'})
  assert.deepEqual(state(pack,5),{bag:2,key:1,equipped:false,owners:[0,0,0,null]})
  const stored = move(pack,{...plan,action:'store'})
  assert.deepEqual(state(stored,5),{bag:4,key:0,equipped:false,owners:[null,0,0,0]})
  assert.deepEqual(state(stored,7),state(source,7))
  assert.deepEqual(source,before)
})
test('equip into an empty slot from chest or pack and put it back', () => {
  const {source,plan,ents} = fixture()
  for (const action of ['equip','equipPack']) {
    const e = action==='equip'?5:7
    const p = {...plan,item:ents[e],slot:0}
    const gear = move(source,{...p,action})
    assert.deepEqual(state(gear,e),{bag:3,key:0,equipped:true,owners:[0,0,0,null]})
    const stored = move(gear,{...p,action:'unequip',template})
    assert.equal(state(stored,e).bag,4)
    assert.deepEqual(state(stored,8),state(source,8))
  }
})
test('exchange an occupied slot without losing either item', () => {
  const {source,plan,ents} = fixture()
  const b = move(source,{...plan,action:'exchange',other:ents[6],slot:1,template})
  assert.deepEqual(state(b,5),{bag:3,key:1,equipped:true,owners:[0,0,0,null]})
  assert.deepEqual(state(b,6),{bag:4,key:0,equipped:false,owners:[null,0,0,0]})
})
test('standalone unequip grows a recognised layout', () => {
  const {source,plan,ents} = fixture()
  const out = move(source,{...plan,action:'unequip',item:ents[6],slot:1,template})
  assert.deepEqual(state(out,6),{bag:4,key:1,equipped:false,owners:[null,0,0,0]})
})
test('reject stale, conflicting or damaged requests without changing the input', () => {
  const {source,plan,ents,info,data,lists} = fixture(), before = Buffer.from(source)
  const p = {...plan,action:'equip',slot:1}
  assert.throws(() => move(source,p),/occupied/)
  assert.throws(() => move(source,{...p,action:'exchange',other:ents[8],template}),/incorrect/)
  assert.throws(() => move(source,{...p,item:ents[7]}),/wrong source/)
  for (const q of [info,data+8,L.parse(source).ref(lists[0])]) {
    const bad = Buffer.from(source)
    if (q === info || q === data+8) bad[q] ^= 16
    else bad.writeBigUInt64LE(bad.readBigUInt64LE(q)-16n,q)
    assert.throws(() => move(bad,p),/checksum/)
    L.seal(bad)
    assert.throws(() => move(bad,{...p,slot:0}),/Storage transfer/)
  }
  assert.deepEqual(source,before)
})
test('add a missing wearer row with a known pointer layout', () => {
  const {source,plan} = fixture()
  const m = L.parse(source)
  const map = m.maps.find(x => x.name === 'game.inventory.v0.WieldedComponent')
  source.writeUInt32LE(4,map.s)
  const out = move(L.seal(source),{...plan,action:'equip',slot:0})
  assert.deepEqual(state(out,5),{bag:3,key:0,equipped:true,owners:[0,0,0,null]})
  assert.deepEqual(state(out,8),state(source,8))
})
test('refuse relocation with an unknown component schema', () => {
  const {source,plan,ents} = fixture()
  const m = L.parse(source)
  const p = m.u(16)+48+source.readUInt32LE(32)
  const extra = Buffer.alloc(48)
  extra.writeUInt32LE(8,8)
  extra.writeUInt32LE(8,24)
  extra.writeBigUInt64LE(1n,32)
  const b = Buffer.concat([source,extra])
  b.writeUInt16LE((source.length-p)/48+1,36)
  L.seal(b)
  const before = Buffer.from(b)
  assert.throws(() => move(b,{...plan,action:'unequip',item:ents[6],slot:1,template}),/unknown schema/)
  assert.deepEqual(b,before)
})

test('free slot is uint16 and its padding survives retrieve and store', () => {
  const {source,plan,info} = fixture()
  const offsets = [info,info+8,info+16]
  for (const p of offsets) source.writeUInt16LE(0x9caa,p+2)
  const pack = move(L.seal(source),{...plan,action:'retrieve'})
  const chest = move(pack,{...plan,action:'store'})
  for (const b of [pack,chest]) for (const p of offsets)
    assert.equal(b.readUInt16LE(p+2),0x9caa)
  assert.equal(pack.readUInt16LE(info),2)
  assert.equal(pack.readUInt16LE(info+16),0)
  assert.equal(chest.readUInt32LE(info),0x9caa0001)
  assert.equal(chest.readUInt32LE(info+16),0x9caa0001)
})
