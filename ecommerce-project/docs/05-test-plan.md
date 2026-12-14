# Test Plan: E-commerce App v2
_Last updated: 2026-12-14_

## Approach
<!-- Which tools, where tests run (locally, CI on every push?), how test data is set up and reset. -->

| Level | What it checks | Tool | Example in this app |
|---|---|---|---|
| Unit | One function or component in isolation | Vitest | `formatMoney`, password length and email format checks, order total calculation |
| Integration | Pieces working together (component + state, API + database) | Vitest + React Testing Library (jsdom) for components; Vitest + Supertest against a test PostgreSQL database for API routes | Login form shows an error; POST /api/login with a wrong password returns 401 |
| End-to-end | The whole app in a real browser, like a user | Playwright | Sign up → verify email → place order |

<!-- Rule of thumb: many unit tests, some integration tests, a few E2E tests for the most important journeys. -->

## Existing tests (v1)
<!-- What the course already covers, so you don't duplicate it. -->
All run with Vitest + React Testing Library in jsdom (`vitest.config.js`).

| File | Level | What it checks |
|---|---|---|
| `src/util/money.test.js` | Unit | `formatMoney` turns 1999 cents into $19.99 and always shows 2 decimals |
| `src/pages/home/Product.test.jsx` | Integration | `Product` component shows the product's details, and clicking Add to Cart adds it to the cart |
| `src/pages/home/HomePage.test.jsx` | Integration | `HomePage` loads and displays the list of products |

## Test cases (v2)
<!-- Every acceptance criterion (AC-#) gets at least one test. Include failure cases. -->
Each test's Level decides its tool (see Approach):

- **Unit:** Vitest
- **Integration (React components):** Vitest + React Testing Library in jsdom
- **Integration (Express routes + database):** Vitest + Supertest against a separate test PostgreSQL database, reset before each test
- **E2E:** Playwright against the full app (React + Express + test database)

| ID | Covers | Level | What it does | Expected |
|---|---|---|---|---|
| TC-1 | AC- | | | |
| TC-2 | AC- | | | |

## Non-functional checks
<!-- How you'll verify key NFRs, e.g. password is hashed in the DB, dark mode has readable contrast. -->
| ID | Covers | How to check |
|---|---|---|
| NT-1 | NFR-3 | Integration (Supertest + test DB, fake clock; set the IP with the `X-Forwarded-For` header, which needs `trust proxy` on): from IP A, POST /api/login with a wrong password 5 times within 15 minutes. The 5th returns 401; the 6th returns 429 "Too many attempts. Try again in 15 minutes." even with the correct password. Move the clock forward 15 minutes: the correct password returns 200 and IP A's `login_lockouts` row is gone. |
| NT-2 | NFR-3 | Integration: while IP A is locked, the same account logs in from IP B with the correct password → 200 (the lock is per IP, so nobody can lock out someone else's account). 5 failures from one IP across 5 different emails, including ones with no account, also lock that IP. |
| NT-3 | NFR-3 | Integration: 4 wrong passwords, then 1 correct (200), then 4 more wrong → still 401, not locked (a successful login resets the count). Also: 4 wrong, wait 16 minutes, 1 wrong → not locked (window expired). |
| NT-4 | NFR-3 | Integration: lock IP A, then complete a password reset from IP A → logging in from IP A with the new password returns 200 straight away, without waiting 15 minutes. |
| NT-5 | NFR-17 | Integration (fake clock): create a verify email, reset password and change email link. Each works at 59 minutes and returns 400 "This link is no longer valid" at 61 minutes. Each works once, then returns the same 400. |

## Done when
-
