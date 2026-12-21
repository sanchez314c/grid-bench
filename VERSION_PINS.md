# Version Pins

Packages pinned below their latest available version with reasoning.

| Package | Pinned | Latest | Reason |
|---------|--------|--------|--------|
| `vite` | ^7.0.0 | 8.0.10 | electron-vite@5 supports vite ^5/^6/^7 only, not ^8 |
| `@vitejs/plugin-react` | ^5.0.0 | 6.0.1 | v6 requires vite ^8, incompatible with electron-vite constraint |
| `vitest` | ^3.2.0 | 4.1.5 | vitest 4 requires vite ^8, same constraint |

All other dependencies are at latest. Updated 2026-05-04.
