# JARVIS AI Assistant

## Overview

A JARVIS-inspired AI assistant interface built for Raspberry Pi 5 (8GB). Features a dark navy + electric cyan HUD-style UI with voice input/output, live camera feed with vision analysis, streaming AI via Ollama/Gemma, sidebar navigation, file server, RC/drone control panel, market intelligence, system stats, model manager, GPIO pin map, 3D print studio with downloadable STL generator, a script studio for generating vehicle controller Python scripts, and a settings page for live configuration and network access info. Accessible remotely from any browser on the network.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/jarvis, port 5173)
- **API framework**: Express 5 (artifacts/api-server, port 8080)
- **Validation**: Zod, `drizzle-zod`
- **API codegen**: Orval (from lib/api-spec/openapi.yaml)
- **Build**: esbuild
- **AI backend**: Ollama with Gemma (runs locally on Pi)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema (dev only)

## Frontend Pages (artifacts/jarvis/src/pages/)

| Path | Page | Description |
|---|---|---|
| `/` | home.tsx | JARVIS AI chat — voice, camera, SSE streaming |
| `/system` | system.tsx | System Monitor — CPU, RAM, disk, temp, uptime |
| `/files` | files.tsx | File Server — browse, upload, download, delete |
| `/controls` | controls.tsx | RC/Drone Control — D-pad, speed, car/drone modes |
| `/market` | market.tsx | Market Intelligence — watchlist, quotes, Gemma analysis |
| `/models` | models.tsx | Model Manager — pull/delete Ollama models with live progress |
| `/gpio` | gpio.tsx | GPIO Pin Map — interactive Pi 5 40-pin header, assign labels, localStorage persisted |
| `/print` | print.tsx | 3D Print Studio — parametric STL generator for Pi5 tray, camera arm, L298N tray, RC bumper |
| `/scripts` | scripts.tsx | Script Studio — generates Python/Bash/systemd files from GPIO assignments |
| `/docs` | docs.tsx | Comprehensive documentation — 12 sections |
| `/settings` | settings.tsx | Settings — live server config, Ollama test, user preferences, network access URLs |

All pages share a collapsible left sidebar (`jarvis-layout.tsx`) with icon navigation.

## Shared Frontend Library

- `src/lib/stl-gen.ts` — in-browser ASCII STL generator (box, cylinder, tube primitives + Pi5 tray, camera arm, L298N tray, RC bumper generators)

## API Routes (artifacts/api-server/src/routes/)

### jarvis.ts
- `GET /api/jarvis/status` — Ollama status + model list + defaultModel
- `GET /api/jarvis/models` — available Ollama models with sizes
- `POST /api/jarvis/chat` — SSE streaming chat proxy to Ollama (supports images for vision models)
- `POST /api/jarvis/models/pull` — SSE streaming model pull from Ollama registry
- `DELETE /api/jarvis/models/:name` — delete an installed Ollama model

### system.ts
- `GET /api/system/stats` — CPU, memory, disk, temp, uptime, loadavg
- `GET /api/system/config` — non-sensitive env vars (OLLAMA_URL, DEFAULT_MODEL, FILE_ROOT, hostname, platform, network interfaces)

### files.ts
- `GET /api/files/list?path=` — list directory contents
- `GET /api/files/download?path=` — download/serve a file
- `POST /api/files/upload?path=` — upload file (multer, field: `file`)
- `DELETE /api/files/delete?path=` — delete file or empty dir
- Env: `FILE_ROOT` (default: `$HOME`)

### rc.ts (RC/drone command relay)
- `POST /api/rc/command` — send direction+speed command
- `GET /api/rc/status` — queue depth, last command, vehicleConnected
- `GET /api/rc/queue` — poll pending commands (vehicle script polls this)
- `POST /api/rc/ack` — clear the command queue
- Vehicle script: poll `GET /api/rc/queue` every 50-100ms, then `POST /api/rc/ack`

### stocks.ts
- `GET /api/stocks/watchlist` — saved symbols (in-memory, default: AAPL MSFT NVDA TSLA SPY)
- `PUT /api/stocks/watchlist` — update saved symbols
- `GET /api/stocks/quotes?symbols=AAPL,TSLA` — fetch real-time quotes (yahoo-finance2)
- `POST /api/stocks/analyze` — SSE streaming Gemma market intelligence brief

## Ollama Configuration

- `OLLAMA_URL` — Ollama base URL (default: `http://localhost:11434`)
- `OLLAMA_DEFAULT_MODEL` — model name (default: `gemma3`)

## GPIO Pin Assignments

GPIO assignments are stored in `localStorage` under key `jarvis-gpio-assignments` as a JSON object mapping GPIO number → label string. The GPIO Map and Script Studio pages share this storage.

Default JARVIS RC pins (BCM numbering):
- GPIO 17 → L298N IN1 (Motor A forward)
- GPIO 18 → L298N IN2 (Motor A backward)
- GPIO 22 → L298N IN3 (Motor B forward)
- GPIO 23 → L298N IN4 (Motor B backward)
- GPIO 25 → L298N ENA (Motor A PWM)
- GPIO 24 → L298N ENB (Motor B PWM)
- GPIO 12 → Servo Steering (PWM0)
- GPIO 8  → UART TX (to FC)
- GPIO 10 → UART RX (from FC)

## 3D Print Files

- `artifacts/jarvis/public/stl/k1c-pi-camera-mount.scad` — OpenSCAD parametric Pi 5 tray + camera arm mount
- `artifacts/jarvis/public/stl/k1c-pi-camera-mount-README.txt` — print settings + instructions

The in-browser STL generator (`/print` page) produces ASCII STL for 4 parts:
- Pi 5 Tray (with Pi 5 standoff hole positions)
- Camera Arm (adjustable length/width/tilt)
- L298N Motor Driver Tray
- RC Car Bumper Guard

## Raspberry Pi Setup

1. Install Ollama: `curl -fsSL https://ollama.com/install.sh | sh`
2. Pull model: `ollama pull gemma3`
3. Clone project to Pi, run `pnpm install`
4. Start workflows (or `pnpm --filter @workspace/api-server run dev` + `pnpm --filter @workspace/jarvis run dev`)
5. Open browser at `http://<pi-ip>/` from any device on the network
6. Allow microphone and camera permissions in browser

## What's Out of Scope

- Autonomous stock trading or broker integrations
- Heavy media server workloads
- Continuous unattended vision pipelines
