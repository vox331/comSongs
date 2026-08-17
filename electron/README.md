# comSongs — Electron app

> Questa cartella contiene la versione desktop (Electron) di comSongs.
> Per la panoramica generale del progetto, vedi il [README principale](../README.md).

Локальный музыкальный плеер в стиле Material Design 3 Expressive.
Сканирует папку `comSongs` на диске (по умолчанию `Музыка/comSongs`,
затем `~/comSongs`) и воспроизводит найденные аудиофайлы.

Интерфейс (`src/index.html`) один и тот же файл, что используется и как
самостоятельная HTML-страница в браузере (через File System Access API),
и здесь — внутри Electron он автоматически переключается на IPC-мост
к Node `fs`, как только обнаруживает `window.comsongs`.

## Запуск

```bash
npm install
npm start
```

Если что-то не работает (например кнопка выбора папки), запустите с открытой
консолью разработчика, чтобы увидеть точную ошибку:

```bash
# macOS / Linux
COMSONGS_DEBUG=1 npm start

# Windows (PowerShell)
$env:COMSONGS_DEBUG=1; npm start

# Windows (cmd)
set COMSONGS_DEBUG=1 && npm start
```

Логи главного процесса (main.js) выводятся прямо в терминал, откуда запущен
`npm start`; логи из интерфейса дублируются туда же благодаря пробросу
console-message из renderer.


## Сборка .exe (Windows)

```bash
npm install
npm run dist:win
```

Файлы появятся в `release/`: установщик NSIS и портативная версия.

## Структура

```
electron/
├── main.js         # окно, сканирование папки, IPC-обработчики
├── preload.js       # contextBridge — безопасный доступ к main из renderer
├── src/
│   └── index.html    # весь UI (разметка + стили + клиентский JS)
└── package.json
```

## Как это работает

1. `main.js` при старте определяет папку `comSongs` (или путь, сохранённый
   пользователем ранее в `userData/comsongs-config.json`).
2. По запросу из интерфейса (`comsongs:get-library`) главный процесс
   рекурсивно сканирует папку, читает метаданные и обложки через
   `music-metadata`, возвращает список треков.
3. `preload.js` пробрасывает в `window.comsongs` только безопасный набор
   методов (`getLibrary`, `rescan`, `chooseFolder`, `toFileUrl`) —
   `contextIsolation: true`, `nodeIntegration: false`.
4. Воспроизведение — обычный `<audio src="file://…">`.

## Поддерживаемые форматы

`.mp3`, `.flac`, `.wav`, `.m4a`, `.ogg`, `.aac`, `.wma`, `.opus`
(реальное воспроизведение зависит от кодеков Chromium — mp3/flac/wav/m4a/ogg/aac
работают из коробки).

## Иконка

По умолчанию используется иконка Electron. Чтобы задать свою — положите
`assets/icon.ico` (256×256) и добавьте в `package.json` внутри `build.win`
строку `"icon": "assets/icon.ico"`.
