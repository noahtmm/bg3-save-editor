const test = require('node:test')
const assert = require('node:assert/strict')
const L = require('../src/lsmf.js')
const {rotateEquipmentLinks: rotate} = require('../src/transfer.js')

// A tiny LSMF with three owners, their equipment containers and three items.
// The first item was previously held by the third owner. No game files needed.
function fixture(missing = 0) {
  const b = Buffer.alloc(8192), types = []
  let next = 48
  function alloc(n) {
    const p = next
    next += (n+7) & ~7
    return p
  }
  const u = (p, v) => b.writeBigUInt64LE(BigInt(v), p)
  const ref = (p, q) => u(p, q-48)
  function range(p, a, n) {
    ref(p, a)
    ref(p+8, a+n)
  }
  function table(name, size, count, first) {
    const at = alloc(size*count)
    types.push({name, size, count, first, at})
    return at
  }
  const level = table('core.v0.Level', 32, 1)
  const ids = table('core.v0.EntityId', 16, 9)
  range(level, ids, 9*16)
  const entity = i => ids+16*i
  for (let i=0; i<9; i++) b[entity(i)] = i+1
  const inv = 'game.inventory.'
  const bags = table(inv+'v1.IsOwnedComponent', 8, 3, 3)
  const boxes = table(inv+'v1.ContainerComponent', 32, 3, 3)
  const slots = table(inv+'v0.ContainerSlotData', 16, 3)
  const members = table(inv+'v0.MemberComponent', 8, 3, 6)
  const data = table(inv+'v0.MemberData', 16, 3)
  const worn = table(inv+'v0.WieldingComponent', 8, 3, 6)
  const cur = table('game.v0.OwneeCurrentComponent', 8, 3, 6)
  const hist = table('game.v2.OwneeHistoryComponent', 24, 3, 6)
  const lists = ['Current','Original','Latest','Previous'].map((kind,i) => {
    const start = i===3 ? missing : 0
    return table('game.v'+(i===3 ? 1 : 0)+'.Is'+kind+'OwnerComponent', 16, 3-start, start)
  })
  for (let i=0; i<3; i++) {
    const key = alloc(2), ptr = alloc(8)
    b.writeUInt16LE(10, key)
    ref(bags+8*i, entity(i))
    range(boxes+32*i, key, 2)
    range(boxes+32*i+16, ptr, 8)
    ref(ptr, slots+16*i)
    ref(slots+16*i, entity(i+6))
    b.writeUInt32LE(100+i, slots+16*i+8)
    ref(members+8*i, data+16*i)
    ref(data+16*i, entity(i+3))
    b.writeUInt16LE(10, data+16*i+8)
    for (const p of [worn+8*i, cur+8*i, hist+24*i, hist+24*i+8]) ref(p, entity(i))
    b.fill(255, hist+24*i+16, hist+24*i+24)
    lists.forEach((at,k) => {
      if (k===3 && i<missing) return
      const p = at+16*(k===3 ? i-missing : i)
      if (k===3 && i!==2) return b.fill(255, p, p+16)
      const q = alloc(8)
      range(p, q, 8)
      ref(q, entity(k===3 ? 6 : 6+i))
    })
  }
  ref(hist+16, entity(2))
  const maps = types.filter(t => t.first !== undefined)
  const map = alloc(maps.length*32)
  range(level+16, map, maps.length*32)
  maps.forEach((t,i) => {
    const p = map+32*i, q = alloc(4*t.count)
    range(p, q, 4*t.count)
    u(p+16, types.indexOf(t))
    u(p+24, t.count)
    for (let k=0; k<t.count; k++) b.writeUInt32LE(t.first+k, q+4*k)
  })
  b.write('LSMF')
  b.writeUInt32LE(0x08000101, 4)
  const names = next
  ref(16, names)
  for (const t of types) {
    t.start = next-names
    next += b.write(t.name, next)
  }
  b.writeUInt32LE(next-names, 32)
  b.writeUInt16LE(types.length, 36)
  for (const t of types) {
    u(next, t.start)
    b.writeUInt32LE(t.name.length, next+8)
    b.writeUInt32LE(t.size, next+24)
    u(next+32, t.count)
    ref(next+40, t.at)
    next += 48
  }
  const source = L.seal(b.subarray(0,next))
  const {ents} = L.parse(source)
  const cycle = [0,1,2].map(i => ({item:ents[i+6], owner:ents[i]}))
  return {source, cycle, lists, cur, hist, slots, worn, data}
}

