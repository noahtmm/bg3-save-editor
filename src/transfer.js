// Low-level NewAge operation, NOT a complete save edit. The caller must check
// item eligibility and handle linked effects in Globals, spellbooks, etc.
// Each {item, owner} uses m.ents hex IDs and describes the BEFORE state.
// Item i goes to owner i+1 (wrapping around). Only occupied, like slots.
const L = require('./lsmf.js'), G = require('./graph.js')
const inv = 'game.inventory.'
const kinds = ['Current', 'Original', 'Latest', 'Previous']
const check = (ok, why) => { if (!ok) throw Error('Equipment rotation: ' + why) }

function inspect(b, cycle, slot) {
  const m = L.parse(b), end = m.u(16) + 48
  check(end <= b.length && L.checksum(b) === b.readBigUInt64LE(8), 'invalid data block')
  const heap = Math.max(...[...m.types.values()].filter(t => t.n).map(t => t.off+t.size*t.n))
  check(heap <= end, 'component outside data block')
  const index = new Map(m.ents.map((id, e) => [id, e]))
  check(index.size === m.ents.length, 'duplicate entity')
  const column = (name, size) => {
    const c = m.col(name, size)
    check(c.size && c.size === m.types.get(name).n, 'unsupported ' + name)
    return c
  }
  function deref(p, name, size) {
    const t = m.types.get(name), q = m.ref(p)
    check(t?.size === size && q >= t.off && q < t.off + size*t.n &&
      (q-t.off)%size === 0 && q+size <= end, 'invalid reference to ' + name)
    return q
  }
  const id = p => {
    if (m.ref(p) === -1) return null
    const q = deref(p, 'core.v0.EntityId', 16)
    return b.toString('hex', q, q+16)
  }
  function range(p, size) {
    const a = m.ref(p), z = m.ref(p+8)
    check(a === -1 ? z === -1 : a <= z && z <= end, 'invalid list')
    return m.range(p, size)
  }
  const boxes = column(inv+'v1.ContainerComponent', 32)
  const bags = column(inv+'v1.IsOwnedComponent', 8)
  const members = column(inv+'v0.MemberComponent', 8)
  const wield = column(inv+'v0.WieldingComponent', 8)
  const current = column('game.v0.OwneeCurrentComponent', 8)
  const history = column('game.v2.OwneeHistoryComponent', 24)
  const wanted = new Set(cycle.map(x => x.item))
  const slots = new Map()
  for (const [bag, p] of boxes) {
    const keys = range(p, 2).map(q => b.readUInt16LE(q)), refs = range(p+16, 8)
    check(keys.length === refs.length, 'unequal container arrays')
    for (const [i, ptr] of refs.entries()) {
      const at = deref(ptr, inv+'v0.ContainerSlotData', 16), item = id(at)
      if (!wanted.has(item)) continue
      check(!slots.has(item) && keys[i] === slot && keys.indexOf(slot) === keys.lastIndexOf(slot),
        'duplicate or unexpected slot')
      slots.set(item, {bag, at})
    }
  }
  const used = new Set()
  const lists = kinds.map(kind => {
    const version = kind === 'Previous' ? 'v1' : 'v0'
    const columnName = 'game.'+version+'.Is'+kind+'OwnerComponent'
    const rows = new Map(), reverse = new Map()
    for (const [e, p] of column(columnName, 16)) {
      const entries = range(p, 8)
      check(m.ents[e], 'unknown owner entity')
      rows.set(m.ents[e], {p, entries})
      for (const q of entries) {
        check(q >= heap && !used.has(q), 'shared or invalid owner list')
        used.add(q)
        const item = id(q)
        if (!wanted.has(item)) continue
        check(!reverse.has(item), 'duplicate ' + kind + ' owner')
        reverse.set(item, {owner:m.ents[e], q})
      }
    }
    return {rows, reverse}
  })
  const items = cycle.map(({item, owner}) => {
    const e = index.get(item), box = slots.get(item)
    check(index.has(owner) && box && members.has(e) && wield.has(e) &&
      current.has(e) && history.has(e) && bags.has(box.bag), 'missing equipment record')
    const member = members.get(e), worn = wield.get(e), cur = current.get(e), h = history.get(e)
    const data = deref(member, inv+'v0.MemberData', 16)
    check(id(data) === m.ents[box.bag] && b.readUInt16LE(data+8) === slot &&
      id(bags.get(box.bag)) === owner && id(worn) === owner, 'inconsistent membership')
    const direct = [id(cur), id(h), id(h+8), id(h+16)]
    check(direct[0] === owner && direct[2] === owner && direct[1], 'unexpected owner')
    lists.forEach(({reverse}, i) => {
      check((reverse.get(item)?.owner ?? null) === direct[i], 'inconsistent ' + kinds[i] + ' owner')
    })
    return {item, owner, member, worn, cur, h, at:box.at, original:direct[1], previous:direct[3]}
  })
  return {items, lists, end}
}

