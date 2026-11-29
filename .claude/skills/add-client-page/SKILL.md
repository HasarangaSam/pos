---
name: add-client-page
description: Recipe for adding a client page in client/ (api module, Zustand store, page component, route + role guard, nav link, test) using the blue Tailwind v4 design system. Use when building or extending a React page in this POS project.
---

# Add a client page (client/)

| Step | File | Notes |
|---|---|---|
| 1 | `src/api/things.ts` | Typed functions over `api` from `api/client.ts`: `listThings`, `createThing`, and so on. Types mirror `docs/API.md`. Money stays in cents. |
| 2 | `src/stores/thingStore.ts` | Zustand: `{ items, loading, error, load, create, update, remove }`. Actions call the api functions and update `items` (no refetch-everything unless simpler). On errors, call `toast.error(err.message)`. |
| 3 | `src/pages/ThingsPage.tsx` | Read state from the store with selectors (`useThingStore(s => s.items)`). Call `load()` in `useEffect`. Handle loading, empty and error states. |
| 4 | `src/App.tsx` | Add the route under `AppLayout`. Wrap it in `<RoleRoute roles={['admin']}>` if it's admin-only. |
| 5 | `src/components/AppLayout.tsx` | Add a nav link, with the role filter. |
| 6 | `src/**/*.test.tsx` | Test the store logic and one key interaction, with `api` mocked via `vi.mock`. |

## UI rules
- Build only from `src/components/ui/*` primitives and design tokens (`docs/DESIGN-SYSTEM.md`): `bg-primary-600`, `text-muted`, `rounded-card`, `shadow-card`. Never raw `blue-*`.
- Page header pattern: `<h1 className="text-xl font-semibold text-ink">` with the primary action button on the right.
- Forms: controlled inputs, client-side checks for required fields, server `details` mapped to field errors, and a submit button showing `loading`.
- Money input is in rupees. Convert with `rupeesToCents`, and display with `formatLKR`.

## Checklist
- [ ] No shadcn, no TanStack Query, no new UI libraries.
- [ ] Loading, empty and error states are present.
- [ ] `npm run lint && npm run typecheck && npm test -- --reporter=dot` passes.
