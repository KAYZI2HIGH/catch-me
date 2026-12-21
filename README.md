# Catch Me

Endless reverse-runner HTML5 game built with **Phaser 4.3.0**, **TypeScript** (strict), and **Vite**.

## Docs

- [docs/GDD.md](docs/GDD.md) — Game Design Document (v2.0)
- [AGENTS.md](AGENTS.md) — Engineering rules, architecture, and phase workflow
- [docs/DECISIONS.md](docs/DECISIONS.md) — Approved decisions log
- [docs/PROGRESS.md](docs/PROGRESS.md) — Current phase and session handoff notes
- [LICENSES.md](LICENSES.md) — Asset provenance and commercial-use tracking

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server (`PLATFORM=mock`) |
| `npm run build` | Production build (`PLATFORM=mock`) |
| `npm run build:web` | Portal-free review build in `dist-web/`: no ads, progress saved in the browser |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint check across `src/` and `tests/` |
| `npm test` | Vitest unit tests |
| `npm run e2e` | Playwright mobile-viewport smoke test (`390x844`) |
| `npm run sim -- --bot NullBot --runs 1 --seed 1` | Headless balance simulation CLI |
| `npm run size` | Check `dist/` bundle against 6 MiB goal / 15 MiB hard cap |
| `npm run licenses` | Verify all assets have `LICENSES.md` entries |
| `npm run assets` | Rebuild atlases from `assets/svg/` |
| `npm run check` | Full verification (`typecheck`, `lint`, `test`, `licenses`, `build`, `size`) |
