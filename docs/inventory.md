# Moving unequipped items in batches

This is a library operation on the NewAge block in Globals.lsf. It does not
add a user interface or write files. For example, from the repository root:

```js
const { transferInventory } = require('./src/inventory')
const updated = transferInventory(newAge, [
  { from: chest, to: firstCharacter, items: [sword] },
  { from: firstCharacter, to: secondCharacter, items: [root, member] },
  { from: secondCharacter, to: chest, items: [shield] }
])
```

Use a Buffer and the entity IDs from `lsmf.parse(newAge).ents` (32 hex
digits in file order). Each move names the original top-level owner and
one complete stack, including every member ID once. A single unstacked
item needs just its own ID. A quantity of ten need not mean ten IDs.

- Sources can include bags nested inside a pack or camp chest. The destination
  is always a character's main pack or a camp chest. A character can take
  items out of their own bags. Chest-to-chest transfers are unsupported.
- Select eligible items and party members before calling. Check plot links,
  status effects and flags outside this block. Wares flags live in the outer
  item records and should be left intact. No shortcuts are rewritten.
- The function rejects equipment, containers, partial stacks, repeated items,
  stale locations and inconsistent ownership. It requires existing inverse
  ownership rows for owners whose lists change. External ownership links
  that cannot be checked here are unsupported.
- On success the result is a new checksummed Buffer. Rebuild Globals.lsf
  with the new block length and save to a separate file. On failure the
  function throws and leaves the input unchanged.

Run the synthetic tests with `node --test tests/inventory.test.js`.
