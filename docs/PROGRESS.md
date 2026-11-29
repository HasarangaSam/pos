# Progress

**Current phase:** 4 (Sales). Status: `todo`
**Git remote:** `origin` → https://github.com/HasarangaSam/pos.git (push to `main`)

## Phases
| # | Phase | Status |
|---|---|---|
| 0 | Repo setup | done |
| 1 | Server scaffold | done |
| 2 | Auth & users | done |
| 3 | Categories & products | done |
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

- 2026-11-29: bcryptjs ships its own types, so no @types/bcryptjs. `JWT_REFRESH_SECRET` stays in env but is unused (refresh tokens are opaque).
- 2026-11-29: Beyond PLAN: deactivating a user also revokes their refresh tokens; `/me` returns 401 for a deactivated user; login compares against a dummy hash for unknown emails (timing). Refresh uses `findOneAndDelete` so a token can only be used once.
- 2026-11-29: Shared `validators/common.ts` (`objectId`, `idParamSchema`). tests/setup.ts runs `Model.init()` for all models so unique indexes exist before tests.- 2026-11-29: Phase 3 beyond PLAN: product responses populate `category` as `{id, name}` (per API.md contract). Product create/PATCH accept JSON as well as multipart. Cashier `GET /products/:id` on an inactive product gets 404. Unknown category on product write gets 400. A failed save deletes the fresh Cloudinary upload. errorHandler maps Mongoose `ValidationError` to 400.

## Handoff note
- **Last finished:** Phase 3 (Categories & products). `config/cloudinary.ts`, `middleware/upload.ts`, Category/Product models, services, controllers and routes (`/api/categories`, `/api/products`), 43 passing tests.
- **Known issues / TODO:**
  - Fill `CLOUDINARY_*` in `server/.env` before uploading images in dev. Tests mock Cloudinary.
  - Run `npm run seed` in `server/` after filling `SEED_ADMIN_*` in `server/.env`.
  - Windows: run Vitest from a `C:\...` cwd (PowerShell); a lowercase `c:\` cwd breaks it. CI unaffected.
  - The 2 MB image limit has no test yet.
- **Reuse in Phase 4:**
  - `Product` model (`price` in cents, `stock`, `isActive`). Sales must reject inactive products and decrement stock in a transaction.
  - `tests/helpers.ts` (`loginAs`). Tests mock Cloudinary with `vi.mock('../src/config/cloudinary.js', ...)`.
- **Next step:** in a fresh context run `/start-phase` to begin Phase 4 (Sales).