// The game need not allocate an inverse row until an owner gives away
// their first item. Allocate missing rows together, then restore entity order
// and re-resolve every offset before changing any ownership links.
function addPreviousRows(b, missing) {
  const name = 'game.v1.IsPreviousOwnerComponent'
  const g = G.walk(b)
  check(!g.unknown.size, 'cannot grow previous-owner lists on unknown schema')
  const grow = G.grow(g)
  for (const owner of missing)
    grow.have(name, g.m.ents.indexOf(owner), Buffer.alloc(16,255))
  const built = grow.build()
  const error = G.intact(g,built.b,built,missing.length)
  check(!error, 'previous-owner growth failed: '+error)
  const m = L.parse(built.b), t = m.types.get(name)
  const map = m.maps.find(x => x.name === name)
  const pairs = [...m.col(name,16)].map(([e,p]) => [e,Buffer.from(built.b.subarray(p,p+16))])
  check(pairs.length === t.n && t.n === map.n &&
    t.n === g.m.types.get(name).n+missing.length, 'invalid previous-owner map')
  pairs.sort((a,b) => a[0]-b[0]).forEach(([e,row],i) => {
    built.b.writeUInt32LE(e,map.s+i*4)
    row.copy(built.b,t.off+i*16)
  })
  return L.seal(built.b)
}

exports.rotateEquipmentLinks = (b, cycle, slot) => {
  check(Array.isArray(cycle) && cycle.length >= 2 && Number.isInteger(slot) && slot >= 0 &&
    slot <= 18, 'expected an equipped slot and at least two items')
  for (const key of ['item', 'owner'])
    check(new Set(cycle.map(x => x[key])).size === cycle.length, 'duplicate ' + key)
  let state = inspect(b, cycle, slot)
  const missing = cycle.map(x => x.owner).filter(owner => !state.lists[3].rows.has(owner))
  if (missing.length) {
    b = addPreviousRows(b,missing)
    state = inspect(b, cycle, slot)
  }
  const {items, lists, end} = state
  const out = Buffer.from(b), expected = [], previous = lists[3], changed = new Map()
  const copy = (from, to) => b.copy(out, to, from, from+8)
  function edit(owner) {
    const row = previous.rows.get(owner)
    check(row, 'missing previous-owner list')
    if (!changed.has(row)) changed.set(row, row.entries.slice())
    return changed.get(row)
  }
  for (const [i, a] of items.entries()) {
    const z = items[(i+1)%items.length]
    expected.push({item:a.item, owner:z.owner})
    for (const key of ['member','worn','cur']) copy(z[key], a[key])
    copy(a.at, z.at)
    copy(z.cur, a.h+8)
    copy(a.h+8, a.h+16)
    for (const {reverse} of [lists[0], lists[2]])
      copy(reverse.get(a.item).q, reverse.get(z.item).q)
    if (a.previous) {
      const entries = edit(a.previous), q = previous.reverse.get(a.item).q
      const at = entries.indexOf(q)
      check(at >= 0, 'missing prior entry')
      entries.splice(at, 1)
    }
    edit(a.owner).push(lists[0].reverse.get(a.item).q)
  }

  // Previous-owner lists may grow even in a two-way swap. Place replacements
  // before the name table. Component offsets stay fixed, names are relative.
  const extra = []
  let top = end
  for (const [{p, entries:old}, entries] of changed) {
    if (entries.length <= old.length) {
      entries.forEach((q,i) => copy(q,old[i]))
      out.fill(0, old[0]+8*entries.length, old[0]+8*old.length)
      out.writeBigUInt64LE(BigInt(old[0]+8*entries.length-48), p+8)
      continue
    }
    out.writeBigUInt64LE(BigInt(top-48), p)
    for (const q of entries) {
      extra.push(b.subarray(q,q+8))
      top += 8
    }
    out.writeBigUInt64LE(BigInt(top-48), p+8)
  }
  out.writeBigUInt64LE(BigInt(top-48), 16)
  const result = L.seal(Buffer.concat([out.subarray(0,end), ...extra, out.subarray(end)]))
  const verified = inspect(result, expected, slot)
  verified.items.forEach((a, i) => check(a.original === items[i].original &&
    a.previous === items[i].owner, 'history did not survive reparse'))
  return result
}
