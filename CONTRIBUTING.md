# Contributing

## Report a problem

Open an issue and say what you did, what you expected and what happened. The game version is under World, Campaign. A save file can help, but it holds your character names and your whole playthrough, so only attach one you are happy to share.

It also helps to hear whether edited saves load after a game update or with mods. Use a normal save, and keep the original.

## The code

There are no dependencies and no build step.

| Folder | What is in it |
|---|---|
| `src/server.js` | The local server and its API |
| `src/game.js` | Find where the game is installed |
| `src/model.js`, `world.js`, `items.js`, `remove.js`, `story.js` | Read a save and write the changes |
| `src/pak.js`, `lsf.js`, `lsmf.js`, `graph.js` | The game's file formats |
| `src/catalog.js`, `describe.js`, `assets.js`, `maps.js` | Names, texts, icons and maps from the installed game |
| `src/ui/` | The page, in plain JavaScript and CSS |
| `tests/` | Tests |
| `install.ps1` | The install command in the README |
| `tools/package.ps1` | Builds the ready-made ZIP with Node.js in it |

## Tests

```powershell
npm test
```

Tests that need a real save are skipped until you point to one. They write only to temporary files, and they need the game installed:

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

Never commit saves or files from the game.

## Translations

Each language is one file in `src/ui/lang/`, with the English text to the left and the translation to the right. `{0}`, `{1}` and so on are filled in by the app and have to stay, in any order that suits the language. `npm test` checks that nothing is missing.

To add a language, copy one of the files, translate it, and add the language to the list at the top of `src/language.js`.

## Releases

Change the version in `package.json`, commit, and push a tag with the same number, such as `v1.0.0`. GitHub then runs the tests, builds the ZIP and publishes the release.
