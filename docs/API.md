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

- `user` has the shape `{ id, name, email, role: "admin" | "cashier", isActive }`.
- Cookie `rt`: httpOnly, sameSite=strict, path `/api/auth`, 7 days, secure in production.

## Users (`/users`, admin only)
| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/users` | none | `{ users: User[] }` |
| POST | `/users` | `{ name, email, password, role }` | `201 { user }` |
| PATCH | `/users/:id` | `{ name?, email?, role?, isActive? }` | `{ user }` |
| PATCH | `/users/:id/password` | `{ password }` | `204` (revokes that user's sessions) |

## Categories (`/categories`)
| Method | Path | Role | Body | Response |
|---|---|---|---|---|
| GET | `/categories` | any | none | `{ categories: Category[] }` |
| POST | `/categories` | admin | `{ name, description? }` | `201 { category }` |
| PATCH | `/categories/:id` | admin | `{ name?, description? }` | `{ category }` |
| DELETE | `/categories/:id` | admin | none | `204`, or `409` if products use it |

## Products (`/products`)
| Method | Path | Role | Body | Response |
|---|---|---|---|---|
| GET | `/products?q=&category=&includeInactive=` | any | none | `{ products: Product[] }` (cashiers get active only) |
| GET | `/products/:id` | any | none | `{ product }` |
| POST | `/products` | admin | **multipart**: `name, sku, category, price, stock, image?` | `201 { product }` |
| PATCH | `/products/:id` | admin | **multipart**: any of the above plus `isActive?` | `{ product }` |
| DELETE | `/products/:id` | admin | none | `204` (soft delete) |

- `Product` has the shape `{ id, name, sku, category: {id,name}, price, stock, image?: {url, publicId}, isActive }`.
- Image rules: jpeg/png/webp, max 2 MB. On replace, the old Cloudinary image is deleted.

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
