# Changelog

## v1.0.0 — 2026-03-27

### Added
- Electron 36 + Vite 6 + React 19 + TypeScript 5 scaffold
- Custom frameless window with Neo-Noir Glass Monitor design
- TitleBar, StatusBar, ModelSelector, PromptPanel, OutputPanel, HistoryPanel, ComparisonView, AboutModal, SettingsModal
- better-sqlite3 SQLite storage for session history
- Ollama API client (model discovery + SSE streaming chat)
- BetterClaw API client (model discovery + SSE streaming chat)
- Claude-Proxy API client (model discovery + SSE streaming chat)
- Multi-model simultaneous benchmark dispatch
- Real-time streaming output with per-model latency/token badges
- Session history with search and delete
- Settings modal for provider endpoint configuration
- Keyboard shortcuts (Ctrl+Enter to run, Ctrl+N new session)
- Error class hierarchy (GridBenchError → ProviderError → ModelError → ValidationError)
- TypeScript strict mode, ESLint, Vitest unit tests, Playwright E2E smoke tests

### Security
- contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true
- All IPC channels typed and validated
- All SQL queries parameterized (no injection risk)
- CSP headers in index.html
- No hardcoded secrets — all API keys configurable via Settings UI
