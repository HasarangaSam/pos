# Stationery POS

A minimal point-of-sale system for a stationery shop, built with the MERN stack and TypeScript.

- **Admin:** manages categories, products (with Cloudinary image upload and stock) and cashier accounts, and sees all sales.
- **Cashier:** runs the POS screen (cash payments only), prints receipts and sees their own sales.

## Tech stack
| Layer | Tech |
|---|---|
| Client | React + Vite + TypeScript, Tailwind CSS v4 (custom blue design system, no shadcn), Zustand, React Router |
| Server | Node + Express 5 + TypeScript, Mongoose (MongoDB Atlas), zod, JWT (access + rotating refresh cookie), multer + Cloudinary |
| Tests | Vitest (server: supertest + mongodb-memory-server; client: Testing Library) |
| CI | GitHub Actions (lint, typecheck, test, build for both projects) |

## Prerequisites
- Node.js 22+ (developed on 24)
- A MongoDB Atlas cluster connection string
- A Cloudinary account (cloud name, API key, API secret)

## Setup
```bash
# server
cd server
cp .env.example .env      # then fill in your values
npm install
npm run seed              # creates the first admin from SEED_ADMIN_* in .env
npm run dev               # http://localhost:5000

# client (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

## Scripts (both projects)
`npm run dev` · `npm test` · `npm run lint` · `npm run typecheck` · `npm run build`

## Project docs
- [docs/PLAN.md](docs/PLAN.md): phased build plan
- [docs/PROGRESS.md](docs/PROGRESS.md): current phase and handoff notes
- [docs/API.md](docs/API.md): REST endpoints
- [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md): colours, tokens and UI primitives

## Building with Claude Code
This repo is built phase by phase with Claude Code. Each phase starts from a fresh context:
1. `/start-phase`: Claude reads `docs/PROGRESS.md` and the current phase from `docs/PLAN.md`, then builds it.
2. Review and steer.
3. `/finish-phase`: runs all checks, updates PROGRESS.md, commits to `main` and pushes.
4. `/clear`, then repeat.
