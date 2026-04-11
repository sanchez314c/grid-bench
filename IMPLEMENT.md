# GridBench — Implementation Plan

## Task Breakdown

### Phase 1: Project Scaffold
- [ ] **T1.1** Initialize Electron + Vite + React + TypeScript project in `/MasterControl-Share/gridbench/`
- [ ] **T1.2** Configure Tailwind CSS v4, ESLint, TypeScript, Vite
- [ ] **T1.3** Set up custom `vite.config.ts` for Electron + Vite integration
- [ ] **T1.4** Configure electron-builder for packaging
- [ ] **T1.5** Create baseline package.json with all deps and scripts
- [ ] **T1.6** Verify empty shell builds and runs

### Phase 2: Core Electron Infrastructure
- [ ] **T2.1** Implement `electron/main.ts` — window creation, lifecycle, IPC setup
- [ ] **T2.2** Implement `electron/preload.ts` — typed contextBridge API
- [ ] **T2.3** Implement `electron/ipc-handlers.ts` — all IPC channel handlers
- [ ] **T2.4** Set up frameless window with custom titlebar CSS
- [ ] **T2.5** Verify IPC communication works (main ↔ renderer)

### Phase 3: Storage Layer
- [ ] **T3.1** Initialize better-sqlite3, create tables (sessions, responses, settings)
- [ ] **T3.2** Implement `src/lib/db.ts` — typed DB helpers
- [ ] **T3.3** Implement `src/lib/errors.ts` — error class hierarchy

### Phase 4: API Clients
- [ ] **T4.1** Implement Ollama client (`src/services/ollama.ts`) — list models, chat stream
- [ ] **T4.2** Implement BetterClaw client (`src/services/betterclaw.ts`) — chat completions
- [ ] **T4.3** Implement Claude-Proxy client (`src/services/claudeProxy.ts`) — Anthropic-compatible calls
- [ ] **T4.4** Implement provider auto-discovery (probe all 3 on startup)
- [ ] **T4.5** Write unit tests for all three clients

### Phase 5: State Management
- [ ] **T5.1** Implement `src/stores/benchmarkStore.ts` — active session, selected models, outputs, streaming state
- [ ] **T5.2** Implement `src/stores/settingsStore.ts` — API endpoints, preferences
- [ ] **T5.3** Write unit tests for stores

### Phase 6: UI Components
- [ ] **T6.1** `TitleBar.tsx` — custom frameless titlebar with window controls
- [ ] **T6.2** `ModelSelector.tsx` — left panel, provider-grouped model checkboxes
- [ ] **T6.3** `PromptPanel.tsx` — system/user/assistant input, run button
- [ ] **T6.4** `OutputPanel.tsx` — per-model streaming output, token/latency badges, copy button
- [ ] **T6.5** `ComparisonView.tsx` — tabbed comparison of multiple outputs
- [ ] **T6.6** `HistoryPanel.tsx` — collapsible drawer, session list, search, delete
- [ ] **T6.7** `StatusBar.tsx` — bottom status, model count, session state
- [ ] **T6.8** `AboutModal.tsx` — app info, version
- [ ] **T6.9** `SettingsModal.tsx` — API endpoint configuration

### Phase 7: Benchmark Engine
- [ ] **T7.1** Implement multi-model dispatch — send prompt to all selected models in parallel
- [ ] **T7.2** Implement SSE streaming handler — parse Ollama/BetterClaw/Claude-Proxy streams
- [ ] **T7.3** Implement per-model metrics collection (timing, token counts)
- [ ] **T7.4** Implement abort controller (per-model and all)
- [ ] **T7.5** Auto-save session on completion

### Phase 8: Polish & UX
- [ ] **T8.1** Keyboard shortcuts: Ctrl+Enter (run), Ctrl+N (new session), Escape (abort)
- [ ] **T8.2** Apply Neo-Noir Glass Monitor design throughout all components
- [ ] **T8.3** Verify responsive layout at 1920x1080 and 2560x1440
- [ ] **T8.4** Status bar live updates

### Phase 9: Validation
- [ ] **T9.1** ESLint + TypeScript checks (zero errors)
- [ ] **T9.2** Stub/placeholder scan (grep for TODO/FIXME/HACK)
- [ ] **T9.3** Unit tests (Vitest) — clients + stores
- [ ] **T9.4** E2E smoke test (Playwright) — launch, model list, run prompt
- [ ] **T9.5** Security audit — verify contextIsolation, no XSS, no hardcoded secrets

### Phase 10: Build & Release
- [ ] **T10.1** Build production `.exe` via electron-builder
- [ ] **T10.2** Verify `.exe` runs standalone
- [ ] **T10.3** Update PLAN.md, PRD.md, IMPL.md with completion status
