# TypeScript Migration: E-commerce App v2
_Last updated: 2026-12-14_

## Goal
<!-- Why convert, and what "done" means. -->
Convert the frontend (React) and the backend (Express) from JavaScript to TypeScript so that mistakes like a misspelled prop, a missing field or a wrong argument type are caught by the editor and the build, not by a user. Data that crosses between them (request bodies and API responses) is described once with Zod schemas, so the frontend and backend agree on its shape and it's checked while the app runs, not only at build time.

**Done when:**
- Every file in `ecommerce-project/src/` and `ecommerce-backend/` is `.ts` or `.tsx`, including the tests (except the files v2 replaces, see Current state)
- `"strict": true` is on in both projects, and `allowJs` is removed from `tsconfig.app.json`
- `tsc -b` passes with no errors in both projects, and runs in GitHub Actions on every push
- No `any` in the code (an `// eslint-disable` comment with a reason is the only exception)
- Every route that takes a body validates it with a shared Zod schema (NFR-7), and every API response the frontend uses is parsed with one (SC-5 and SC-7 in 05-test-plan.md pass)
- All existing tests and the v1 smoke test (RG-1) pass, and the app works the same as before

## Current state
**Frontend (`ecommerce-project/`)**
- Vite + React project, `tsconfig.app.json` set up with `allowJs: true`, so JS and TS files can import each other
- Already converted: `main.tsx`, `App.tsx`, `components/Header.tsx`, `util/money.ts`
- Still JavaScript: `util/search.js`, every component in `pages/` (home, checkout, orders, tracking), the 3 test files, `vitest.config.js`, `setupTests.js`
- `strict` is not on yet
- Data types are written inline where they're used (for example, `HeaderProps` in `Header.tsx` defines its own cart item shape)
- API responses are used as they arrive (`setCart(response.data)`), with nothing checking their shape
- Only the homepage has tests; checkout, orders and tracking have none

**Backend (`ecommerce-backend/`)**
- Express server, all JavaScript, no TypeScript set up: `server.js`, `routes/` (products, deliveryOptions, cartItems, paymentSummary, orders, reset)
- Data goes through Sequelize models (`models/`) into SQLite, with starting data in `defaultData/`
- No tests, and request bodies aren't validated
- v2 replaces Sequelize and SQLite with PostgreSQL through `pg` and parameterized SQL, no ORM (see Decisions in 03-database-schema.md), so the Sequelize models, SQLite setup and `defaultData/` are replaced, not converted

**Shared:** nothing yet. Zod is in `node_modules` only because another package depends on it.

## Approach
<!-- All at once or file by file? How strict a tsconfig to start with, and why? -->

**File by file, not all at once.** `allowJs` lets converted and unconverted files work together, so the app keeps running after every step, and each step is a small PR that's easy to review.

**Safety net first.** Before converting anything without tests, write one E2E smoke test of the v1 journey (RG-1 in 05-test-plan.md: browse → add to cart → checkout → place order → Orders → tracking) and see it pass on the JavaScript version. It then has to pass after every step.

**Start with the leaves.** A leaf is a file that imports none of my own code. Convert utilities first, then small components, then the pages that use them. That way, every file I convert can import types from files that are already typed. For the big pages (`CheckoutPage`, `OrdersPage`), this means their child components are converted first, so the page itself is the last and smallest step.

**Turn on `strict` now, not at the end.** Only 4 files are converted, so turning it on now means few errors to fix. Each file after that gets written strict from the start, so there's no second pass through the whole codebase later.
<!-- Rejected: convert everything loosely first, then turn on strict. That means touching every file twice and fixing a big pile of errors at the end. -->

**Shared Zod schemas instead of hand-written types.** Each data shape is written once as a Zod schema in `shared/schemas/`, and its TypeScript type is made from it (`type Product = z.infer<typeof productSchema>`). The backend uses the schemas to validate request bodies; the frontend uses them to check API responses. One definition gives the type, the runtime check and field-level error messages (NFR-22).
<!-- Rejected: types only in `src/types.ts`. TypeScript types are deleted when the code compiles, so `axios.get<Product[]>` just trusts the server: if the backend sends a different shape, nothing notices. Also rejected: a copy of the schemas in each project, because the two copies drift apart. -->

