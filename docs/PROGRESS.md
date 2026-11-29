# Progress

**Current phase:** 2 (Auth & users). Status: `todo`
**Git remote:** `origin` → https://github.com/HasarangaSam/pos.git (push to `main`)

## Phases
| # | Phase | Status |
|---|---|---|
| 0 | Repo setup | done |
| 1 | Server scaffold | done |
| 2 | Auth & users | todo |
| 3 | Categories & products | todo |
| 4 | Sales | todo |
| 5 | Client scaffold & auth | todo |
| 6 | Admin pages | todo |
| 7 | POS, receipt & sales history | todo |
| 8 | Polish & docs | todo |

Find each phase's commit with `git log --oneline --grep "phase N"`.

## Current phase checklist
_(Filled by `/start-phase` from the phase section in PLAN.md and ticked as work completes.)_

## Decisions log
- 2026-11-29: `client/` and `server/` are separate npm projects (no workspaces).
- 2026-11-29: Money is stored and sent as integer cents (LKR). Formatting happens in the client only.
- 2026-11-29: Node 24 locally, so CI also uses Node 24.
- 2026-11-29: Refresh token is opaque random hex, stored sha256-hashed in a `RefreshToken` collection. It is rotated on each refresh, and the cookie is `rt` with path `/api/auth`.
- 2026-11-29: Phase commit hashes are not stored here, to avoid a second commit per phase. Use `git log --grep`.
- 2026-11-29: Installed versions: express 5, mongoose 9, zod 4 (`z.flattenError`/`z.prettifyError`), TypeScript 6, ESLint 10, Vitest 5.
- 2026-11-29: npm 12 blocks install scripts. esbuild and mongodb-memory-server postinstalls are left blocked: tsx works without it, and mongod downloads on first test run (cached in ~/.cache/mongodb-binaries).
- 2026-11-29: In `NODE_ENV=test`, env.ts does not load `.env` at all, so a dev's `.env` can't leak into tests.
- 2026-11-29: errorHandler also maps malformed JSON bodies (`entity.parse.failed`) to 400. Vitest runs test files sequentially (`fileParallelism: false`).

## Handoff note
- **Last finished:** Phase 1 (Server scaffold). Express 5 + TS skeleton, env/db config, error handler, validate, notFound, `GET /api/health`, in-memory replica set test setup, CI server job.
- **Known issues / TODO:**
  - `server/.env` must exist (from `.env.example`) for `npm run dev`. Tests don't need it.
  - Windows: Vitest fails with "failed to find the runner" if the shell cwd has a lowercase drive letter (`c:\...`, e.g. Git Bash `/c/...`). Run tests from a `C:\...` cwd (PowerShell). CI (Linux) is unaffected.
- **Next step:** in a fresh context run `/start-phase` to begin Phase 2 (Auth & users).
