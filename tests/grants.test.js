const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../src/grants.js'), D = require('../src/lsf.js'), L = require('../src/lsmf.js')
const id = i => Buffer.alloc(16,i)
const [from,to,item,resource] = [1,2,3,4].map(i => id(i).toString('hex'))
const move = {from,to,item,resource,amount:1,remaining:1,spell:'Test_Spell'}

// Small uncompressed Globals fixture, including a status from a passive.
function globals(block) {
  const names = [], nodes = [], attrs = [], vals = []
  function key(k) {
    if (!names.includes(k)) names.push(k)
    return names.indexOf(k)
  }
  function row(...values) {
    const b = Buffer.alloc(12)
    values.forEach((v,i) => b.writeInt32LE(v,i*4))
    return b
  }
  function add(parent,name,data={}) {
    const i = nodes.length
    nodes.push(row(key(name),Object.keys(data).length ? attrs.length : -1,parent))
    for (const [k,v] of Object.entries(data)) {
      const raw = Buffer.isBuffer(v) ? v : Buffer.from(v+'\0')
      attrs.push(row(key(k),raw.length*64+(Buffer.isBuffer(v)?31:22),i))
      vals.push(raw)
    }
    return i
  }
  if (block) add(-1,'NewAge',{NewAge:block})
  const factory = add(-1,'CharacterFactory'), creators = add(factory,'Creators')
  for (const i of [1,2]) add(creators,'Creator',{Entity:id(i)})
  const chars = add(factory,'Characters')
  for (const i of [1,2]) {
    const mgr = add(add(chars,'Character'),'StatusManager')
    for (const label of i===1 ? ['Direct','Secondary','Keep'] : ['Other']) {
      add(mgr,'StatusMeta',{ID:label,Handle:id(label.charCodeAt(0))})
      const s = add(mgr,'STATUS',label==='Direct' ? {ID:label,SourceEquippedItem:id(3)} : {ID:label})
      if (label==='Secondary') add(s,'ActionOriginator',{PassiveId:'Grant'})
    }
  }
  const strings = Buffer.alloc(6)
  strings.writeUInt32LE(1)
  strings.writeUInt16LE(names.length,4)
  const table = Buffer.concat([strings,...names.map(n => Buffer.from(String.fromCharCode(n.length,0)+n))])
  const header = Buffer.alloc(64)
  header.write('LSOF')
  header.writeUInt32LE(7,4)
  const blocks = [table,Buffer.concat(nodes),Buffer.concat(attrs),Buffer.concat(vals)]
  blocks.forEach((b,i) => header.writeUInt32LE(b.length,[16,32,40,48][i]))
  return Buffer.concat([header,...blocks])
}

test('move status pairs with children, keep unrelated records and reject an unverified passive', () => {
  const source = globals(), before = Buffer.from(source)
  const linked = [{id:'Secondary',passive:'Grant'}]
  const output = G.moveConditions(source,{...move,linked})
  const d = D.parse(output)
  const groups = d.nodes.filter(n => n.name==='StatusManager')
  const ids = groups.map(n => n.kids.map(i => D.val(d,d.nodes[i].a.ID)))
  assert.deepEqual(ids,[['Keep','Keep'],['Other','Other','Direct','Direct','Secondary','Secondary']])
  const secondary = d.nodes[groups[1].kids.at(-1)]
  assert.equal(D.val(d,d.nodes[secondary.kids[0]].a.PassiveId),'Grant')
  assert.throws(() => G.moveConditions(output,move), /unexpected status holder/)
  assert.throws(() => G.moveConditions(source,{...move,linked:[{id:'Secondary',passive:'Bad'}]}), /passive/)
  assert.deepEqual(source,before)
})

// Minimal LSMF with owner maps, one scalar resource and one item spell.
function fixture({after=false,shortcut=true,max=1,available=max}={}) {
  const b = Buffer.alloc(8192), types = []
  let top = 48
  const alloc = n => { const p=top; top+=n; return p }
  const u = (p,n) => b.writeBigUInt64LE(BigInt(n),p)
  const ptr = (p,q) => u(p,q-48)
  const range = (p,q,n) => { ptr(p,q); ptr(p+8,q+n) }
  function table(name,size,count=1,owners) {
    const at = alloc(size*count)
    types.push({name,size,count,at,owners})
    return at
  }
  const level = table('core.v0.Level',32), ids = table('core.v0.EntityId',16,3)
  for (let i=0;i<3;i++) id(i+1).copy(b,ids+i*16)
  range(level,ids,48)
  const pool = table('game.action_resources.v1.Component',16,2,[0,1])
  const wield = table('game.inventory.v0.WieldingComponent',8,1,[2])
  ptr(wield,ids+(after?16:0))
  const book = table('game.spell.v3.SpellBookComponent',16,2,[0,1])
  const hot = table('game.hotbar.v5.Component',56,2,[0,1])
  const spell = table('game.spell.v0.SpellId',24)
  const meta = table('game.spell.v0.MetaId',24)
  const source = table('game.spell.v0.SpellSource',24)
  const kind = table('game.spell.v0.ESourceType',8)
  ptr(spell,meta)
  ptr(meta+16,source)
  ptr(source,kind)
  u(kind,3)
  const name = alloc(16)
  b.write(move.spell,name)
  ptr(spell+8,name)
  u(spell+16,move.spell.length)
  for (let i=0;i<2;i++) {
    const q = alloc(64), z = alloc(112)
    range(pool+16*i,q,64)
    id(4).copy(b,q)
    range(q+48,z,112)
    for (const p of [q+24,z+16]) {
      b.writeDoubleLE(i?2:available,p)
      b.writeDoubleLE(i?4:max,p+8)
    }
    const active = i===Number(after)
    const row = alloc(72), c = alloc(16), bar = alloc(56), slot = alloc(48)
    range(book+i*16,row,active?72:0)
    ptr(row,spell)
    range(hot+i*56+16,c,16)
    range(c,bar,56)
    range(bar,slot,active && shortcut?48:0)
    ptr(slot+16,spell)
  }
  const owned = types.filter(t => t.owners)
  const maps = alloc(owned.length*32)
  range(level+16,maps,owned.length*32)
  owned.forEach((t,i) => {
    const q = alloc(t.count*4), p = maps+32*i
    t.owners.forEach((e,j) => b.writeUInt32LE(e,q+4*j))
    range(p,q,4*t.count)
    u(p+16,types.indexOf(t))
    u(p+24,t.count)
  })
  b.write('LSMF')
  b.writeUInt32LE(0x08000101,4)
  const names = top
  ptr(16,names)
  for (const t of types) {
    t.start=top-names
    top+=b.write(t.name,top)
  }
  b.writeUInt32LE(top-names,32)
  b.writeUInt16LE(types.length,36)
  for (const t of types) {
    u(top,t.start)
    b.writeUInt32LE(t.name.length,top+8)
    b.writeUInt32LE(t.size,top+24)
    u(top+32,t.count)
    ptr(top+40,t.at)
    top+=48
  }
  return L.seal(b.subarray(0,top))
}

