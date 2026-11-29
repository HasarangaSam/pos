# Build Plan: Stationery POS (MVP)

> **How to use:** read only the section for the current phase (see `docs/PROGRESS.md`):
> `sed -n '/^## Phase N:/,/^## Phase /p' docs/PLAN.md`
> Each phase section is self-contained. Cross-cutting rules are in `CLAUDE.md`, and the endpoint contract is in `docs/API.md`.

## Scope (fixed)
- **In scope:**
  - Login (admin/cashier) and user management by the admin.
  - Categories, plus products with Cloudinary image and stock.
  - POS checkout (cash only), printable receipt, sales history.
- **Out of scope:** barcode, discounts, tax, customers, card payments, stock adjustments, reports, deployment, Docker.
- **Currency:** LKR, stored as integer cents.

---

## Phase 0: Repo setup
- [x] git init on `main`, `.gitignore`
- [x] `CLAUDE.md`, `README.md`
- [x] `docs/PLAN.md`, `docs/PROGRESS.md`, `docs/API.md`, `docs/DESIGN-SYSTEM.md`
- [x] Skills: `start-phase`, `finish-phase`, `add-api-resource`, `add-client-page`
- [x] `.claude/settings.json` allowlist

**Done when:** committed. `/start-phase` in a fresh context picks up Phase 1.

---

## Phase 1: Server scaffold
**Goal:** a running, tested, linted Express 5 + TS server skeleton, with CI.

**Install**
- Dependencies: express@5, mongoose, zod, cookie-parser, cors, helmet, dotenv.
- Dev dependencies: typescript, tsx, @types/{node,express,cookie-parser,cors}, vitest, supertest, @types/supertest, mongodb-memory-server, eslint, @eslint/js, typescript-eslint, globals.

**Files**
- `server/package.json`, set to `"type": "module"`. Scripts:
  - `dev`: `tsx watch src/server.ts`
  - `build`: `tsc -p tsconfig.build.json`
  - `start`: `node dist/server.js`
  - `test`: `vitest run`
  - `lint`: `eslint .`
  - `typecheck`: `tsc --noEmit`
  - `seed` is added in Phase 2.
- `tsconfig.json`: strict, module/moduleResolution `NodeNext`, target ES2022, includes src and tests. `tsconfig.build.json` covers src only and outputs to dist.
- `eslint.config.js`: flat config using typescript-eslint recommended. Ignore `dist`.
- `src/config/env.ts`: a zod schema for PORT, MONGODB_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ACCESS_TOKEN_TTL (default `15m`), REFRESH_TOKEN_DAYS (default 7), CLIENT_URL, CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET, SEED_ADMIN_NAME/EMAIL/PASSWORD (optional), NODE_ENV.
  - Parse `process.env`. Fail fast with a readable message.
  - In `NODE_ENV=test`, supply safe defaults so tests need no `.env`.
- `src/config/db.ts`: `connectDB(uri)` and `disconnectDB()`.
- `src/utils/ApiError.ts`: `class ApiError extends Error { status; details? }`.
- `src/middleware/errorHandler.ts`: handles each error type as follows.

  | Error | Response |
  |---|---|
  | `ApiError` | its own status |
  | ZodError | 400 with `details` (field errors) |
  | Mongo 11000 duplicate key | 409 |
  | Mongoose CastError | 400 |
  | Anything else | 500 (stack shown only outside production) |

  Every response body has the shape `{ message, details? }`.
- `src/middleware/validate.ts`: `validate({ body?, query?, params? })` using zod.
  - Express 5's `req.query` is a getter, so put the parsed query on `res.locals.query` and the parsed body back on `req.body`.
