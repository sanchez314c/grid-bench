# GridBench — AI Benchmarking Workbench
## Product Requirements Document

**Version:** 1.0.0
**Date:** 2026-03-26
**Author:** Master Control

---

## 1. Overview

GridBench is a desktop AI benchmarking workbench that lets developers and AI engineers run the same prompt across multiple AI models simultaneously, stream real-time responses, compare outputs side-by-side, and track benchmark history over time.

The primary motivation is to test Minimax 2.7 (and any other model) against alternatives using identical prompts, measuring quality, speed, and cost tradeoffs in a single, unified interface.

---

## 2. Users

- **AI developers** evaluating model performance for specific tasks
- **Engineers** optimizing cost/quality tradeoffs across providers
- **Researchers** running reproducible prompt benchmarks

---

## 3. Core Features

### 3.1 Multi-Model Benchmark Engine
- Select one or more models from any connected provider
- Send a single prompt to all selected models at once
- Stream responses in real-time per model
- Measure per-model metrics: latency (ms), input tokens, output tokens, total duration
- Abort individual requests or all requests
- Session auto-saved on completion

### 3.2 Provider Connectivity
- **Ollama** (localhost:11434) — auto-discover available local models
- **BetterClaw** (localhost:18789) — AI gateway with multi-model profiles
- **Claude-Proxy** (localhost:17870) — multi-provider routing (OpenAI, Gemini, GLM, Grok, Minimax, etc.)
- Auto-detect which providers are available on startup
- Visual indicator per provider: connected / disconnected / error

### 3.3 Prompt Playground
- System prompt field (optional, applies to all models)
- User prompt field (main input)
- Assistant role injection (for conversation context)
- Model override per-request (optional temperature, max_tokens)

### 3.4 Output & Comparison
- Per-model output panel with streaming text
- Copy output to clipboard
- Token count badge + latency badge per model
- Tabbed comparison view: open multiple session outputs side-by-side
- Visual diff for comparing model outputs (character-level)

### 3.5 Benchmark History
- SQLite-backed local history
- Save: prompt text, system prompt, model list, outputs, metrics, timestamp
- Search by prompt text
- Delete individual sessions
- Re-run any past session

### 3.6 Settings
- Configure API base URLs for each provider (stored in local config)
- Default model preference
- Theme consistency (dark only, Neo-Noir Glass Monitor)

---

## 4. UI/UX

### 4.1 Window Model
- Single frameless Electron window
- Custom title bar with app icon + name, minimize/maximize/close buttons
- Resizable, minimum size 1200x800
- Remembers window position/size

### 4.2 Layout
```
┌─────────────────────────────────────────────────────────┐
│ [Icon] GridBench         [ⓘ] [⚙] [⸺] [□] [✕]         │ ← Title bar
├──────────────┬──────────────────────────────────────────┤
│              │  [Prompt Panel — system + user input]   │
│  Model       ├──────────────────────────────────────────┤
│  Selector    │  [Output Panel — per-model streaming]    │
│  (left,      │  [Tab A] [Tab B] [Tab C]                 │
│  280px)      ├──────────────────────────────────────────┤
│              │  [History Panel — collapsible drawer]   │
├──────────────┴──────────────────────────────────────────┤
│ ● Ready | 47 models available | Session: new          │ ← Status bar
└─────────────────────────────────────────────────────────┘
```

### 4.3 Design System: Neo-Noir Glass Monitor
- **Background**: `#0a0a0f` (near-black)
- **Glass panels**: `rgba(20,20,30,0.85)` with `backdrop-filter: blur(20px)`
- **Accent**: `#00d4aa` (teal)
- **Text primary**: `#e8e8f0`
- **Text muted**: `#6b7280`
- **Border**: `rgba(255,255,255,0.06)`
- **Shadows**: Multi-layer (`0 4px 6px rgba(0,0,0,0.3), 0 10px 40px rgba(0,0,0,0.5)`)
- **Fonts**: JetBrains Mono (code/output), Inter (UI text)
- **Cards**: Floating, rounded-lg, no dividing lines, gap between
- **Window controls**: Circular, 12px, flat icons, red hover on close

---

## 5. Technical Approach

### 5.1 Stack
- **Electron 36** (Chromium 136, Node 22)
- **Vite 6** (fast builds, HMR)
- **React 19** + **TypeScript 5**
- **Tailwind CSS v4**
- **Zustand** (state management)
- **better-sqlite3** (SQLite storage in user data directory)
- **Lucide React** (icons)

### 5.2 Security Model
- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true` for renderer
- All Node.js/database operations via typed IPC only
- Content Security Policy enforced
- No secrets in source — user configures API keys via UI

### 5.3 Data Model
```sql
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  created_at  INTEGER NOT NULL,
  prompt      TEXT NOT NULL,
  system_prompt TEXT,
  models      TEXT NOT NULL,   -- JSON array
  status      TEXT NOT NULL    -- 'complete' | 'aborted'
);

