# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server (Vite HMR)
npm run build     # Type-check then bundle for production (tsc -b && vite build)
npm run lint      # Run ESLint across all .ts/.tsx files
npm run preview   # Serve the production build locally
```

There is no test runner configured in this project yet.

## Architecture

This is a React 19 + TypeScript SPA scaffolded with Vite 8.

- **Entry point:** `index.html` → `src/main.tsx` mounts `<App />` inside `StrictMode`.
- **TypeScript config** uses a composite project setup: `tsconfig.json` references `tsconfig.app.json` (covers `src/`) and `tsconfig.node.json` (covers Vite config). `noEmit` is enabled; Vite handles the actual bundling.
- **Strict linting rules** are active: `noUnusedLocals`, `noUnusedParameters`, and `erasableSyntaxOnly` — the last one means TypeScript-only syntax that can't be erased (e.g. `const enum`, `namespace`) is disallowed.
- **ESLint** enforces `react-hooks` and `react-refresh` rules in addition to the recommended TypeScript rules. Only `.ts`/`.tsx` files are linted; `dist/` is ignored.
- **Vite plugin:** `@vitejs/plugin-react` (Babel-based fast refresh).
