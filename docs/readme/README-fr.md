<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**Ouvrez une sauvegarde de Baldur's Gate 3, changez ce que vous voulez et gardez l'original.**

<sub>[English](../../README.md) · [Español](README-es.md) · **Français** · [Deutsch](README-de.md) · [Italiano](README-it.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-Hans.md) · [繁體中文](README-zh-Hant.md)</sub>

<img src="../screenshots/character-fr.jpg" alt="La page des caractéristiques d'un paladin de niveau 11" width="1000">

D'autres captures dans le [README anglais](../../README.md#a-look-inside).

</div>

Un éditeur de sauvegardes local pour Baldur's Gate 3 sous Windows. Il ouvre vos sauvegardes, montre ce qu'elles contiennent et écrit vos modifications dans une nouvelle sauvegarde.

> [!NOTE]
> **Testé en jeu.** Baldur's Gate 3 charge les sauvegardes dont le nom et l'apparence ont été modifiés, avec des objets ajoutés, des objets supprimés et des personnages déplacés. Chaque fichier modifié est aussi relu et vérifié avant d'être conservé. Les mods et les mises à jour du jeu peuvent encore réserver des surprises : gardez vos sauvegardes d'origine et essayez une sauvegarde normale avant une sauvegarde en mode Honneur.

## Ce qu'il vous faut

- Windows
- Baldur's Gate 3 depuis Steam ou GOG. Si l'application ne trouve pas le jeu, choisissez son dossier dans les Paramètres

Il n'y a rien d'autre à installer. L'application s'ouvre dans sa propre fenêtre avec Edge ou Chrome, ou dans un onglet de votre navigateur habituel si vous n'avez ni l'un ni l'autre. Elle lit les noms, les icônes et les polices dans votre propre copie du jeu : aucun fichier du jeu n'est donc inclus ici.

## Démarrage

1. Téléchargez [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) et décompressez-le. Node.js est inclus.
2. Quittez Baldur's Gate 3.
3. Double-cliquez sur `start.cmd`.

Ou installez l'application avec une commande dans PowerShell. Elle crée des raccourcis sur le bureau et dans le menu Démarrer ; relancez-la pour mettre à jour :

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

Vous pouvez aussi [télécharger le code source](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip) et ouvrir `start.cmd`. Il vous faut alors [Node.js](https://nodejs.org) 22.15 ou plus récent.

Le premier démarrage prend quelques secondes de plus, car l'application lit les noms dans les fichiers du jeu.

## Ce que vous pouvez modifier

| Domaine | Modifiable |
|---|---|
| Personnage | Points de vie, expérience, caractéristiques, ressources, ainsi que certaines compétences, dons, sorts et passifs |
| Personnages personnalisés | Nom, couleurs, cheveux, tête, barbe, tatouage, maquillage, cicatrice et voix |
| Position | Coordonnées, ou déplacement vers un point de passage ou un compagnon de la même région |
| Inventaire | Ajouter la plupart des objets, en supprimer certains, modifier les quantités, échanger objets équipés et transportés |
| Ensembles et apparences | Enregistrer une liste d'objets ou une apparence et l'utiliser dans n'importe quelle sauvegarde |
| Actions rapides | Repos pour tous, même expérience pour tout le groupe, déverrouillage de tous les points de passage |
| Monde | Voir les cartes des régions, déverrouiller des points de passage, révéler des lieux, indicateurs d'histoire, jours écoulés, approbation des compagnons, entrées du journal |
| Succès Tacticien | Faire compter la partie comme Tacticien depuis le début. La difficulté se change dans le jeu. Pas encore confirmé en jeu |
| Modes de difficulté | Parcourir les cinq modes avec les images et les règles du jeu, et voir celui de la sauvegarde. Consultation seule |

La race, la classe, la sous-classe et la région sont seulement affichées. Le jeu les enregistre à de nombreux endroits qui doivent concorder, et on ne sait pas encore comment tous les modifier sans risque.

Un objet ne peut être supprimé que si rien d'autre dans la sauvegarde n'y fait référence. Les conteneurs, les clés, les objets d'histoire et ceux dont l'histoire ou une région garde la trace doivent rester, et l'application explique pourquoi.

Les indicateurs d'histoire n'exécutent pas les scripts qui les suivent normalement. En modifier un peut donc laisser une quête dans un état que le jeu ne produit jamais.

## S'y retrouver

- `Ctrl+K` trouve les personnages, objets, quêtes, points de passage et écrans de la sauvegarde ouverte.
- `Ctrl+clic` sélectionne plusieurs objets du sac, pour les supprimer ou copier leurs ID.
- Marquez un objet d'une étoile pour le garder sous **Objets et recherche**, à côté des derniers ajoutés.
- Appuyez sur `?` pour voir tous les raccourcis et les réglages.

## Vos sauvegardes

- Une sauvegarde normale n'est jamais écrasée. Vos modifications deviennent une nouvelle sauvegarde.
- Le mode Honneur n'a qu'un seul emplacement : cette sauvegarde est donc remplacée. Une copie de secours est faite avant.
- Une copie de secours est restaurée entièrement ou pas du tout, et la sauvegarde actuelle est d'abord copiée.
- Les copies de secours, exportations, ensembles, apparences, réglages et le cache des noms se trouvent dans `Documents\BG3 Save Editor`.
- L'application n'écoute que sur votre propre ordinateur (127.0.0.1) et n'envoie rien sur Internet.

## Langues

L'application existe en français, anglais, espagnol, allemand, italien, japonais, coréen et chinois simplifié et traditionnel. Elle démarre dans la langue de Windows, et vous pouvez en changer dans Réglages. Les noms des objets, sorts et quêtes viennent de votre jeu : ils sont en français si le jeu est installé dans cette langue, sinon en anglais. Aucun locuteur natif n'a encore relu les traductions : [les corrections sont bienvenues](../../CONTRIBUTING.md#translations).

## Tests

Les tests ont besoin d'une vraie sauvegarde et n'écrivent que dans des fichiers temporaires :

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## Mentions légales

Ceci est un projet de fans non officiel. Il n'est ni affilié à Larian Studios ou à Wizards of the Coast, ni approuvé par eux. Baldur's Gate 3 et son contenu appartiennent à leurs propriétaires.

Le code est publié sous [licence MIT](../../LICENSE), qui ne couvre pas les images du jeu dans les captures.
