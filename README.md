# comSongs

Un lettore musicale locale in stile **Material Design 3 Expressive** — colori
tonali vivaci, forme morfiche animate ("blob" espressivi), tipografia
variabile Roboto Flex/Roboto Serif e micro-interazioni fluide ovunque.

comSongs legge una cartella musicale locale (per convenzione chiamata
`comSongs`) e riproduce i brani trovati direttamente, senza server, senza
account, senza cloud.

![Material Design 3 Expressive](https://img.shields.io/badge/design-M3%20Expressive-E3B8FF)
![Lingue](https://img.shields.io/badge/lingue-IT%20%7C%20RU%20%7C%20EN-9FE8C4)
![Licenza](https://img.shields.io/badge/licenza-MIT-FFC98B)

## Due modi di usarlo

Questo repository contiene **la stessa interfaccia** (`index.html`) proposta
in due confezioni diverse:

### 1. `web/` — pagina HTML autonoma

Un unico file HTML, apribile direttamente in Chrome o Edge (serve il
supporto alla [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API)).
Nessuna installazione, nessuna build.

```bash
# basta aprirlo nel browser
open web/index.html        # macOS
xdg-open web/index.html    # Linux
start web/index.html       # Windows
```

Alla prima apertura, clicca **"Scegli cartella"** e seleziona la tua cartella
`comSongs` sul disco.

### 2. `electron/` — applicazione desktop

La stessa interfaccia, ma impacchettata come app desktop con Electron: legge
la cartella tramite Node.js (`fs`), estrae metadati e copertine con
[`music-metadata`](https://www.npmjs.com/package/music-metadata), e può
essere compilata in un eseguibile Windows (`.exe`).

```bash
cd electron
npm install
npm start
```

Per generare l'installer Windows:

```bash
npm run dist:win
```

Vedi [`electron/README.md`](electron/README.md) per i dettagli.

## Funzionalità

- **Riproduzione reale** dei file audio (`mp3`, `flac`, `wav`, `m4a`, `ogg`,
  `aac`, `wma`, `opus`) dalla cartella locale `comSongs`
- **Libreria, Preferiti, Playlist** come sezioni funzionanti, navigabili
  dalla barra laterale
- **Ricerca** e filtri nella libreria
- **Tre lingue** — Italiano (predefinito), Русский, English — cambiabili
  dalle impostazioni, senza ricaricare la pagina
- **Design vivo**: pulsante play che cambia forma in continuazione, copertina
  con inclinazione 3D che segue il cursore e torna dolcemente alla rotazione
  libera, liste che appaiono con un effetto a cascata, cuori che rimbalzano
  quando aggiungi un preferito

## Struttura del repository

```
comSongs/
├── web/
│   └── index.html          # versione standalone per il browser
├── electron/
│   ├── main.js               # processo principale: finestra, scansione cartella, IPC
│   ├── preload.js            # bridge sicuro (contextBridge) verso il renderer
│   ├── package.json          # dipendenze + configurazione electron-builder
│   ├── README.md             # istruzioni specifiche per la build desktop
│   └── src/
│       └── index.html        # la stessa interfaccia, con il bridge Electron attivo
├── LICENSE
└── README.md                 # questo file
```

`web/index.html` ed `electron/src/index.html` partono dallo stesso file:
l'interfaccia rileva automaticamente se è in esecuzione dentro Electron
(`window.comsongs` esposto dal preload) o in un browser normale
(`window.showDirectoryPicker`), e sceglie di conseguenza come leggere i file.

## Stack tecnico

- HTML/CSS/JS puri per l'interfaccia — nessun framework, nessuna build step
  per la versione web
- [Roboto Flex](https://fonts.google.com/specimen/Roboto+Flex) e
  [Roboto Serif](https://fonts.google.com/specimen/Roboto+Serif) (Google
  Fonts, assi variabili) per la tipografia
- [Electron](https://www.electronjs.org/) per la confezione desktop
- [`music-metadata`](https://www.npmjs.com/package/music-metadata) per
  leggere tag ID3/Vorbis/FLAC e copertine incorporate
- [`electron-builder`](https://www.electron.build/) per generare l'eseguibile

## Licenza

Rilasciato con licenza [MIT](LICENSE).

## Partecipazione dell'IA alla creazione di progetti

Questo progetto è stato creato utilizzando l'intelligenza artificiale. Attualmente è in fase di test, quindi potrebbe contenere bug, sia critici che minori.
