# TypeScript Migration: <E-commerce App v2>
_Last updated: 2026-12-14

## Goal
<!-- Why convert, and what "done" means. -->
Convert the frontend from JavaScript/React to TypeScript so that mistakes like a misspelled prop, a missing field or a wrong argument type are caught by the editor and the build, not by a user

**Done when:**
-Every file in `src/` is `.ts` or `.tsx`, including the tests
- `"strict" true` is on and `allowJs` is removed from `ts.config.app.json`
-`tsc-b` passes with no errors, and runs in GitHub Actions on every push
- No `any` in the code (an `// eslint-disable` comment with a reason is the only exception)
-All existing tests pass and the app works the same as before

## Current state
-Vite + React project `tsconfig.app.json` set up with `allowJs:true`, so JS and TS files can import each other
- Already converted: `main.tsx`, `App.tsx`, `components/Header.tsx`, `util/money.ts`
- Still JavaScript: `util/search.js`, every component in `pages/` (home, checkout,
  orders, tracking), the 3 test files, `vitest.config.js`, `setupTests.js`
- `strict` is not on yet
- Data types are written inline where they're used (for example, `HeaderProps` in
  `Header.tsx` defines its own cart item shape)

## Approach
<!-- All at once or file by file? How strict a tsconfig to start with, and why? -->

**File by file, not all at once.** `allowJs` lets converted and uncoverted files work together, so the app keeps running after every step, and each step is a small PR that's easy to review.

**Start with the leaves** A leaf is a file that imports none of my own code. Convert utilities first, then small components, then the pages that use them. That way, every file I convert can import types from files that are already typed.

**Turn on `strict` now, not at the end.** Only 4 files are converted, so turning it
on now means few errors to fix. Each file after that gets written strict from the
start, so there's no second pass through the whole codebase later.
<!-- Rejected: convert everything loosely first, then turn on strict. That means
touching every file twice and fixing a big pile of errors at the end. -->

**Define shared types once** in `src/types.ts` and import them everywhere, so the
shape of a `Product` or `CartItem` is written in one place only.

**Rules:**
- No `any`. For data I can't trust yet (like an API response), use `unknown` and
  narrow it, or give the axios call a type: `axios.get<Product[]>(...)`
- Type a component's props with a `type XxxProps = { ... }` just above the component
- Don't change behaviour while converting. A bug I find goes in its own commit.


## Checklist
<!-- Ordered steps. Run the app and existing tests after each one. -->

After each step: `tsc -b`, `npm test`, click through the affected page, then commit.
- [ ] Turn on `"strict": true` and fix the errors in the 4 files already converted
- [ ] Create `src/types.ts` with the shared types below
- [ ] Replace the inline cart type in `Header.tsx` with `CartItem` from `types.ts`
- [ ] Type the `useState([])` calls in `App.tsx` and `Header.tsx` (`useState<CartItem[]>([])`)
- [ ] `util/search.js` → `search.ts`
- [ ] Home: `Product`, `ProductsGrid`, `HomePage`
- [ ] Checkout: `CheckoutHeader`, `DeliveryOptions`, `CartItem`, `OrderSummary`,
      `PaymentSummary`, `CheckoutPage`
- [ ] Orders: `OrderHeader`, `OrderDetailsGrid`, `OrdersGrid`, `OrdersPage`
- [ ] Tracking: `TrackingPage`
- [ ] Tests: `money.test.ts`, `Product.test.tsx`, `HomePage.test.tsx`
- [ ] Config: `vitest.config.ts`, `setupTests.ts`
- [ ] Remove `allowJs` from `tsconfig.app.json`, then check that `tsc -b` still passes
- [ ] Add a `typecheck` script (`tsc -b`) and run it in GitHub Actions

## Risks/rollback
- **API responses aren't checked.** `axios.get<Product[]>` tells TypeScript what to expect but doesn't verify it. If the backend sends a different shape, the types are wrong without any warning.
<!-- v2 option: share types with the backend -->
- **Test mocks.** The tests mock axios (`axios.get.mockImplementation`), and typing
  those mocks needs `vi.mocked(axios.get)`.
- **Big pages.** `CheckoutPage` and `OrdersPage` pass a lot of props around. Expect most of the errors there; convert their child components first.

## Shared types
<!-- Main data shapes to define once and reuse. Names first, details later. -->
| Type | Used by |
|---|---|
| `Product`| HomePage, ProductsGrid, Product, Header(search), CartItem |
| `CartItem`| App, Header, CheckoutHeader, OrderSummary, CartItem, DeliveryOption |
| `DeliveryOption` | CheckoutPage, OrderSummary, CartItem, DeliveryOptions |
| `PaymentSummary` | CheckoutPage, PaymentSummary |
| `Order` | OrdersPage, OrdersGrid, OrderHeader, OrderDetailsGrid, TrackingPage |
| `OrderProduct` (one line in an order) | OrderDetailsGrid, TrackingPage |
| `LoadCart` (`() => Promise<void>`) | Every page and component that receives `loadCart` |

## Lessons learned
<!-- Errors you hit and what surprised you: good interview material. -->
-
