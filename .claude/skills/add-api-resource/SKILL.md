---
name: add-api-resource
description: Recipe for adding a server resource (model, zod validator, service, controller, routes, tests) in server/ following the project's layering. Use when creating or extending an Express API resource in this POS project.
---

# Add an API resource (server/)

Name files after the resource `thing`. Keep each file small and single-purpose.

| Step | File | Notes |
|---|---|---|
| 1 | `src/models/Thing.ts` | Mongoose schema with `timestamps: true`. `toJSON` transform maps `_id → id` and drops `__v` and secrets. Money fields are integer cents. |
| 2 | `src/validators/thing.validator.ts` | zod: `createThingSchema` and `updateThingSchema` (`.partial()`), plus `idParamSchema` from a shared `objectId` helper. Export the inferred types. |
| 3 | `src/services/thing.service.ts` | All business logic and DB access. Throws `ApiError`. No `req`/`res` here. |
| 4 | `src/controllers/thing.controller.ts` | Thin: take validated input, call the service, then `res.status(...).json({ thing })`. No try/catch (Express 5). |
| 5 | `src/routes/thing.routes.ts` | `Router()` with `requireAuth`, `requireRole('admin')` where needed, and `validate({...})`. |
| 6 | `src/routes/index.ts` | `router.use('/things', thingRoutes)` |
| 7 | `tests/thing.test.ts` | supertest against `createApp()`. Cover the happy path, validation (400), auth (401/403), and conflicts (409). Use a helper to log in as admin/cashier. Mock external services with `vi.mock`. |
| 8 | `docs/API.md` | Add or update the section. |

## Skeletons
```ts
// controller
export const createThing = async (req: Request, res: Response) => {
  const thing = await thingService.create(req.body);
  res.status(201).json({ thing });
};

// routes
router.get('/', requireAuth, ctrl.listThings);
router.post('/', requireAuth, requireRole('admin'), validate({ body: createThingSchema }), ctrl.createThing);
```

## Checklist
- [ ] Inputs validated with zod. Validated query read from `res.locals.query`.
- [ ] Role guard on every mutating route.
- [ ] Unique fields give 409 through the error handler (Mongo 11000).
- [ ] Tests pass: `npm test -- --reporter=dot`.
