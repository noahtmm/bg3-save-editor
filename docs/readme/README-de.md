<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**Öffne einen Spielstand von Baldur's Gate 3, ändere, was du willst, und behalte das Original.**

<sub>[English](../../README.md) · [Español](README-es.md) · [Français](README-fr.md) · **Deutsch** · [Italiano](README-it.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-Hans.md) · [繁體中文](README-zh-Hant.md)</sub>

<img src="../screenshots/character-de.jpg" alt="Die Seite Attribute eines Paladins der Stufe 11" width="1000">

Weitere Bilder im [englischen README](../../README.md#a-look-inside).

</div>

Ein lokaler Spielstand-Editor für Baldur's Gate 3 unter Windows. Er öffnet deine Spielstände, zeigt ihren Inhalt und schreibt deine Änderungen in einen neuen Spielstand.

> [!NOTE]
> **Im Spiel getestet.** Baldur's Gate 3 lädt Spielstände mit geändertem Namen und Aussehen, hinzugefügten Gegenständen, entfernten Gegenständen und versetzten Charakteren. Außerdem wird jede bearbeitete Datei erneut gelesen und geprüft, bevor sie behalten wird. Mods und Spiel-Updates können trotzdem für Überraschungen sorgen. Behalte deine ursprünglichen Spielstände und probiere zuerst einen normalen Spielstand aus, bevor du einen im Ehrenmodus bearbeitest.

## Was du brauchst

- Windows
- Baldur's Gate 3 von Steam oder GOG. Findet die App das Spiel nicht, wähle seinen Ordner in den Einstellungen

Mehr muss nicht installiert werden. Die App öffnet sich in einem eigenen Fenster in Edge oder Chrome, oder als Tab in deinem üblichen Browser, falls du keinen von beiden hast. Namen, Symbole und Schriften liest sie aus deiner eigenen Kopie des Spiels, deshalb sind hier keine Spieldateien enthalten.

## Start

1. Lade [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) herunter und entpacke die Datei. Node.js ist enthalten.
2. Beende Baldur's Gate 3.
3. Doppelklicke auf `start.cmd`.

Oder installiere die App mit einem Befehl in PowerShell. Er legt Verknüpfungen auf dem Desktop und im Startmenü an. Führe ihn erneut aus, um die App zu aktualisieren:

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

Du kannst auch den [Quellcode herunterladen](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip) und `start.cmd` öffnen. Dann brauchst du [Node.js](https://nodejs.org) 22.15 oder neuer.

Der erste Start dauert ein paar Sekunden länger, weil die App die Namen aus den Spieldateien liest.

## Was du ändern kannst

| Bereich | Bearbeitbar |
|---|---|
| Charakter | Trefferpunkte, Erfahrung, Attributswerte, Ressourcen sowie einige Fertigkeiten, Talente, Zauber und passive Merkmale |
| Eigene Charaktere | Name, Farben, Haare, Kopf, Bart, Tätowierung, Make-up, Narbe und Stimme |
| Position | Koordinaten oder Versetzen zu einem Wegpunkt oder Gefährten in derselben Region |
| Inventar | Die meisten Gegenstände hinzufügen, einige entfernen, Stapelgrößen ändern, getragene und mitgeführte Gegenstände tauschen |
| Sets und Aussehen | Eine Gegenstandsliste oder ein Aussehen speichern und in jedem Spielstand verwenden |
| Schnellaktionen | Rast für alle, gleiche Erfahrung für die Gruppe, alle Wegpunkte freischalten |
| Welt | Regionskarten ansehen, Wegpunkte freischalten, Orte aufdecken, Story-Flags, vergangene Tage, Zustimmung der Gefährten, Tagebucheinträge |
| Taktiker-Erfolg | Den Durchgang als Taktiker von Anfang an zählen lassen. Die Schwierigkeit selbst änderst du im Spiel. Noch nicht im Spiel bestätigt |
| Schwierigkeitsmodi | Alle fünf Modi mit den Bildern und Regeln des Spiels durchblättern und sehen, welcher im Spielstand aktiv ist. Nur Ansicht |

Volk, Klasse, Unterklasse und Region werden nur angezeigt. Das Spiel speichert sie an vielen Stellen, die übereinstimmen müssen, und noch ist nicht bekannt, wie man alle sicher ändert.

Ein Gegenstand lässt sich nur entfernen, wenn nichts anderes im Spielstand auf ihn verweist. Behälter, Schlüssel, Story-Gegenstände und solche, die sich die Story oder eine Region merkt, müssen bleiben, und die App sagt warum.

Story-Flags führen die Skripte, die normalerweise darauf folgen, nicht aus. Eine Änderung kann eine Quest also in einen Zustand bringen, den das Spiel selbst nie erzeugt.

## Zurechtfinden

- `Strg+K` findet Charaktere, Gegenstände, Quests, Wegpunkte und Ansichten im geöffneten Spielstand.
- `Strg+Klick` wählt mehrere Gegenstände in der Tasche aus, um sie zu entfernen oder ihre IDs zu kopieren.
- Markiere einen Gegenstand mit einem Stern, um ihn unter **Gegenstände & Suche** zu behalten, neben den zuletzt hinzugefügten.
- Drücke `?` für alle Tastenkürzel und die Einstellungen.

## Deine Spielstände

- Ein normaler Spielstand wird nie überschrieben. Deine Änderungen werden ein neuer Spielstand.
- Der Ehrenmodus hat nur einen Speicherplatz, deshalb wird dieser Spielstand ersetzt. Vorher wird eine Sicherung erstellt.
- Eine Sicherung wird vollständig oder gar nicht wiederhergestellt, und der aktuelle Spielstand wird vorher gesichert.
- Sicherungen, Exporte, Sets, Aussehen, Einstellungen und der Namens-Cache liegen in `Documents\BG3 Save Editor`.
- Die App ist nur auf deinem eigenen Computer erreichbar (127.0.0.1) und sendet nichts ins Internet.

## Sprachen

Die App gibt es auf Deutsch, Englisch, Spanisch, Französisch, Italienisch, Japanisch, Koreanisch sowie in vereinfachtem und traditionellem Chinesisch. Sie startet in der Sprache von Windows, ändern kannst du sie unter Einstellungen. Namen von Gegenständen, Zaubern und Quests stammen aus deinem Spiel: Sie sind deutsch, wenn das Spiel auf Deutsch installiert ist, sonst englisch. Die Übersetzungen wurden noch nicht von Muttersprachlern geprüft, [Korrekturen sind willkommen](../../CONTRIBUTING.md#translations).

## Tests

Die Tests brauchen einen echten Spielstand und schreiben nur in temporäre Dateien:

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## Rechtliches

Dies ist ein inoffizielles Fanprojekt. Es steht in keiner Verbindung zu Larian Studios oder Wizards of the Coast und wird von ihnen nicht unterstützt. Baldur's Gate 3 und seine Inhalte gehören ihren Eigentümern.

Der Code steht unter der [MIT-Lizenz](../../LICENSE). Sie gilt nicht für die Spielgrafiken in den Bildern.
