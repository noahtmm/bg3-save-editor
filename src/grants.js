// Helpers for an equipment transfer, not a save writer. IDs are raw m.ents hex.
// The caller supplies audited grant rules from item data, not display names.
const D = require('./lsf.js'), L = require('./lsmf.js')
function check(ok, why) {
  if (!ok) throw Error('Item grant: ' + why)
}
function pair({from,to}) {
  check(from !== to && [from,to].every(x => /^[0-9a-f]{32}$/.test(x)), 'invalid wearers')
}
function read(b) {
  const m = L.parse(b)
  check(L.checksum(b) === b.readBigUInt64LE(8), 'bad NewAge checksum')
  return m
}
function column(m, name, size, owner) {
  const e = m.ents.indexOf(owner), p = m.col(name,size).get(e)
  check(e >= 0 && m.ents.lastIndexOf(owner) === e && p !== undefined, 'missing or ambiguous '+name)
  return p
}

// CharacterFactory pairs Creators and Characters by position. Resolve anew
// after each rebuild, since even unrelated node numbers can change.
function manager(d, owner) {
  const children = (n,key) => n.kids.filter(i => d.nodes[i].name === key)
  function one(indices) {
    check(indices.length === 1, 'missing or ambiguous character data')
    return indices[0]
  }
  const factory = one(d.nodes.filter(n => n.name === 'CharacterFactory'))
  const list = key => d.nodes[one(children(factory,key))].kids
  const creators = list('Creators'), chars = list('Characters')
  check(chars.length === creators.length, 'unpaired characters')
  const matches = chars.filter((_,i) => {
    const a = d.nodes[creators[i]].a.Entity
    return a && d.raw(a).toString('hex') === owner
  })
  return one(children(d.nodes[one(matches)], 'StatusManager'))
}

// Move complete StatusMeta/STATUS pairs. A secondary status without
// SourceEquippedItem needs an explicit {id, passive} rule and a direct anchor.
exports.moveConditions = (globals, move) => {
  pair(move)
  const {from,to,item,linked=[]} = move
  check(/^[0-9a-f]{32}$/.test(item), 'invalid item')
  const d = D.parse(globals), src = manager(d,from), dst = manager(d,to)
  const roots = [], ids = new Set(), pending = new Map()
  for (const {id,passive} of linked) {
    check(id && passive && !pending.has(id), 'invalid passive rule')
    pending.set(id,passive)
  }
  for (const n of d.nodes) {
    const a = n.a.SourceEquippedItem
    if (n.name === 'STATUS' && a && d.raw(a).toString('hex') === item)
      check(n.parent === src, 'unexpected status holder')
  }
  const statusId = n => D.val(d,n.a.ID)
  const kids = d.nodes[src].kids
  let anchored = false
  for (const [j,k] of kids.entries()) {
    const n = d.nodes[k]
    if (n.name !== 'STATUS') continue
    const id = statusId(n), a = n.a.SourceEquippedItem
    if (a && d.raw(a).toString('hex') === item) anchored = true
    else if (pending.has(id)) {
      const origins = n.kids.map(i => d.nodes[i]).filter(x => x.name === 'ActionOriginator')
      check(!a && origins.length === 1 && D.val(d,origins[0].a.PassiveId) === pending.get(id),
        'unverified passive status')
      pending.delete(id)
    } else continue
    const meta = d.nodes[kids[j-1]]
    check(id && meta?.name === 'StatusMeta' && statusId(meta) === id &&
      meta.a.Handle?.len === 16, 'unpaired status')
    check(!ids.has(id) && kids.filter(i => d.nodes[i].name === 'STATUS' &&
      statusId(d.nodes[i]) === id).length === 1, 'ambiguous source status')
    ids.add(id)
    roots.push(kids[j-1],k)
  }
  check(anchored && !pending.size, 'incomplete grant')
  for (const i of d.nodes[dst].kids) check(!ids.has(statusId(d.nodes[i])), 'destination conflict')

  // Preserve raw attribute bytes, order, handles and descendants.
  const attrs = new Map()
  for (const a of d.attrs) {
    if (!attrs.has(a.node)) attrs.set(a.node,[])
    attrs.get(a.node).push([a.name,a.type,d.raw(a)])
  }
  function tree(i) {
    const n = d.nodes[i]
    return {name:n.name, attrs:attrs.get(i) || [], kids:n.kids.map(tree)}
  }
  const stripped = D.parse(D.without(d,roots))
  const target = manager(stripped,to)
  const result = D.rebuild(stripped,stripped.V.d,new Map(),roots.map(i => [target,tree(i)]))
  const out = D.parse(result)
  check(out.nodes.length === d.nodes.length && out.attrs.length === d.attrs.length, 'lost status data')
  for (const owner of [from,to]) {
    const children = out.nodes[manager(out,owner)].kids.map(i => out.nodes[i])
    for (const id of ids) for (const kind of ['StatusMeta','STATUS'])
      check(children.filter(n => n.name === kind && D.val(out,n.a.ID) === id).length ===
        Number(owner === to), 'status verification failed')
  }
  return result
}