for (const n of [2,3]) test('rotate '+n+' equipped items without changing the source', () => {
  const {source, cycle, cur, hist, slots, worn, lists} = fixture()
  const before = Buffer.from(source)
  const input = cycle.slice(0,n)
  const result = rotate(source, input, 10)
  assert.deepEqual(source, before)
  const m = L.parse(result), id = p => result[m.ref(p)]-1
  assert.equal(L.checksum(result), result.readBigUInt64LE(8))
  assert.deepEqual(m.ents, L.parse(source).ents)
  for (let i=0; i<3; i++) {
    const dest = i<n ? (i+1)%n : i
    assert.equal(id(cur+8*i), dest)
    assert.equal(id(worn+8*i), dest)
    assert.equal(id(slots+16*dest), 6+i)
    assert.equal(result.readUInt32LE(slots+16*dest+8), 100+dest)
    assert.equal(id(hist+24*i), i)
    assert.equal(id(hist+24*i+8), dest)
    if (i<n) assert.equal(id(hist+24*i+16), i)
    assert.deepEqual(m.range(lists[3]+16*i,8).map(id), i<n ? [6+i] : [])
  }
  const back = input.map((x,i) => ({item:x.item, owner:input[(i+1)%n].owner})).reverse()
  const restored = rotate(result, back, 10)
  assert.deepEqual(restored.subarray(cur,cur+24), before.subarray(cur,cur+24))
})

test('reject stale requests or damaged records without changing input', () => {
  const {source, cycle, lists, data, worn} = fixture()
  assert.throws(() => rotate(source, cycle, 1), /slot/)
  assert.throws(() => rotate(source, [cycle[0],cycle[0]], 10), /duplicate/)
  assert.throws(() => rotate(source, cycle.map((x,i) => ({...x,owner:cycle[(i+1)%3].owner})),10), /membership/)
  for (const p of [data+8,worn,...lists.map(q => L.parse(source).ref(q+32))]) {
    const damaged = Buffer.from(source)
    damaged[p] ^= 16
    assert.throws(() => rotate(damaged, cycle, 10), /invalid data block/)
    L.seal(damaged)
    const before = Buffer.from(damaged)
    assert.throws(() => rotate(damaged, cycle, 10), /Equipment rotation/)
    assert.deepEqual(damaged,before)
  }
})

test('reject a stale inverse even when both wearers look right', () => {
  const {source, cycle, lists} = fixture()
  const m = L.parse(source)
  const a = m.ref(lists[0]), z = m.ref(lists[0]+16)
  const old = source.readBigUInt64LE(a)
  source.writeBigUInt64LE(source.readBigUInt64LE(z), a)
  source.writeBigUInt64LE(old, z)
  assert.throws(() => rotate(L.seal(source), cycle, 10), /inconsistent Current/)
})

for (const missing of [1,2]) test('create '+missing+' previous-owner rows and keep the map sorted', () => {
  const {source,cycle} = fixture(missing), before = Buffer.from(source)
  const result = rotate(source,cycle.slice(0,2),10), m = L.parse(result)
  assert.deepEqual(source,before)
  const prev = m.col('game.v1.IsPreviousOwnerComponent',16)
  assert.deepEqual([...prev.keys()],[0,1,2])
  const ids = p => m.range(p,8).map(q => result[m.ref(q)]-1)
  assert.deepEqual([...prev.values()].map(ids),[[6],[7],[]])
  const reverse = cycle.slice(0,2).map((x,i) => ({item:x.item,owner:cycle[1-i].owner}))
  const back = rotate(result,reverse,10)
  assert.equal(L.parse(back).col('game.v1.IsPreviousOwnerComponent',16).size,3)
})
