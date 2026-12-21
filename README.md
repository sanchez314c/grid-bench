> **IN PROGRESS. USE AT YOUR OWN RISK.**
> This project is unfinished and changes without notice.

# GridBench

AI model benchmarking workbench. Run the same prompt against multiple models at once, stream responses in real-time, compare outputs side-by-side, and track history.

![Electron](https://img.shields.io/badge/Electron-36-47848F?logo=electron)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green)

## What it does

- Select models from any connected provider (Ollama, OpenAI-compatible gateways, Anthropic-compatible proxies)
- Send a single prompt to all selected models simultaneously
- Stream real-time responses with per-model latency and token counts
- Save benchmark sessions to local SQLite and review them later
- Compare model outputs in a tabbed view

## Stack

| Layer | Tech |
|-------|------|
| Desktop | Electron 36 (Chromium, Node.js) |
| Frontend | React 19, TypeScript 5, Tailwind CSS 4 |
| State | Zustand |
| Storage | better-sqlite3 (local SQLite) |
| Icons | Lucide React |
| Build | electron-vite, electron-builder |

## Quick start

```bash
# Install dependencies
npm install

# Rebuild native modules for Electron
npm run rebuild

# Run in development
npm run dev

# Build for production
npm run dist
```

The app will open an Electron window. Configure your AI provider endpoints in Settings (gear icon in the title bar).

## Provider setup

GridBench connects to AI providers via HTTP. Configure the base URLs in Settings:

| Provider | Default URL | Protocol |
|----------|------------|----------|
| Ollama | `http://localhost:11434` | Ollama REST API |
| OpenAI-compatible gateway | `http://localhost:18789` | `/v1/chat/completions` (SSE) |
| Anthropic-compatible proxy | `http://127.0.0.1:17870` | `/v1/messages` (SSE) |

All endpoints are user-configurable. The app auto-discovers available models from each reachable provider on startup.

## Project structure

```
electron/           Electron main process (window, IPC, DB)
src/
  components/       React UI components (8 panels/modals)
  stores/           Zustand state (benchmark + settings)
  services/         API clients (ollama, gateway, proxy)
  lib/              Database, error types
  types/            Shared TypeScript interfaces
```

## Scripts

| Command | What |
|---------|------|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Build renderer + main |
| `npm run dist` | Build + package (AppImage/exe) |
| `npm test` | Run unit tests (Vitest) |
| `npm run test:e2e` | Run E2E tests (Playwright) |
| `npm run lint` | ESLint check |
| `npm run lint:fix` | ESLint auto-fix |

## Security

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`
- All DB/network ops go through typed IPC (no Node.js in renderer)
- Content Security Policy enforced
- No secrets stored in source, all endpoints user-configured
- Parameterized SQL queries (no injection)

## License

MIT. See [LICENSE](LICENSE).
