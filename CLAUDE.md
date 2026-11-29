# Stationery POS (MVP)

MERN + TypeScript point-of-sale for a stationery shop. Roles: `admin` (catalogue + users) and `cashier` (POS + own sales).
`client/` (Vite + React) and `server/` (Express) are **separate npm projects**. Run every npm command inside its folder.

## Workflow
- Build phase by phase: `/start-phase` → work → `/finish-phase` → `/clear`.
- State lives in `docs/PROGRESS.md`. The plan is `docs/PLAN.md`: read **only the current phase section**, never the whole file.
- Commit directly to `main` using Conventional Commits. No PRs. Never commit `.env`.
- Any decision that differs from PLAN.md goes in the PROGRESS.md "Decisions log".

## Commands
| | server/ | client/ |
|---|---|---|
| dev | `npm run dev` (port 5000) | `npm run dev` (port 5173, proxies `/api`) |
| test | `npm test` | `npm test` |
| checks | `npm run lint`, `npm run typecheck`, `npm run build` | same |
| other | `npm run seed` (first admin from .env) | |

## Server rules
- Request flow: `routes/` → `controllers/` (thin: read req, call service, send res) → `services/` (all logic) → `models/`.
- Validate every body, query and params object with zod through the `validate` middleware. Schemas go in `validators/`.
- Throw `ApiError(status, message)`. Express 5 forwards async errors, so controllers have no try/catch.
- Money is **integer cents** everywhere (DB, API, stores). Format only in the client, with `formatLKR`.
- Never trust prices from the client. Sale totals and stock decrements happen server-side in a Mongo transaction.
- Auth:
  - Access JWT (15 min) goes in the `Authorization: Bearer` header.
  - Refresh token is in an httpOnly cookie (path `/api/auth`). It is rotated on every refresh and stored hashed.
  - Guard routes with `requireAuth` and `requireRole('admin')`.
- Product images: multer (memory) → Cloudinary. Store `{url, publicId}` and delete the old image on replace.

## Client rules
- Tailwind v4. Tokens are in the `@theme` block of `src/index.css`. Use `primary-*` and the semantic tokens, never raw `blue-*`.
- No shadcn, no component libraries. Reuse primitives from `src/components/ui/`.
- Zustand for state, no TanStack Query. Store actions call functions in `src/api/*`, and pages read from stores.
- Access token lives only in `authStore` memory. `api/client.ts` handles the 401 → refresh → retry cycle.

## Tests
- Vitest in both projects.
  - Server: `MongoMemoryReplSet` + supertest against `createApp()`, with Cloudinary mocked.
  - Client: jsdom + Testing Library.
- Keep output small: `npm test -- --reporter=dot`. Show only failures.

## Token hygiene
- Never read `node_modules/`, `dist/`, `coverage/`, lockfiles, or `.env`.
- Grep/Glob before reading. Read only the line ranges you need.
- Don't paste full logs. Summarize and show only the relevant error lines.

## Docs
- `docs/API.md`: update it when endpoints change.
- `docs/DESIGN-SYSTEM.md`: update it when tokens or primitives change.
- Recipes: the `add-api-resource` and `add-client-page` skills.
