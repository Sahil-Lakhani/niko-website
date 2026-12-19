# Niko Website

Photography portfolio for Niko, a Lisbon-based photographer. React 19 + TypeScript + Vite, with a print-order flow that sends orders by email through Web3Forms.

**Last updated:** 2026-12-12

## Quick start

```bash
npm install
cp .env.example .env.local   # then set VITE_WEB3FORMS_KEY (optional for local work)
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run lint` | ESLint |
| `npm run preview` | Serve the production build locally |

Without `VITE_WEB3FORMS_KEY` the site still works, but ordering is switched off: the order panel says ordering is temporarily unavailable.

## Documentation

See [HANDOVER.md](./HANDOVER.md) for the architecture, routing, print-order flow, and where to edit photos, captions, print options, and the studio email.
