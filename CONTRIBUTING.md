# Contributing to GridBench

## Development setup

```bash
git clone <repo-url>
cd grid-bench
npm install
npm run rebuild
npm run dev
```

## Code style

- TypeScript strict mode, no `any`
- ESLint enforced (run `npm run lint` before committing)
- React functional components with hooks
- Zustand for state management
- CSS custom properties for theming (see `src/index.css`)

## Pull requests

1. Fork the repo and create a feature branch
2. Make your changes with tests
3. Run `npm run lint && npm test` to verify
4. Submit a PR with a clear description of what changed and why

## Bug reports

Open an issue with:
- Steps to reproduce
- Expected vs actual behavior
- OS and Electron version
- Screenshot if it's a UI issue

## Architecture notes

- Electron main process handles all Node.js/DB/network ops
- Renderer is fully sandboxed (no `nodeIntegration`)
- All IPC channels are typed in `src/types/index.ts`
- Provider clients live in `src/services/` and run in the main process
