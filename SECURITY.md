# Security Policy

## Supported versions

| Version | Supported |
|---------|-----------|
| 1.x     | Yes       |

## Reporting a vulnerability

If you find a security issue, please email jason@speedheathens.com instead of opening a public issue. Include:

- Description of the vulnerability
- Steps to reproduce
- Impact assessment

You'll get a response within 48 hours.

## Security model

GridBench is a desktop Electron app. The security boundary is:

- **Renderer process**: Fully sandboxed (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`). No access to Node.js APIs, filesystem, or network directly.
- **Main process**: Handles DB, settings, and HTTP requests to AI providers. All operations are exposed through typed IPC channels only.
- **CSP**: Content Security Policy restricts script/style/connect sources.
- **No secrets in source**: All API endpoints are user-configured via the Settings UI. No API keys or tokens are stored in the codebase.
- **SQL injection**: All database queries use parameterized statements via better-sqlite3.
- **Navigation**: External link navigation is blocked; links open in the system browser.
