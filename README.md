<div align="center">

<img src="docs/logo.svg" alt="BG3 Save Editor logo: a twenty-sided die with a save arrow" width="130">

# BG3 Save Editor

**Open a Baldur's Gate 3 save, change what you want, and keep the original.**

Characters, items, looks, waypoints and the journal, in an interface<br>
drawn with the art from your own copy of the game.

[![Tests](https://github.com/noahtmm/bg3-save-editor/actions/workflows/tests.yml/badge.svg)](https://github.com/noahtmm/bg3-save-editor/actions/workflows/tests.yml)
![Windows](https://img.shields.io/badge/Windows-10%20and%2011-1e4a5c?style=flat-square)
![Node.js 22.15 or later](https://img.shields.io/badge/Node.js-22.15%2B-b98146?style=flat-square)
![No dependencies](https://img.shields.io/badge/dependencies-none-6d5c4d?style=flat-square)
[![MIT license](https://img.shields.io/badge/license-MIT-f2c989?style=flat-square)](LICENSE)

<sub>**English** · [Español](docs/readme/README-es.md) · [Français](docs/readme/README-fr.md) · [Deutsch](docs/readme/README-de.md) · [Italiano](docs/readme/README-it.md) · [日本語](docs/readme/README-ja.md) · [한국어](docs/readme/README-ko.md) · [简体中文](docs/readme/README-zh-Hans.md) · [繁體中文](docs/readme/README-zh-Hant.md)</sub>

<img src="docs/screenshots/character-en.jpg" alt="The Abilities page for a level 11 paladin: six scores with plus and minus buttons, the party's portraits to the left and a summary to the right" width="1000">

[Get started](#get-started) · [What you can change](#what-you-can-change) · [Your saves](#your-saves) · [Contributing](CONTRIBUTING.md)

</div>

> [!NOTE]
> **Tested in the game.** Saves with a changed name and looks, added items, removed items and moved characters load in Baldur's Gate 3. Every edited file is also read back and checked before it is kept. Mods and game updates can still cause surprises, so keep your original saves, and try a normal save before an Honour Mode one.

## Get started

You need Windows and Baldur's Gate 3 from Steam or GOG. If the app does not find the game, choose its folder in Settings. Choose one of these ways to get the app, and quit the game before you save.

### Download and run

1. Download [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) and unpack it.
2. Double-click `start.cmd`.

Node.js is included, so there is nothing else to install.

### Install with one command

Paste this into PowerShell:

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

It installs the same download for your user, without administrator rights, and adds shortcuts to the desktop and the Start menu. You can [read the script](install.ps1) first. Run the command again to update. To remove the app, delete the shortcuts and the folder `%LOCALAPPDATA%\Programs\BG3 Save Editor`.

### Run the source code

Install [Node.js](https://nodejs.org) 22.15 or later, [download the code](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip) or clone it, and double-click `start.cmd`.

### The first start

The app opens in its own window in Edge or Chrome, or as a tab in your usual browser if you have neither. The first start takes a few seconds longer, because the app reads the names from the game files.

## A look inside

### Add items from the whole game

Search, filter by type and rarity, then double-click or drag an item to a bag or a portrait. Hover to compare it with what the character wears.

<img src="docs/screenshots/add-items.jpg" alt="The inventory with a character's bag in the middle and a searchable list of the game's items to the right" width="900">

### Change how a character looks

Custom characters can get new colours, hair, head, beard, tattoo, makeup, scar and voice. Save a look and use it in another save.

<img src="docs/screenshots/appearance.jpg" alt="The Appearance page with colours for skin, hair and eyes, and lists for each feature" width="900">

### See the region maps

Unlock waypoints, reveal places, or move a character to a waypoint or a companion.

<img src="docs/screenshots/map.jpg" alt="The map of the Lower City with waypoints, places and the party marked" width="900">

### Check everything before you save

Each change is listed next to the original value. Undo a single one, or go back through the history.

<img src="docs/screenshots/changes.jpg" alt="A table with four changes, each with its original and new value and a Remove button" width="900">

## What you can change

| Area | Editable |
|---|---|
| Character | Hit points, XP, ability scores, resources, some skills, feats, spells and passives |
| Custom characters | Name, colours, hair, head, beard, tattoo, makeup, scar and voice |
| Position | Coordinates, or a move to a waypoint or companion in the same region |
| Inventory | Add most items, remove some, change stack sizes, swap worn and carried items |
| Item sets and looks | Save a list of items or a look, and use it in any save |
| Quick actions | Rest everyone, give the party the same experience, unlock all waypoints |
| World | Waypoints, places, story flags, days passed, companion approval, journal entries |
| Tactician achievement | Make a playthrough count as Tactician from the start. The difficulty itself is changed in the game. Not proven in the game yet |
| Difficulty modes | Browse all five modes with the game's own pictures and rules, and see which one the save is on. View only |

<details>
<summary><b>What it cannot do, and why</b></summary>

- **Race, class, subclass and region are only shown.** The game stores them in many places that have to agree, and it is not yet known how to change them all safely.
- **Some items have to stay.** An item can only be removed when nothing else in the save refers to it. Containers, keys, story items and items the story or a region remembers cannot be removed, and the app says why.
- **Story flags do not run scripts.** Changing one can leave a quest in a state the game never makes.
- **Items already in a save cannot move to another character.** New ones can go to anyone.

</details>

## Your saves

- **Normal saves are never overwritten.** Your changes become a new save.
- **Honour Mode has a single slot,** so that save is replaced. A backup is made first.
- **A backup is restored fully or not at all,** and the current save is backed up first.
- **Nothing leaves your computer.** The app only listens on 127.0.0.1 and sends nothing to the internet.
- Backups, exports, item sets, looks, settings and the name cache are in `Documents\BG3 Save Editor`.

## Languages

The app speaks English, Spanish, French, German, Italian, Japanese, Korean, Simplified Chinese and Traditional Chinese. It starts in the language Windows uses, and you can change it under Settings.

Names of items, spells and quests come from your game. They are in your language when the game is installed in it, otherwise in English. The translations have not been checked by native speakers yet, so [corrections are welcome](CONTRIBUTING.md#translations).

## Shortcuts

| Keys | What they do |
|---|---|
| `Ctrl+K` | Find characters, items, quests, waypoints and screens in the open save |
| `Ctrl+click` | Choose several items in the bag, to remove them or copy their IDs |
| `Ctrl+Z`, `Ctrl+Y` | Undo, redo |
| `?` | All shortcuts and the settings |

## How it works

A small local server written in Node.js reads the save, and a page in your browser shows it. Names, icons, maps and fonts are read from your installed game when they are needed, so no game files are included here. When you save, the app writes a new file, reads it back and compares it with the original. If anything other than your changes differs, the file is thrown away.

## Contributing

Bug reports, translations and tests in the game are all useful. [CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is laid out and how to run the tests.

## License and legal

The code is released under the [MIT license](LICENSE). The license does not cover the game art in the screenshots.

This is an unofficial fan project. It is not affiliated with or endorsed by Larian Studios or Wizards of the Coast. Baldur's Gate 3, its content and the game art in the screenshots belong to their owners.