// Single, unlevelled scalar pools only. Both wearers must have rows already.
// remaining is explicit: do not infer which of several charges was spent.
function pool(m, owner, resource) {
  const p = column(m,'game.action_resources.v1.Component',16,owner)
  const rows = m.range(p,64), b = m.b
  const hits = rows.filter(q => b.toString('hex',q,q+16) === resource)
  if (!hits.length) return null
  check(hits.length === 1 && b.readUInt32LE(hits[0]+16) === 0, 'ambiguous or levelled pool')
  const q = hits[0], details = m.range(q+48,112)
  // Many scalar pools have no breakdown. If a detail exists it must
  // mirror the main counters. Never create one or split a composite pool.
  check(details.length <= 1, 'unsupported resource breakdown')
  const fields = [q+24,...details.map(p => p+16)]
  const current = b.readDoubleLE(fields[0]), max = b.readDoubleLE(fields[0]+8)
  check([current,max].every(Number.isSafeInteger) && current >= 0 && current <= max &&
    fields.every(p => b.readDoubleLE(p) === current && b.readDoubleLE(p+8) === max),
    'inconsistent pool')
  return {p,q,fields,current,max,last:rows.at(-1) === q}
}
exports.moveResource = (b, move) => {
  pair(move)
  const {from,to,resource,amount,remaining} = move
  check(/^[0-9a-f]{32}$/.test(resource) && [amount,remaining].every(Number.isSafeInteger) &&
    amount > 0 && remaining >= 0 && remaining <= amount, 'invalid charge count')
  const m = read(b), a = pool(m,from,resource), z = pool(m,to,resource)
  check(a && z && a.current >= remaining && a.max-a.current >= amount-remaining &&
    Number.isSafeInteger(z.max+amount), 'incompatible resource transfer')
  // Both arrays live in the heap. A shared breakdown would also change
  // another character's charges, even if these two pools verified correctly.
  const start = Math.max(...[...m.types.values()].filter(t => t.n).map(t => t.off+t.n*t.size))
  const end = m.u(16)+48, ranges = []
  function remember(p) {
    const x = m.ref(p), y = m.ref(p+8)
    if (x === y) return
    check(x >= start && x < y && y <= end, 'invalid resource range')
    ranges.push([x,y])
  }
  for (const p of m.col('game.action_resources.v1.Component',16).values()) {
    remember(p)
    for (const q of m.range(p,64)) remember(q+48)
  }
  ranges.sort((x,y) => x[0]-y[0])
  for (let i=1;i<ranges.length;i++) check(ranges[i-1][1] <= ranges[i][0], 'shared resource data')
  const out = Buffer.from(b)
  function adjust(row,sign) {
    for (const q of row.fields) {
      out.writeDoubleLE(row.current+sign*remaining,q)
      out.writeDoubleLE(row.max+sign*amount,q+8)
    }
  }
  if (a.max === amount) {
    check(a.last, 'cannot remove an interior pool')
    out.writeBigUInt64LE(BigInt(a.q-48),a.p+8)
  } else adjust(a,-1)
  adjust(z,1)
  const after = read(L.seal(out))
  for (const [owner,row,sign] of [[from,a,-1],[to,z,1]]) {
    const actual = pool(after,owner,resource), max = row.max+sign*amount
    check(max === 0 ? !actual : actual?.max === max && actual.current === row.current+sign*remaining,
      'resource verification failed')
  }
  return out
}

