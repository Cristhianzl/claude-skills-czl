# Setup from zero

Install two programs, then let the project bring the rest. It takes about 1.5 GB of disk, mostly the browser and the voice. Tested on macOS and Linux. Windows uses the same tools, but hasn't been tried yet.

## 1. Node.js 22.12 or newer

| System | Command |
|---|---|
| macOS | `brew install node`, or the installer from nodejs.org |
| Windows | `winget install OpenJS.NodeJS.LTS` |
| Linux | your package manager if it has 22.12 or newer, otherwise the installer from nodejs.org |

## 2. uv

It runs the voice scripts and downloads the right Python for them, so a system Python isn't needed.

| System | Command |
|---|---|
| macOS, Linux | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| Windows | `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 \| iex"` |

Open a new terminal afterwards, so `uv` is found.

## 3. The project

Copy the `template` folder from this skill, rename it, and run this inside it:

```bash
npm ci
npx playwright install chromium               # on Linux: npx playwright install --with-deps chromium
npm run setup                                 # three "ok" lines mean the machine is ready
npm run narrate                               # the first run downloads the voice, about 350 MB
npm run render
```

`out/film.mp4` is the starter film, a minute and a half with voice. If it plays, everything works.

## What gets installed, and why

| Tool | Job | License |
|---|---|---|
| Motion (`motion`) | Runs each scene as one timeline that can jump to any instant | MIT |
| React, Vite, TypeScript | The scenes, and the page that shows them | MIT, Apache-2.0 |
| Playwright with Chromium | Opens the page and photographs every frame; also takes product screenshots | Apache-2.0 |
| `ffmpeg-static` | Encodes the frames, levels the voice, joins both. No system ffmpeg needed | GPL-3.0 (a separate program; it doesn't affect your video) |
| Kokoro (`kokoro-onnx`) | The voice. Runs offline on the processor | Apache-2.0 model, MIT code |
| faster-whisper | Transcribes the narration for `npm run listen`; downloads about 150 MB on first use | MIT |
| Inter, JetBrains Mono | Fonts, installed with the project | OFL-1.1 |
| Lucide | Icons | ISC |

Versions are pinned in `package-lock.json` and `scripts/requirements.txt`, so the film renders the same next year.

The voice is stored once per computer in `.cache/kokoro-onnx` inside the home folder. Set `KOKORO_HOME` to keep it elsewhere, or to reuse a copy on a computer without internet.

## When something fails

| Symptom | Cause and fix |
|---|---|
| `missing Chromium` on Linux | System libraries are missing. `npx playwright install --with-deps chromium` (asks for sudo) |
| `missing ffmpeg` | The install script was blocked. `npm rebuild ffmpeg-static`, or set `FFMPEG_BIN` to an ffmpeg you already have |
| `uv: command not found` | Open a new terminal |
| The voice download stops | Run `npm run narrate` again. A partial or altered file is never used |
| No internet, or no voice wanted | `npm run narrate -- --silent` estimates the timing, and everything else works the same |
| The render is slow, or the computer freezes | `npm run render -- --workers 3`. Each worker is a browser that takes about 400 MB of memory |
| `The film did not start` | A scene has an error. `npm run typecheck`, then read the lines starting with `!` |