**`shared/` is an npm workspace.** A `package.json` at the repo root lists `ecommerce-project`, `ecommerce-backend` and `shared` as workspaces, so both projects import `shared` like a package and use the same installed copy of `zod`.
<!-- Rejected: importing `../shared` by relative path. Node looks for `zod` next to the shared files, finds no `node_modules` there, and the import fails. -->

**Backend: convert, then move to PostgreSQL, one route at a time.** The backend gets its own `tsconfig.json` (strict from the start, since nothing there is converted yet). Each route is converted to TypeScript in the same PR that moves it from Sequelize to `pg`, so it's only rewritten once. The route's URL, request and response shapes don't change, and RG-1 and SC-7 check that. All of this happens before the new v2 routes (sign up, login, …), so those are written in TypeScript from the start.

**Rules:**
- No `any`. Data from outside the program (request bodies, API responses, `localStorage`) starts as `unknown` and becomes typed only by passing a Zod schema: `productListSchema.parse(response.data)`
- Frontend API calls go through one helper, `getJson(url, schema)`, which calls axios and parses the response, so no page can forget the check
- Type a component's props with a `type XxxProps = { ... }` just above the component
- Don't change behaviour while converting. A bug I find goes in its own commit.

## Checklist
<!-- Ordered steps. Run the app and existing tests after each one. -->

After each step: `tsc -b`, `npm test`, the RG-1 smoke test, click through the affected page, then commit.

**Setup**
- [x] Write the RG-1 smoke test (05-test-plan.md) and check it passes on the current JavaScript version
- [x] Turn on `"strict": true` and fix the errors in the 4 files already converted
- [x] Add the root `package.json` with workspaces and the `shared/` package; install `zod` there (the backend joins the workspace when it moves to `pg`)
- [x] Write the schemas in `shared/schemas/` for the shapes below, each exporting its type with `z.infer`
- [x] Create `src/util/api.ts` with `getJson(url, schema)`

**Frontend**
- [x] Replace the inline cart type in `Header.tsx` with `CartItem` from `shared`
- [x] Type the `useState([])` calls in `App.tsx` and `Header.tsx` (`useState<CartItem[]>([])`), and load the cart with `getJson`
- [x] `util/search.js` → `search.ts`
- [x] Home: `ProductsGrid`, `HomePage`
- [ ] Home: `Product` (my practice rep 1, see the TODO at the top of `Product.jsx`)
- [x] Checkout: `CheckoutHeader`, `DeliveryOptions`, `OrderSummary`, `PaymentSummary`, `CheckoutPage`
- [ ] Checkout: `CartItem` (my practice rep 2, see the TODO at the top of `CartItem.jsx`)
- [x] Orders: `OrderHeader`, `OrderDetailsGrid`, `OrdersGrid`
- [ ] Orders: `OrdersPage` (my practice rep 3, see the TODO at the top of `OrdersPage.jsx`)
- [x] Tracking: `TrackingPage`
- [x] Test helpers: typed axios mock and `makeProduct()`-style test data builders (05-test-plan.md, Shared test helpers)
- [x] Tests: `money.test.ts`, `Product.test.tsx`, `HomePage.test.tsx`, using the typed mock and builders
- [x] Config: `vitest.config.ts`, `setupTests.ts`
- [ ] Remove `allowJs` from `tsconfig.app.json`, then check that `tsc -b` still passes

**Backend**
- [ ] Add TypeScript to `ecommerce-backend`: `tsconfig.json` (strict), a dev script that runs `.ts` directly, and a `build` script
- [ ] `server.js` → `server.ts`, with a `validate(schema)` middleware that returns 400 and the failing fields when a body doesn't match
- [ ] Set up the PostgreSQL connection (`pg`) and the tables from 03-database-schema.md
- [ ] One PR per route, converted and moved to `pg`: products, delivery options, cart items, payment summary, orders, reset
- [ ] Delete `models/`, the SQLite setup and `defaultData/` once no route uses them (demo data moves to a seed script)

