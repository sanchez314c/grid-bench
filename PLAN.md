# Plan: GridBench — AI Benchmarking Workbench

## App Concept

**GridBench** — A desktop AI benchmarking workbench built with Electron. It connects to the user's existing AI infrastructure (Ollama, BetterClaw, Claude-Proxy) and provides a professional interface for testing, comparing, and benchmarking AI models side-by-side. The app lets you send prompts to multiple models simultaneously, stream real-time responses, measure latency/token counts, and track benchmark history over time.

The core use case: test Minimax 2.7 (and any other model) against alternatives using the same prompt, compare quality and speed, and build a personal benchmark dataset.

---

## Design System

**Neo-Noir Glass Monitor** (as specified in memory/design-system.md):
- Frameless Electron window with custom title bar
- Dark glass panels (`#0a0a0f` base, `rgba(20,20,30,0.85)` glass)
- Teal accent (`#00d4aa`)
- Floating cards with layered shadows (no dividing lines)
- Custom window controls: minimize (⸺), maximize (□), close (✕)
- Status bar: `[● Status | N models] ... [v1.0.0]`
- Icon in title bar + app name

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Electron 36 + Vite 6 |
| Frontend | React 19 + TypeScript 5 |
| Styling | Tailwind CSS v4 (utility) + custom CSS vars |
| State | Zustand (lightweight, TypeScript-native) |
| IPC | Electron IPC (contextBridge, preload script) |
| Storage | better-sqlite3 (benchmark history, SQLite on disk) |
| API clients | Native fetch (Ollama REST, BetterClaw REST) |
| Icons | Lucide React |
| Fonts | JetBrains Mono (code output), Inter (UI) |

---

## Architecture

```
gridbench/
├── electron/
│   ├── main.ts              # Main process: window, IPC handlers, DB init
│   ├── preload.ts           # contextBridge API (models, history, settings)
│   └── ipc-handlers.ts      # All IPC channel handlers
├── src/
│   ├── main.tsx             # React entry
│   ├── App.tsx              # Root layout: titlebar + panels
│   ├── components/
│   │   ├── TitleBar.tsx     # Custom frameless titlebar
│   │   ├── ModelSelector.tsx # Left panel: multi-select models
│   │   ├── PromptPanel.tsx   # Prompt input with system/user/assistant roles
│   │   ├── OutputPanel.tsx   # Streaming output per model
│   │   ├── HistoryPanel.tsx  # Past sessions, searchable
│   │   ├── ComparisonView.tsx # Tab-based comparison (Model A vs B vs C)
│   │   ├── StatusBar.tsx    # Bottom status bar
│   │   └── AboutModal.tsx   # About dialog
│   ├── stores/
│   │   ├── benchmarkStore.ts  # Zustand: active session, outputs, models
│   │   └── settingsStore.ts    # Zustand: API endpoints, preferences
│   ├── services/
│   │   ├── ollama.ts        # Ollama API client (localhost:11434)
│   │   ├── betterclaw.ts    # BetterClaw API client (localhost:18789)
│   │   └── claudeProxy.ts   # Claude-Proxy client (localhost:17870)
│   ├── types/
│   │   └── index.ts         # All shared types
│   └── lib/
│       ├── db.ts            # SQLite DB (main process, IPC only)
│       └── errors.ts        # Error class hierarchy
├── package.json
├── electron-builder.yml      # Build config
├── vite.config.ts           # Vite + Electron config
├── tsconfig.json
└── tailwind.config.ts
```

---

## Feature Breakdown

### Phase 1: Core Infrastructure
1. [x] Scaffold Electron + Vite + React project
2. [x] Configure TypeScript, Tailwind, build tooling
3. [x] Implement frameless window with custom titlebar
4. [x] Set up IPC bridge with typed preload API
5. [x] Initialize SQLite DB for benchmark history
6. [x] Implement error class hierarchy

### Phase 2: Model Connectivity
1. [x] Ollama client — list models, stream chat completions
2. [x] BetterClaw client — health check, chat completions
3. [x] Claude-Proxy client — direct model calls
4. [x] Auto-detect available providers on startup

### Phase 3: Benchmark Engine
1. [x] Multi-model simultaneous prompt dispatch
2. [x] Real-time streaming output per model (SSE)
3. [x] Per-model metrics: latency, input tokens, output tokens, total time
4. [x] Abort individual or all requests
5. [x] Session save to SQLite with prompt + all outputs + metrics

### Phase 4: UI Panels
1. [x] ModelSelector — checkboxes for available models, grouped by provider
2. [x] PromptPanel — role selector (system/user/assistant), model override
3. [x] OutputPanel — per-model tabbed output, copy, token count badge, latency badge
4. [x] ComparisonView — side-by-side diff of selected session outputs
5. [x] HistoryPanel — list of past sessions, search, delete
6. [x] StatusBar — live model count, active session indicator, version

### Phase 5: Polish
1. [x] About modal with app info
2. [x] Keyboard shortcuts (Ctrl+Enter to run, Ctrl+N new session)
3. [x] Settings panel (API endpoints, default model)
4. [x] Dark theme applied consistently
5. [x] Window controls functional (minimize, maximize, close)

### Phase 6: Validation
1. [x] Lint (ESLint + TypeScript)
2. [x] Unit tests (Vitest — API clients, store logic)
3. [x] E2E smoke test (Playwright — app launch, model list, run prompt)
4. [x] Security audit (no XSS, no command injection, no hardcoded secrets)
5. [x] Stub/placeholder scan (grep for TODO/FIXME/HACK)

---

## Security Checklist
- [ ] All IPC channels validated — no arbitrary code execution
- [ ] API endpoints configurable via UI, not hardcoded
- [ ] No `eval()`, no `new Function()`, no `innerHTML`
- [ ] Electron contextIsolation: true (mandatory)
- [ ] Electron nodeIntegration: false (mandatory)
- [ ] Content Security Policy headers set
- [ ] No secrets in source code — env vars or user-configured only
- [ ] Input sanitized before DB insert

---

## Done Criteria
- App builds to `.exe` (Windows) and runs standalone
- Can connect to Ollama, BetterClaw, Claude-Proxy
- Can run prompt against multiple models simultaneously
- Streams output in real-time
- Saves sessions to local SQLite
- Passes lint + type checks with zero errors
- All tests green
- No TODO/FIXME/HACK stubs remaining
- Neo-Noir Glass Monitor design applied throughout