- `src/middleware/notFound.ts`
- `src/app.ts`: `createApp()` with helmet, cors (origin CLIENT_URL, credentials), `express.json()`, cookieParser, `/api` router, notFound and errorHandler.
- `src/routes/index.ts`: `GET /api/health` returns `{status:'ok'}`.
- `src/server.ts`: connect the DB, then listen.
- `.env.example`: every variable, with placeholder values.
- `vitest.config.ts`: node environment, `setupFiles: ['tests/setup.ts']`, `env: { NODE_ENV: 'test' }`, a generous `hookTimeout` (the first run downloads the mongod binary).
- `tests/setup.ts`:
  - `beforeAll`: start a `MongoMemoryReplSet` (1 member) and connect mongoose.
  - `afterEach`: clear all collections.
  - `afterAll`: disconnect and stop.
- `tests/health.test.ts`: supertest checks health and that an unknown route returns 404 JSON.
- `.github/workflows/ci.yml`: a `server` job.
  - Runs on push and on workflow_dispatch, on ubuntu-latest with Node 24.
  - `defaults.run.working-directory: server`.
  - Steps: `npm ci`, lint, typecheck, test, build.
  - Cache npm using `server/package-lock.json`.

**Done when**
- `npm run dev` serves `/api/health`. This needs a real `.env`, which the user creates.
- `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` all pass.

---

## Phase 2: Auth & users
**Goal:** JWT login with a rotating refresh cookie, role guards, admin user management, and a seed script.

**Install**
- Dependencies: jsonwebtoken, bcryptjs.
- Dev dependencies: @types/jsonwebtoken. Add @types/bcryptjs if the package has no bundled types.

**Models**
- `User`: name, email (unique, lowercase, trimmed), passwordHash (`select: false`), role (`'admin'|'cashier'`, default cashier), isActive (default true), timestamps.
  - `toJSON` strips passwordHash and `__v` and maps `_id` → `id`.
- `RefreshToken`: user (ref), tokenHash (sha256 hex, unique), expiresAt (TTL index `expireAfterSeconds: 0`), createdAt.

**Utils** (`utils/tokens.ts`)
- `signAccessToken({sub, role})` and `verifyAccessToken`.
- `generateRefreshToken()` returns `crypto.randomBytes(48).toString('hex')`.
- `hashToken(t)` returns sha256.
- Refresh cookie options: `{ httpOnly, sameSite:'strict', secure: NODE_ENV==='production', path:'/api/auth', maxAge: days }`, cookie name `rt`.

**Services**
- `auth.service`:
  - `login(email, password)` checks the password and active state. On failure it returns a generic 401 "Invalid email or password". On success it creates a refresh token record and returns `{user, accessToken, refreshToken}`.
  - `refresh(rawToken)` finds a record by hash that is not expired and whose user is active. It deletes that record, creates a new one and returns new tokens. If no record is found it returns 401.
  - `logout(rawToken)` deletes the record.
- `user.service`:
  - `list`, `create` (bcrypt cost 10), `update` (name/email/role/isActive).
  - `resetPassword`, which also revokes that user's refresh tokens.
  - Guard: an admin cannot deactivate themselves or change their own role.

**Middleware** (`middleware/auth.ts`)
- `requireAuth` checks the Bearer token and sets `req.user = {id, role}`, using module augmentation in `src/types/express.d.ts`. On failure it returns 401.
- `requireRole(...roles)` returns 403.

**Routes** (see `docs/API.md`)
- `/api/auth`: `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`.
- `/api/users`: admin only. `GET /`, `POST /`, `PATCH /:id`, `PATCH /:id/password`.

**Seed:** `src/scripts/seed.ts` creates the admin from SEED_ADMIN_* if no user with that email exists. Add the `seed` script: `tsx src/scripts/seed.ts`.

**Tests**
- Login succeeds; wrong password and inactive user both get 401.
- `/me` without a token gets 401.
- Refresh returns a new access token plus a new cookie, and the old cookie then gets 401 (rotation).
- After logout, refresh gets 401.
- A cashier calling `/api/users` gets 403.
- An admin can create a cashier. A duplicate email gets 409.

