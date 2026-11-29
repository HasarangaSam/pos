# Progress

**Current phase:** 1 (Server scaffold). Status: `todo`
**Git remote:** not set yet. The user will provide the GitHub URL, then run `git remote add origin <url>`.

## Phases
| # | Phase | Status |
|---|---|---|
| 0 | Repo setup | done |
| 1 | Server scaffold | todo |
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

## Handoff note
- **Last finished:** Phase 0. Repo initialised with CLAUDE.md, README, docs (PLAN, PROGRESS, API, DESIGN-SYSTEM), skills and settings.
- **Known issues / TODO:**
  - The user must create `server/.env` (from `.env.example`, created in Phase 1) with their Atlas URI, JWT secrets and Cloudinary keys before running `npm run dev`. Tests don't need it.
  - Git remote is not added yet.
- **Next step:** in a fresh context run `/start-phase` to begin Phase 1 (Server scaffold).
