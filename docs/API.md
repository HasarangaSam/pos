# API Reference

Base URL: `/api`. Requests and responses are JSON unless noted otherwise.
- **Auth:** send `Authorization: Bearer <accessToken>` on every route except login and refresh.
- **Errors:** `{ "message": string, "details"?: object }`.
- **Money:** all amounts are **integer cents** (LKR). For example `12550` = Rs. 125.50.

> Status: **planned contract**. Each phase updates its section to match what was actually built.

## Health
| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/health` | none | `{ status: "ok" }` |

## Auth (`/auth`)
| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/auth/login` | none | `{ email, password }` | `{ accessToken, user }` + sets `rt` cookie |
| POST | `/auth/refresh` | `rt` cookie | none | `{ accessToken, user }` + rotates `rt` cookie |
| POST | `/auth/logout` | `rt` cookie | none | `204`, clears cookie |
| GET | `/auth/me` | bearer | none | `{ user }` |

- `user` has the shape `{ id, name, email, role: "admin" | "cashier", isActive, createdAt, updatedAt }`. `passwordHash` is never returned.
- Cookie `rt`: opaque token, httpOnly, sameSite=strict, path `/api/auth`, `REFRESH_TOKEN_DAYS` (default 7) days, secure in production. Stored sha256-hashed server-side.
- Access token: JWT `{ sub, role }`, `ACCESS_TOKEN_TTL` (default 15m).
- Errors:
  - login: `400` invalid body; `401 "Invalid email or password"` for unknown email, wrong password or inactive user.
  - refresh: `401` if the cookie is missing, unknown, expired, already used (rotation) or the user is inactive.
  - logout: always `204`, even without a cookie.
  - me: `401` without/with an invalid token, or if the user was deactivated.

## Users (`/users`, admin only)
| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/users` | none | `{ users: User[] }` (oldest first) |
| POST | `/users` | `{ name, email, password (min 8), role? }` (role defaults to `cashier`) | `201 { user }` |
| PATCH | `/users/:id` | `{ name?, email?, role?, isActive? }` (at least one) | `{ user }` |
| PATCH | `/users/:id/password` | `{ password (min 8) }` | `204` (revokes that user's sessions) |

- `401` without a token, `403` for non-admins, `400` invalid body or malformed id, `404` unknown id, `409` duplicate email.
- An admin cannot deactivate themselves or change their own role (`400`).
- Setting `isActive: false` revokes that user's refresh tokens.

## Categories (`/categories`)
| Method | Path | Role | Body | Response |
|---|---|---|---|---|
| GET | `/categories` | any | none | `{ categories: Category[] }` (sorted by name) |
| POST | `/categories` | admin | `{ name, description? }` | `201 { category }` |
| PATCH | `/categories/:id` | admin | `{ name?, description? }` (at least one) | `{ category }` |
| DELETE | `/categories/:id` | admin | none | `204` |

- `Category` has the shape `{ id, name, description?, createdAt, updatedAt }`. Names are trimmed and unique.
- `401` without a token, `403` for non-admin writes, `400` invalid body or malformed id, `404` unknown id, `409` duplicate name.
- DELETE returns `409` if any product (active or soft-deleted) references the category.

## Products (`/products`)
| Method | Path | Role | Body | Response |
|---|---|---|---|---|
| GET | `/products?q=&category=&includeInactive=` | any | none | `{ products: Product[] }` (sorted by name) |
| GET | `/products/:id` | any | none | `{ product }` |
| POST | `/products` | admin | **multipart** or JSON: `name, sku, category, price, stock?, isActive?, image?` | `201 { product }` |
| PATCH | `/products/:id` | admin | **multipart** or JSON: any of `name, sku, category, price, stock, isActive, image` | `{ product }` |
| DELETE | `/products/:id` | admin | none | `204` (soft delete: `isActive=false`) |

- `Product` has the shape `{ id, name, sku, category: { id, name }, price, stock, image?: { url, publicId }, isActive, createdAt, updatedAt }`.
- Fields:
  - `sku` is trimmed, uppercased and unique (`409` on duplicate).
  - `price` (cents) and `stock` are non-negative integers. Multipart strings are coerced; `"1.5"` gets `400`. `stock` defaults to `0`.
  - `isActive` accepts `true`/`false` or the strings `"true"`/`"false"`.
  - `category` must be an existing category id (`400` otherwise).
- Query:
  - `q`: case-insensitive substring match on name or sku (special characters are matched literally).
  - `category`: category id.
  - `includeInactive=true`: admins only. Cashiers always get active products only, and `GET /products/:id` gives cashiers `404` for an inactive product.
- Image (multipart field `image`): jpeg/png/webp, max 2 MB, otherwise `400`. Uploaded to Cloudinary folder `pos/products`. On replace, the old image is deleted after the save succeeds. If the save fails, the new upload is deleted.
- PATCH with no fields and no image gets `400`.

## Sales (`/sales`)
| Method | Path | Role | Body | Response |
|---|---|---|---|---|
| POST | `/sales` | any | `{ items: [{ productId, qty }], cashTendered }` | `201 { sale }` |
| GET | `/sales?from=&to=` | any | none | `{ sales: Sale[] }` (cashiers get their own only) |
| GET | `/sales/:id` | any | none | `{ sale }` (a cashier asking for another cashier's sale gets 404) |

- `Sale` has the shape `{ id, receiptNo, cashier: {id,name}, items: [{ product, name, sku, unitPrice, qty, lineTotal }], total, cashTendered, change, createdAt }`.
- POST errors:
  - `400` for a bad input or insufficient cash.
  - `409` for insufficient stock. The whole sale is rolled back.