**Done when:** all tests and checks pass, and `docs/API.md` auth/users sections are accurate.

---

## Phase 3: Categories & products
**Goal:** catalogue CRUD with Cloudinary image upload.

**Install**
- Dependencies: multer, cloudinary.
- Dev dependencies: @types/multer.

**Config:** `config/cloudinary.ts` calls `cloudinary.v2.config` from env and exports:
- `uploadImage(buffer)`: wraps `upload_stream` in a Promise, folder `pos/products`, returns `{url: secure_url, publicId}`.
- `deleteImage(publicId)`.

**Middleware:** `middleware/upload.ts` sets up multer with `memoryStorage`, a 2 MB limit, and a fileFilter that accepts only `image/(jpeg|png|webp)`. Export `uploadSingleImage = upload.single('image')`. Turn multer errors into ApiError 400.

**Models**
- `Category`: name (unique, trimmed), description?, timestamps.
- `Product`: name, sku (unique, uppercase, trimmed), category (ref, required), price (int cents ≥ 0), stock (int ≥ 0, default 0), image `{url, publicId}`?, isActive (default true), timestamps. Add a text-style search on name/sku using a regex on `q`.

**Services**
- `category.service`:
  - `list`, `create`, `update`.
  - `remove`, which is blocked with 409 if any product references the category.
- `product.service`:
  - `list({q, category, includeInactive})`. Cashiers always get active only.
  - `getById`.
  - `create(data, file?)`: upload the image if one is given.
  - `update(id, data, file?)`: when a new image is uploaded, upload it, then delete the old publicId.
  - `remove(id)`: soft delete (`isActive=false`).

**Validation:** product fields arrive as multipart strings, so use `z.coerce.number().int()` for price and stock, given in cents by the client.

**Routes**
- `/api/categories`: GET for any authenticated user. POST, PATCH /:id and DELETE /:id for admins.
- `/api/products`: GET and GET /:id for any authenticated user. POST and PATCH /:id (with `uploadSingleImage`) and DELETE /:id for admins.

**Tests:** `vi.mock('../src/config/cloudinary')`.
- Category CRUD. Deleting a category in use gets 409.
- Product create with an image attachment (supertest `.attach`): the stored image matches the mock.
- Updating the image calls deleteImage on the old publicId.
- Search by `q`. Soft delete hides the product from cashiers.
- A non-image file gets 400.

**Done when:** all tests and checks pass, and `docs/API.md` is updated.

---

## Phase 4: Sales
**Goal:** transactional cash checkout, receipt numbering and history.

**Models**
- `Counter`: `{_id: string, seq: number}`.
- `Sale`:
  - receiptNo (unique, formatted `R-000001`).
  - cashier (ref User).
  - items `[{product (ref), name, sku, unitPrice, qty, lineTotal}]`.
  - total, cashTendered, change (all int cents).
  - timestamps.

**Service:** `sale.service.createSale(cashierId, {items, cashTendered})`
1. Validate the input: at least 1 item, qty is an integer ≥ 1, and no duplicate productIds. Merge duplicates or reject them.
2. Use `mongoose.startSession()` and `session.withTransaction(...)`. Inside the transaction:
   1. Load the active products. A missing or inactive product returns 400.
   2. For each item, run `Product.updateOne({_id, stock:{$gte:qty}}, {$inc:{stock:-qty}}, {session})`. If `modifiedCount === 0`, return 409 "Insufficient stock for <name>".
   3. Compute the totals from the DB prices. If `cashTendered < total`, return 400.
   4. Get the next receipt number with `Counter.findOneAndUpdate({_id:'receipt'}, {$inc:{seq:1}}, {upsert, new, session})`.
   5. Create the Sale.
3. Return the populated sale.

