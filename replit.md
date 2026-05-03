# JARVIS AI Assistant

## Overview

A JARVIS-inspired AI assistant interface built for Raspberry Pi 5. Features a dark, cinematic HUD-style UI with voice input, camera feed, streaming AI responses via Ollama (Gemma 4), remote access, and file-server friendly workflows.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/jarvis)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM (provisioned but unused for JARVIS)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI backend**: Ollama with Gemma 4 (runs locally on Raspberry Pi)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/jarvis run dev` — run JARVIS frontend locally

## Architecture

### Frontend (artifacts/jarvis)
- Single-page immersive JARVIS command center
- Dark navy + electric cyan HUD aesthetic
- Web Speech API for voice input (mic → text)
- Web Speech Synthesis for voice output (text → speech, toggleable)
- `getUserMedia` for live camera feed with tactical overlay
- Camera capture → base64 → Gemma vision analysis
- SSE streaming for real-time AI responses (typewriter effect)
- Connects to API server at `/api/jarvis/chat` for streaming

### API Server (artifacts/api-server)
- `GET /api/jarvis/status` — check Ollama connectivity + list models
- `POST /api/jarvis/chat` — SSE streaming proxy to Ollama
- `GET /api/jarvis/models` — list available Ollama models
- `GET /api/healthz` — health check

### Ollama Configuration
The API server connects to Ollama via these env vars:
- `OLLAMA_URL` — Ollama base URL (default: `http://localhost:11434`)
- `OLLAMA_DEFAULT_MODEL` — default model name (default: `gemma3`)

## Raspberry Pi Setup

1. Install Ollama: `curl -fsSL https://ollama.com/install.sh | sh`
2. Pull your Gemma model: `ollama pull gemma3` (or whichever tag you use)
3. Clone/copy this project to the Pi
4. Run `pnpm install` and start both workflows
5. Open browser at `http://localhost/` (or Pi's IP on your network)
6. Allow microphone and camera permissions in the browser

## What This Pi Can Handle

- **Text chat**: Type commands in the input bar
- **Voice input**: Click the mic button — speak — JARVIS responds
- **Voice output**: Toggle the speaker icon to have JARVIS read responses aloud
- **Camera feed**: Live tactical HUD video feed with scanlines and crosshair overlay
- **Vision analysis**: Click "RUN VISUAL ANALYSIS" to capture a frame and ask JARVIS what it sees
- **Remote control hub**: Use it from Windows, Mac, or Android via the browser
- **File server friendly workflows**: Good for simple file sharing and local utilities
- **Streaming responses**: AI replies stream character-by-character in real time
- **Conversation history**: Past exchanges shown in a dimmer scrollable panel
- **System status**: Shows Ollama connection status and current model name

## What to Avoid on This Pi

- Full media server workloads
- Fully autonomous stock trading
- Heavy broker automation or unattended financial execution
- Overloaded real-time vision pipelines with too much continuous processing

## Remote Access

For safe remote use, prefer a browser-based UI or SSH over the Pi on your home network/VPN. Keep the Pi focused on lightweight coordination, assistant tasks, and simple file-serving roles.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