**Finish**
- [ ] Add a `typecheck` script (`tsc -b`) to both projects and run both in GitHub Actions

## Risks and rollback

| Risk | How it's handled |
|---|---|
| The API sends a different shape than the types say | Shapes come from shared Zod schemas, not hand-written types. The server validates bodies (SC-5) and `getJson` parses every response, so a mismatch fails loudly instead of quietly showing wrong data. SC-7 checks every GET response against its schema. |
| Test mocks drift from real data | Mock data comes from typed builders (`makeProduct()` returns a `Product`), so a mock with a missing or wrong field is a type error. The axios mock is typed with `vi.mocked(axios.get)`. |
| A page with no tests breaks quietly (checkout, orders, tracking) | RG-1 is written first and must pass after every step. |
| Big pages (`CheckoutPage`, `OrdersPage`) produce many errors at once | Their child components are converted first, so the page is the last and smallest step. |
| Moving a route to `pg` changes what it returns | The route's response is parsed against its schema in SC-7, and RG-1 runs the whole journey. |
| npm workspaces are new to me and setup takes longer than planned | It's one PR on its own. If it's stuck after one session, write down what failed in Lessons learned and decide the next step before going on. |
| The conversion eats into the end-of-December deadline | Each step leaves the app working, so v2 features can start on any part that's already converted. |

**Rollback.** Each step is its own small PR, and the frontend steps don't touch the database, so undoing a step is cheap:
- **Undo a file conversion:** revert that PR. While `allowJs` is on, the `.js` version works with the converted files around it.
- **Undo `strict` or the `allowJs` removal:** revert the config change. These are one-line changes kept in their own PRs for this reason.
- **Undo a backend route move:** revert the PR. Until `models/` is deleted, the old Sequelize version of the route still works. That's why the delete is a separate, last step.
- **Undo the workspace setup:** revert it before any code imports from `shared`.
- **Stop halfway:** fine. With `allowJs` on, a half-converted codebase still builds and runs, so stopping is never an emergency.

`allowJs` and `models/` are removed only as the last steps. Before that, every step can be undone.

## Shared types
<!-- Main data shapes to define once and reuse. Names first, details later. -->
Each is a Zod schema in `shared/schemas/` with its type made by `z.infer`. Fields come from the actual API responses and 03-database-schema.md.

| Type | Schema | Used by |
|---|---|---|
| `Product` | `productSchema` | HomePage, ProductsGrid, Product, Header (search), CartItem |
| `CartItem` | `cartItemSchema` | App, Header, CheckoutHeader, CheckoutPage, OrderSummary, CartItem, DeliveryOptions |
| `DeliveryOption` | `deliveryOptionSchema` | CheckoutPage, OrderSummary, CartItem, DeliveryOptions |
| `PaymentSummary` | `paymentSummarySchema` | CheckoutPage, PaymentSummary |
| `Order` | `orderSchema` | OrdersPage, OrdersGrid, OrderHeader, OrderDetailsGrid, TrackingPage |
| `OrderProduct` (one line in an order) | `orderProductSchema` | OrderDetailsGrid, TrackingPage |
| `AddToCartBody` | `addToCartSchema` | Product, OrderDetailsGrid (buy again), POST /api/cart-items |
| `UpdateCartItemBody` | `updateCartItemSchema` | CartItem, DeliveryOptions, PUT /api/cart-items/:productId |
| `LoadCart` (`() => Promise<void>`) | none (a function, not data) | Every page and component that receives `loadCart` |

v2 adds a schema for each new form and route (sign up, login, address, …) as that feature is built. The sign-up schema holds the email and password rules from AC-1.3 and AC-1.4, so the form and the server use the same rules.

## Lessons learned
<!-- Errors you hit and what surprised you: good interview material. -->
-