**Also:**
- `listSales({from?, to?, cashierId?})`, newest first, max 100. Cashiers are forced to their own `cashierId`.
- `getSale(id, user)`: a cashier who requests another cashier's sale gets 404.

**Routes:** `/api/sales` for any authenticated user: `POST /`, `GET /` (`from`, `to` as ISO dates), `GET /:id`.

**Tests**
- Correct totals and change. Stock is decremented. Receipt numbers increment (R-000001, R-000002).
- Insufficient stock gets 409, and no stock changes at all (rollback across items).
- Insufficient cash gets 400.
- A cashier sees only their own sales, and an admin sees all.

**Done when:** all tests and checks pass, and `docs/API.md` is updated. **The server is feature-complete.**

---

## Phase 5: Client scaffold & auth
**Goal:** a Vite React TS app with the blue design system, auth flow, guarded routing and CI.

**Setup**
- Run `npm create vite@latest client -- --template react-ts`, then trim the boilerplate.
- Install:
  - Dependencies: react-router, zustand.
  - Dev dependencies: tailwindcss, @tailwindcss/vite, vitest, jsdom, @testing-library/{react,jest-dom,user-event}.
- Scripts: `test` (`vitest run`), `lint`, `typecheck` (`tsc -b --noEmit` or `tsc --noEmit -p tsconfig.app.json`).
- `vite.config.ts`: the `tailwindcss()` plugin, `server.proxy['/api'] → http://localhost:5000`, and a test block (jsdom, setupFiles).

**Design system:** `src/index.css` has `@import "tailwindcss";` and an `@theme` block with the tokens from `docs/DESIGN-SYSTEM.md`.

**UI primitives** (`src/components/ui/`)
- Button (variants primary/secondary/danger/ghost, sizes sm/md, loading).
- Input, with label and error.
- Select, Modal, Table helpers, Badge, Spinner.
- Toast, backed by a tiny `toastStore`.
- Shared `lib/cn.ts`.

**Lib:** `formatLKR(cents)`, `rupeesToCents(str)`, `centsToRupees(n)`.

**API:** `src/api/client.ts` exports `api.get/post/patch/delete/postForm/patchForm`.
- Every request uses base `/api`, `credentials:'include'`, and the Bearer token from `authStore.getState()`.
- On a 401 (not for `/auth/*`), call `refreshOnce()`. It shares one promise across callers, sets the new token, and retries once. If the refresh fails, it calls `authStore.logout()` and the app redirects to `/login`.
- Errors are thrown as `ApiError{status, message, details}`.

**Auth module:** `src/api/auth.ts` holds the API calls. `stores/authStore.ts` has state `{user, accessToken, status:'idle'|'loading'|'authenticated'|'guest'}` and actions `login`, `logout`, `bootstrap` (calls refresh, then `/me`), and `setToken`.

**Routing:** `App.tsx` uses createBrowserRouter.
- `/login`.
- `ProtectedRoute` shows a spinner while bootstrapping.
- `RoleRoute roles={['admin']}`.
- `AppLayout`: a sidebar with links filtered by role, plus the user name and logout in the header.
- `/` redirects by role: admin → `/products`, cashier → `/pos`. Other pages are placeholders for now.

**Login page:** a centered card in the brand style, with email and password fields, an error message and a loading state.

**CI:** add a `client` job to `ci.yml`, mirroring the server job with `working-directory: client`.

**Tests**
- `formatLKR`.
- The API client refresh-retry: mock `fetch` so the first call returns 401, the refresh returns 200, and the retry returns 200.
- The authStore login/logout.
- The Login page: shows an error on failure, and navigates after success.

**Done when:**
- Checks pass.
- Manually: log in as the seeded admin, reload the page and stay logged in, log out and get redirected.

---

## Phase 6: Admin pages
**Goal:** categories, products and users management UIs.

**Pages**
- **Categories:**
  - A table with name and description, plus a "New" modal form and an edit modal.
  - Delete with a confirm. A 409 shows a toast.