CREATE TABLE responses (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL,
  model       TEXT NOT NULL,
  provider    TEXT NOT NULL,
  output      TEXT,
  latency_ms  INTEGER,
  input_tokens INTEGER,
  output_tokens INTEGER,
  error       TEXT,
  created_at  INTEGER NOT NULL,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL
);
```

### 5.4 IPC Channels
| Channel | Direction | Purpose |
|---------|-----------|---------|
| `db:save-session` | renderer → main | Save benchmark session |
| `db:get-sessions` | renderer → main | List sessions with search |
| `db:get-session` | renderer → main | Get single session + responses |
| `db:delete-session` | renderer → main | Delete session |
| `settings:get` | renderer → main | Get setting value |
| `settings:set` | renderer → main | Set setting value |
| `provider:discover` | renderer → main | Probe all providers for available models |
| `provider:chat` | renderer → main | Stream chat to a provider (returns SSE) |

---

## 6. Non-Goals (Out of Scope)

- Model fine-tuning or training
- Image/video generation
- API key management (beyond base URL config)
- Cloud sync or multi-device
- Mobile or web version

---

## 7. File Manifest

| File | Lines | Purpose |
|------|-------|---------|
| `electron/main.ts` | 73 | Electron main process, window creation, lifecycle |
| `electron/preload.ts` | 96 | contextBridge typed API surface |
| `electron/ipc-handlers.ts` | 144 | All IPC channel handlers (DB, settings, providers, chat) |
| `src/main.tsx` | 10 | React entry point |
| `src/App.tsx` | 141 | Root layout, keyboard shortcuts, model discovery |
| `src/index.css` | 421 | Full design system (tokens, glass, cards, inputs, etc.) |
| `src/types/index.ts` | 131 | All shared types (Provider, ModelInfo, Session, IPC API) |
| `src/lib/db.ts` | 242 | SQLite via better-sqlite3 (sessions, responses, settings) |
| `src/lib/errors.ts` | 95 | Error hierarchy (Provider/Model/Validation errors) |
| `src/services/ollama.ts` | 113 | Ollama client (discovery + streaming chat) |
| `src/services/betterclaw.ts` | 131 | BetterClaw client (OpenAI-compat streaming) |
| `src/services/claudeProxy.ts` | 148 | Claude-Proxy client (Anthropic-compat streaming) |
| `src/stores/benchmarkStore.ts` | 214 | Zustand store: sessions, models, outputs, history |
| `src/stores/settingsStore.ts` | 66 | Zustand store: provider URLs, defaults |
| `src/components/TitleBar.tsx` | 88 | Custom frameless titlebar + window controls |
| `src/components/ModelSelector.tsx` | 211 | Left sidebar, provider-grouped model checkboxes |
| `src/components/PromptPanel.tsx` | 223 | System/user prompt input, run/abort/reset actions |
| `src/components/OutputPanel.tsx` | 218 | Per-model streaming output cards w/ metrics |
| `src/components/HistoryPanel.tsx` | 204 | Collapsible drawer, session list, search, delete |
| `src/components/ComparisonView.tsx` | 174 | Modal: tabbed view of past session responses |
| `src/components/SettingsModal.tsx` | 180 | Provider endpoint + default config editor |
| `src/components/AboutModal.tsx` | 116 | App info, version, feature grid |
| `src/components/StatusBar.tsx` | 41 | Bottom bar: status, model count, session ID |
| **Total source** | **~3,489** | Excluding tests, config, lockfile |

### Tests

| File | Lines | Coverage |
|------|-------|----------|
| `src/services/ollama.test.ts` | 53 | Ollama discovery + streaming |
| `src/stores/benchmarkStore.test.ts` | 171 | Store actions, session lifecycle |
| `src/stores/settingsStore.test.ts` | 42 | Settings load/save |
| `e2e/app.spec.ts` | 88 | Playwright E2E smoke test |

---

## 8. Architecture Diagram

```
Renderer (React 19)                    Main Process (Node.js)
+---------------------------+          +---------------------------+
| App.tsx                   |          | main.ts                   |
|  +-- TitleBar             |   IPC    |  +-- createWindow()       |
|  +-- ModelSelector        | <------> |  +-- registerIpcHandlers()|
|  +-- PromptPanel          |          |      +-- db:save-session  |
|  +-- OutputPanel          |          |      +-- db:get-sessions  |
|  +-- HistoryPanel         |          |      +-- provider:discover|
|  +-- ComparisonView       |          |      +-- provider:chat    |
|  +-- SettingsModal        |          |      +-- settings:get/set |
|  +-- AboutModal           |          |                           |
|  +-- StatusBar            |          | ipc-handlers.ts           |
|                           |          |  +-- ollama.ts  (fetch)   |
| benchmarkStore (Zustand)  |          |  +-- betterclaw.ts (SSE)  |
| settingsStore  (Zustand)  |          |  +-- claudeProxy.ts (SSE) |
+---------------------------+          |  +-- db.ts (better-sqlite3)|
                                       +---------------------------+

Data Flow:
  User prompt -> benchmarkStore.startSession()
    -> preload.chatStream(params, onChunk)
      -> ipcMain 'provider:chat'
        -> ollamaStream / betterclawStream / claudeProxyStream
          -> SSE chunks sent back via ipcRenderer events
            -> benchmarkStore.updateOutput()
              -> React re-render (streaming output cards)

  On completion:
    -> benchmarkStore.finalizeOutput()
    -> preload.saveSession() -> db.saveSession() -> SQLite
```

---

## 9. Success Metrics

- [ ] Connects to Ollama, BetterClaw, Claude-Proxy on first launch
- [ ] Runs prompt against 3+ models simultaneously with < 500ms overhead
- [ ] All 6 UI panels render correctly at 1920x1080 and 2560x1440
- [ ] Session saves and re-loads correctly from SQLite
- [ ] Builds to `.exe` and `.AppImage` that run standalone
- [ ] Zero TypeScript errors, zero ESLint errors
- [ ] All tests pass (unit + E2E)
- [ ] No hardcoded secrets, no XSS vectors