// BG3 rebuilds item spells and shortcuts on load. Editing cached rows by
// spell name could overwrite a class spell or reset charges. Compare the
// unedited source and the game's subsequent resave, not the staged copy.
function spellState(m, owner, spell) {
  const b = m.b
  function typed(q, name) {
    const t = m.types.get(name)
    check(t && q >= t.off && q < t.off+t.n*t.size && (q-t.off)%t.size === 0, 'invalid '+name)
    return q
  }
  function matches(p) {
    const q = m.ref(p)
    if (q < 0) return false
    typed(q,'game.spell.v0.SpellId')
    if (m.str(q+8) !== spell) return false
    const meta = typed(m.ref(q),'game.spell.v0.MetaId')
    const source = typed(m.ref(meta+16),'game.spell.v0.SpellSource')
    const type = typed(m.ref(source),'game.spell.v0.ESourceType')
    check(b.readBigUInt64LE(type) === 3n, 'ambiguous spell source')
    return true
  }
  const book = column(m,'game.spell.v3.SpellBookComponent',16,owner)
  const bars = column(m,'game.hotbar.v5.Component',56,owner)
  const entries = m.range(book,72).filter(matches).length
  let shortcuts = 0
  for (const c of m.range(bars+16,16))
    for (const bar of m.range(c,56))
      for (const slot of m.range(bar,48)) if (matches(slot+16)) shortcuts++
  return {entries,shortcuts}
}
exports.verifyGrantedSpell = (before,resave,move) => {
  pair(move)
  const {from,to,item,spell} = move
  check(typeof spell === 'string' && spell.length, 'missing spell')
  const a = read(before), z = read(resave)
  for (const [m,owner] of [[a,from],[z,to]]) {
    const q = m.ref(column(m,'game.inventory.v0.WieldingComponent',8,item))
    check(q >= 0 && m.b.toString('hex',q,q+16) === owner, 'unexpected wearer')
  }
  const source = spellState(a,from,spell), target = spellState(z,to,spell)
  for (const state of [spellState(a,to,spell),spellState(z,from,spell)])
    check(!state.entries && !state.shortcuts, 'pre-existing or stale spell')
  check(source.entries === 1 && target.entries === 1, 'missing or duplicate spell')
  check(!source.shortcuts || target.shortcuts, 'missing shortcut')
  return {source,target}
}

// Compose with a separately validated equipment edit. linkedNewAge must
// already have the new wearer but must NOT include resource adjustments.
// Pass only one grant per item, with all its explicit rules together.
// Check each returned spell claim against the actual game resave.
exports.stageItemGrants = (globals, linkedNewAge, grants) => {
  const original = D.parse(globals), attr = original.attrs.find(a => a.name === 'NewAge')
  check(attr && grants.length, 'missing NewAge or grant plan')
  const before = read(original.raw(attr)), linked = read(linkedNewAge)
  const spells = [], items = new Set(), pools = new Set()
  let file = globals, b = linkedNewAge
  for (const grant of grants) {
    const {from,to,item,conditions=false,linked:secondary=[],resources=[],spells:names=[]} = grant
    pair(grant)
    check(!items.has(item) && (conditions || resources.length || names.length), 'duplicate or empty grant')
    items.add(item)
    for (const [m,owner] of [[before,from],[linked,to]]) {
      const q = m.ref(column(m,'game.inventory.v0.WieldingComponent',8,item))
      check(q >= 0 && m.b.toString('hex',q,q+16) === owner, 'unexpected wearer')
    }
    const direct = original.nodes.some(n => n.name === 'STATUS' && n.a.SourceEquippedItem &&
      original.raw(n.a.SourceEquippedItem).toString('hex') === item)
    check(conditions === direct && (!secondary.length || conditions), 'incomplete condition plan')
    if (conditions) file = exports.moveConditions(file,grant)
    for (const {resource,amount,remaining} of resources) {
      for (const owner of [from,to]) {
        const key = owner+':'+resource
        check(!pools.has(key), 'overlapping resource edits')
        pools.add(key)
        const a = pool(before,owner,resource), z = pool(linked,owner,resource)
        check(a && z && a.max === z.max && a.current === z.current, 'pool already changed')
      }
      b = exports.moveResource(b,{from,to,resource,amount,remaining})
    }
    for (const spell of names) {
      const source = spellState(before,from,spell), target = spellState(before,to,spell)
      check(source.entries === 1 && !target.entries && !target.shortcuts, 'ambiguous spell')
      spells.push({from,to,item,spell})
    }
  }
  const d = D.parse(file), na = d.attrs.find(a => a.name === 'NewAge')
  const result = D.rebuild(d,d.V.d,new Map([[na,b]]),[])
  const out = D.parse(result)
  check(out.raw(out.attrs.find(a => a.name === 'NewAge')).equals(b), 'NewAge rebuild failed')
  return {globals:result, spells}
}
