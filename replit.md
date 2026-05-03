# JARVIS AI Assistant

## Overview

A JARVIS-inspired AI assistant interface built for Raspberry Pi 5 (8GB). Features a dark navy + electric cyan HUD-style UI with voice input/output, live camera feed with vision analysis, streaming AI via Ollama/Gemma, sidebar navigation to five sections, file server, RC/drone control panel, market intelligence, and system stats. Accessible remotely from any browser.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/jarvis, port 5173)
- **API framework**: Express 5 (artifacts/api-server, port 8080)
- **Database**: PostgreSQL + Drizzle ORM (provisioned; unused in JARVIS)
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

All pages share a collapsible left sidebar (`jarvis-layout.tsx`) with icon navigation.

## API Routes (artifacts/api-server/src/routes/)

### jarvis.ts
- `GET /api/jarvis/status` — Ollama status + model list
- `POST /api/jarvis/chat` — SSE streaming chat proxy to Ollama
- `GET /api/jarvis/models` — available Ollama models

### system.ts
- `GET /api/system/stats` — CPU, memory, disk, temp, uptime, loadavg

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

## Raspberry Pi Setup

1. Install Ollama: `curl -fsSL https://ollama.com/install.sh | sh`
2. Pull model: `ollama pull gemma3`
3. Clone project to Pi, run `pnpm install`
4. Start workflows (or `pnpm --filter @workspace/api-server run dev` + `pnpm --filter @workspace/jarvis run dev`)
5. Open browser at `http://<pi-ip>/` from any device on the network
6. Allow microphone and camera permissions in browser

## RC Vehicle Script (Pi side)

To drive an RC car or drone from the control panel, write a Python/Node script on the Pi that:
1. Polls `GET http://localhost/api/rc/queue` every 50-100ms
2. For each command in the array, sends the appropriate GPIO/PWM signals
3. Posts `POST http://localhost/api/rc/ack` to clear the queue

## What's Out of Scope

- Autonomous stock trading or broker integrations
- Heavy media server workloads
- Continuous unattended vision pipelines