- **Products:**
  - Filters: search, category, and show-inactive.
  - Table columns: thumbnail, name, SKU, category, price, stock, and status badge.
  - Create/edit modal with:
    - Price is entered in rupees and converted to cents.
    - `ImagePicker`: a hidden file input, a drop zone styled as a button, preview with `URL.createObjectURL`, and a size/type check on the client.
    - Submit as `FormData`.
  - Deactivate and reactivate actions.
  - A low-stock badge when stock ≤ 5.
- **Users:**
  - A table with name, email, role and active status.
  - Create cashier or admin. Edit role and active status. Reset password in a modal.

**Stores:** `categoryStore`, `productStore` and `userStore`. Each has `{items, loading, error, load, create, update, remove}`.

**Tests**
- A store test (productStore.create calls `api.postForm` with FormData).
- An ImagePicker test (preview appears, oversize file is rejected).

**Done when:**
- Checks pass.
- Manually: an admin creates a category, then a product with an image (it shows from Cloudinary), then a cashier.
- A cashier opening `/products` is redirected.

---

## Phase 7: POS, receipt & sales history
**Goal:** the cashier workflow, end to end.

**cartStore**
- State: `{lines:[{productId, name, sku, unitPrice, qty, stock, imageUrl}]}`.
- Actions:
  - `add(product)`, which respects stock.
  - `inc`, `dec` (removes the line when it reaches 0), `remove`, `clear`.
- Derived: `total()`, `itemCount()`.

**POS page** (`/pos`)
- **Left side:**
  - Search input (debounced) and category chips.
  - Responsive product cards: image, name, price, stock. Disabled when stock is 0.
  - Clicking a card adds it to the cart.
- **Right side (cart panel):**
  - Cart lines with − / + controls and a remove button.
  - The total, and a cash tendered input in rupees with quick-cash buttons (exact amount, Rs. 1000, Rs. 5000).
  - Live change, shown in red if the cash is short.
  - "Complete sale" is disabled while the cash is short or the cart is empty.
- **On submit:** POST `/api/sales`. On success, clear the cart, reload the products (stock changed) and navigate to `/sales/:id/receipt`. On a 409, show a toast with the message and reload the products.

**Receipt page:** `/sales/:id/receipt`
- An 80mm-style receipt: shop name, receipt number, date, cashier, lines, total, cash, and change.
- Buttons: "Print" (`window.print()`) and "New sale".
- In the `@media print` CSS, hide the app chrome and the buttons.

**Sales page:** `/sales`
- A table of receipt number, date, cashier (admin only), item count and total.
- A from/to date filter. Clicking a row opens the receipt view.

**saleStore:** `{list, current, loading, create, load, loadOne}`.

**Tests**
- cartStore: add respects stock, and inc/dec/remove/total behave correctly.
- POS change calculation, and the button disabled while cash is short.
- The Receipt page renders the lines.

**Done when:**
- Checks pass.
- Manually: a cashier sells 2 products, the change is correct, the receipt prints, stock goes down, and the sale appears in history.

---

## Phase 8: Polish & docs
- Empty, loading and error states on every page. 404 page. Page titles.
- Keyboard: Enter submits forms, and Esc closes modals.
- Consistency pass on `docs/API.md`, `docs/DESIGN-SYSTEM.md` and `README.md`.
- Run the full verification checklist below. CI is green on GitHub.

**Verification checklist**
- [ ] `server/`: lint, typecheck, test and build pass.
- [ ] `client/`: lint, typecheck, test and build pass.
- [ ] Seed admin → log in → create a category, a product with an image, and a cashier.
- [ ] Cashier: sell → change correct → receipt prints → stock decremented → sale appears in history.
- [ ] Cashier can't open admin routes, and the API returns 403.
- [ ] Reload keeps the session. After logout, refresh fails.
- [ ] GitHub Actions green for both jobs.
