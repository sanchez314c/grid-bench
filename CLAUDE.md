# GridBench - Project Instructions

## Stack
Electron 36 + React 19 + TypeScript 5 + Tailwind CSS 4 + Zustand + better-sqlite3 + electron-vite

## Architecture
- `electron/` - Main process (window, IPC handlers, DB access, provider HTTP calls)
- `src/` - Renderer process (React UI, sandboxed, no Node.js access)
- All main-renderer communication through typed IPC in `src/types/index.ts`
- Provider clients (`src/services/`) run in main process, stream chunks back via IPC events

## Build & Run
```bash
npm run dev          # Dev with HMR
npm run build        # Build only
npm run dist         # Build + package
npm run rebuild      # Rebuild native modules (better-sqlite3) for Electron
npm test             # Vitest unit tests
npm run test:e2e     # Playwright E2E
npm run lint:fix     # ESLint auto-fix
```

## Key patterns
- Zustand stores in `src/stores/` (benchmarkStore for sessions, settingsStore for config)
- Provider streaming uses AsyncGenerator pattern (yield StreamChunk)
- SQLite DB initialized lazily in main process (`src/lib/db.ts`)
- Custom error hierarchy in `src/lib/errors.ts`
- Frameless window with custom CSS titlebar (app-region: drag)

## Security constraints
- Never add `nodeIntegration: true` or disable `contextIsolation`
- Never use `eval()`, `new Function()`, or `innerHTML` in renderer
- Keep CSP in `index.html` restrictive
- All SQL must use parameterized queries