function totals(b) {
  const m = L.parse(b)
  return [...m.col('game.action_resources.v1.Component',16).values()].map(p =>
    m.range(p,64).map(q => [b.readDoubleLE(q+24),b.readDoubleLE(q+32)]))
}
test('a spent grant stays spent and an exhausted donor row can disappear', () => {
  const b = fixture({available:0}), before = Buffer.from(b)
  assert.throws(() => G.moveResource(b,move), /incompatible/)
  assert.deepEqual(totals(G.moveResource(b,{...move,remaining:0})),[[],[[2,5]]])
  assert.deepEqual(b,before)
})
test('preserve unrelated usage on both sides of a shared pool', () => {
  const b = fixture({max:4,available:3})
  assert.deepEqual(totals(G.moveResource(b,move)),[[[2,3]],[[3,5]]])
  assert.throws(() => G.moveResource(b,{...move,amount:2,remaining:0}), /incompatible/)
})
test('require the game resave to move both spell and existing shortcut', () => {
  const before = fixture()
  const result = G.verifyGrantedSpell(before,fixture({after:true}),move)
  assert.deepEqual(result.target,{entries:1,shortcuts:1})
  assert.throws(() => G.verifyGrantedSpell(before,before,move), /wearer/)
  assert.throws(() => G.verifyGrantedSpell(before,fixture({after:true,shortcut:false}),move), /shortcut/)
})
test('stage a complete plan only once and defer spell checks to a resave', () => {
  const before = fixture(), globalsBefore = globals(before)
  const linked = fixture({after:true})
  const grant = {...move, conditions:true, linked:[{id:'Secondary',passive:'Grant'}],
    resources:[{resource,amount:1,remaining:1}],spells:[move.spell]}
  const staged = G.stageItemGrants(globalsBefore,linked,[grant])
  const d = D.parse(staged.globals)
  const block = d.raw(d.attrs.find(a => a.name==='NewAge'))
  assert.deepEqual(totals(block),[[],[[3,5]]])
  assert.equal(staged.spells.length,1)
  assert.equal(G.verifyGrantedSpell(before,block,staged.spells[0]).target.entries,1)
  assert.throws(() => G.stageItemGrants(globalsBefore,block,[grant]), /pool already changed/)
  assert.throws(() => G.stageItemGrants(globalsBefore,before,[grant]), /unexpected wearer/)
  assert.throws(() => G.stageItemGrants(globalsBefore,linked,[{...grant,conditions:false}]), /condition plan/)
})

test('refuse a shared resource breakdown even if the totals match', () => {
  const b = fixture({max:4,available:2}), m = L.parse(b)
  const [a,z] = [...m.col('game.action_resources.v1.Component',16).values()].map(p => m.ref(p))
  b.copy(b,z+48,a+48,a+64)
  assert.throws(() => G.moveResource(L.seal(b),move), /shared resource/)
})

test('ignore level padding and support absent or empty scalar breakdowns', () => {
  const b = fixture({max:4,available:3}), m = L.parse(b)
  const [a,z] = [...m.col('game.action_resources.v1.Component',16).values()].map(p => m.ref(p))
  for (const q of [a,z]) b.writeUInt32LE(0x9caa0001,q+20)
  b.fill(255,a+48,a+64)
  b.writeBigUInt64LE(b.readBigUInt64LE(z+48),z+56)
  const result = G.moveResource(L.seal(b),move)
  assert.deepEqual(totals(result),[[[2,3]],[[3,5]]])
  for (const q of [a,z]) {
    assert.equal(result.readUInt32LE(q+20),0x9caa0001)
    assert.deepEqual(result.subarray(q+48,q+64),b.subarray(q+48,q+64))
  }
  b.writeUInt32LE(1,a+16)
  assert.throws(() => G.moveResource(L.seal(b),move), /levelled/)
})

test('keep rejecting non-mirroring and composite breakdowns', () => {
  const b = fixture(), m = L.parse(b)
  const q = m.ref(m.col('game.action_resources.v1.Component',16).get(0))
  b.writeDoubleLE(0,m.ref(q+48)+16)
  assert.throws(() => G.moveResource(L.seal(b),move), /inconsistent pool/)
  b.writeBigUInt64LE(b.readBigUInt64LE(q+48)+224n,q+56)
  assert.throws(() => G.moveResource(L.seal(b),move), /unsupported resource breakdown/)
})
