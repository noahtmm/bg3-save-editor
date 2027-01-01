<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**Apri un salvataggio di Baldur's Gate 3, cambia quello che vuoi e conserva l'originale.**

<sub>[English](../../README.md) · [Español](README-es.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · **Italiano** · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-Hans.md) · [繁體中文](README-zh-Hant.md)</sub>

<img src="../screenshots/character-it.jpg" alt="La pagina delle caratteristiche di un paladino di livello 11" width="1000">

Altre immagini nel [README inglese](../../README.md#a-look-inside).

</div>

Un editor locale di salvataggi per Baldur's Gate 3 su Windows. Apre i tuoi salvataggi, mostra cosa contengono e scrive le modifiche in un nuovo salvataggio.

> [!NOTE]
> **Testato nel gioco.** Baldur's Gate 3 carica i salvataggi con nome e aspetto modificati, oggetti aggiunti, oggetti rimossi e personaggi spostati. Inoltre ogni file modificato viene riletto e controllato prima di essere conservato. Mod e aggiornamenti del gioco possono comunque riservare sorprese: conserva i salvataggi originali e prova con un salvataggio normale prima di uno in Modalità Onore.

## Cosa ti serve

- Windows
- Baldur's Gate 3 da Steam o GOG. Se l'app non trova il gioco, scegli la sua cartella nelle Impostazioni

Non c'è altro da installare. L'app si apre in una finestra propria in Edge o Chrome, oppure in una scheda del tuo browser abituale se non hai nessuno dei due. Legge nomi, icone e caratteri dalla tua copia del gioco, quindi qui non è incluso alcun file del gioco.

## Avvio

1. Scarica [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) ed estrailo. Node.js è incluso.
2. Chiudi Baldur's Gate 3.
3. Fai doppio clic su `start.cmd`.

Oppure installa l'app con un comando in PowerShell. Crea collegamenti sul desktop e nel menu Start; eseguilo di nuovo per aggiornare:

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

Puoi anche [scaricare il codice sorgente](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip) e aprire `start.cmd`. In questo caso ti serve [Node.js](https://nodejs.org) 22.15 o successivo.

Il primo avvio richiede qualche secondo in più, perché l'app legge i nomi dai file del gioco.

## Cosa puoi modificare

| Area | Modificabile |
|---|---|
| Personaggio | Punti ferita, esperienza, punteggi di caratteristica, risorse e alcune abilità, talenti, incantesimi e tratti passivi |
| Personaggi personalizzati | Nome, colori, capelli, testa, barba, tatuaggio, trucco, cicatrice e voce |
| Posizione | Coordinate, oppure spostamento a un punto di viaggio o a un compagno nella stessa regione |
| Inventario | Aggiungere la maggior parte degli oggetti, rimuoverne alcuni, cambiare le quantità, scambiare oggetti indossati e trasportati |
| Set e aspetti | Salvare un elenco di oggetti o un aspetto e usarlo in qualsiasi salvataggio |
| Azioni rapide | Riposo per tutti, stessa esperienza per il gruppo, sblocco di tutti i punti di viaggio |
| Mondo | Vedere le mappe delle regioni, sbloccare punti di viaggio, rivelare luoghi, indicatori della storia, giorni trascorsi, approvazione dei compagni, voci del diario |
| Obiettivo Tattico | Far contare la partita come Tattico dall'inizio. La difficoltà si cambia nel gioco. Non ancora confermato nel gioco |
| Modalità di difficoltà | Sfoglia le cinque modalità con immagini e regole del gioco e vedi quella del salvataggio. Sola visualizzazione |

Razza, classe, sottoclasse e regione sono solo mostrate. Il gioco le salva in molti punti che devono coincidere, e non si sa ancora come modificarli tutti in sicurezza.

Un oggetto può essere rimosso solo quando nient'altro nel salvataggio vi fa riferimento. Contenitori, chiavi, oggetti della storia e quelli che la storia o una regione ricorda devono restare, e l'app spiega perché.

Gli indicatori della storia non eseguono gli script che normalmente li seguono, quindi modificarne uno può lasciare una missione in uno stato che il gioco non crea mai.

## Come orientarsi

- `Ctrl+K` trova personaggi, oggetti, missioni, punti di viaggio e schermate nel salvataggio aperto.
- `Ctrl+clic` seleziona più oggetti nella borsa, per rimuoverli o copiarne gli ID.
- Segna un oggetto con una stella per tenerlo in **Oggetti e ricerca**, accanto agli ultimi aggiunti.
- Premi `?` per tutte le scorciatoie e le impostazioni.

## I tuoi salvataggi

- Un salvataggio normale non viene mai sovrascritto. Le tue modifiche diventano un nuovo salvataggio.
- La Modalità Onore ha un solo slot, quindi quel salvataggio viene sostituito. Prima viene fatto un backup.
- Un backup viene ripristinato per intero o per niente, e prima viene fatto un backup del salvataggio attuale.
- Backup, esportazioni, set, aspetti, impostazioni e la cache dei nomi si trovano in `Documents\BG3 Save Editor`.
- L'app è in ascolto solo sul tuo computer (127.0.0.1) e non invia nulla a internet.

## Lingue

L'app è disponibile in italiano, inglese, spagnolo, francese, tedesco, giapponese, coreano e cinese semplificato e tradizionale. Si avvia nella lingua di Windows e puoi cambiarla in Impostazioni. I nomi di oggetti, incantesimi e missioni vengono dal tuo gioco: sono in italiano se il gioco è installato in italiano, altrimenti in inglese. Nessun madrelingua ha ancora controllato le traduzioni, quindi [le correzioni sono benvenute](../../CONTRIBUTING.md#translations).

## Test

I test richiedono un salvataggio reale e scrivono solo in file temporanei:

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## Note legali

Questo è un progetto amatoriale non ufficiale. Non è affiliato a Larian Studios o Wizards of the Coast, né approvato da loro. Baldur's Gate 3 e i suoi contenuti appartengono ai rispettivi proprietari.

Il codice è distribuito con la [licenza MIT](../../LICENSE), che non copre la grafica del gioco nelle immagini.
