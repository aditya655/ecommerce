# Test Plan: E-commerce App v2

_Last updated: 2026-12-14_

## Approach

<!-- Which tools, where tests run (locally, CI on every push?), how test data is set up and reset. -->

| Level       | What it checks                                              | Tool                                                                                                                        | Example in this app                                                             |
| ----------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Unit        | One function or component in isolation                      | Vitest                                                                                                                      | `formatMoney`, password length and email format checks, order total calculation |
| Integration | Pieces working together (component + state, API + database) | Vitest + React Testing Library (jsdom) for components; Vitest + Supertest against a test PostgreSQL database for API routes | Login form shows an error; POST /api/login with a wrong password returns 401    |
| End-to-end  | The whole app in a real browser, like a user                | Playwright                                                                                                                  | Sign up → verify email → place order                                            |

<!-- Rule of thumb: many unit tests, some integration tests, a few E2E tests for the most important journeys. -->

## Existing tests (v1)

<!-- What the course already covers, so you don't duplicate it. -->

All run with Vitest + React Testing Library in jsdom (`vitest.config.js`).

| File                               | Level       | What it checks                                                                                |
| ---------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| `src/util/money.test.js`           | Unit        | `formatMoney` turns 1999 cents into $19.99 and always shows 2 decimals                        |
| `src/pages/home/Product.test.jsx`  | Integration | `Product` component shows the product's details, and clicking Add to Cart adds it to the cart |
| `src/pages/home/HomePage.test.jsx` | Integration | `HomePage` loads and displays the list of products                                            |

## Shared test helpers

<!-- Code that many test files reuse, so each test stays short. -->

- **Test data:** `createUser({ verified?: boolean })` inserts a user into the test database and returns it with its plain password; `loginAs(user)` logs in through Supertest and returns the session cookie.
- **Fake email service:** in tests, emails aren't really sent. The fake records each message so a test can read the link out of it.
- **`renderWithProviders(<Page />, { user })`:** renders a React component with the router, the logged-in user (or a guest) and the theme already set up, so component tests don't repeat that setup.
- **Fake clock:** Vitest's `vi.useFakeTimers()` controls "now" in tests about expiry and lockout. The server works out times in JavaScript, not with Postgres's `now()`, so the fake clock affects them.

## Test cases (v2)

<!-- Every acceptance criterion (AC-#) gets at least one test. Include failure cases. -->

Each test's Level decides its tool (see Approach):

- **Unit:** Vitest
- **Integration (React):** Vitest + React Testing Library in jsdom, with API calls mocked
- **Integration (API):** Vitest + Supertest against a separate test PostgreSQL database, reset before each test
- **E2E:** Playwright against the full app (React + Express + test database)

Sections follow the epics in 02-user-stories.md. Test IDs follow the story: TC-1.2 is the second test for US-1, so new tests can be added without renumbering. Checks that apply to many routes or pages are written once, in [Shared checks](#shared-checks) below, instead of being repeated in every section.

### Account: sign up and verify email (US-1, US-2)

| ID     | Covers                 | Level               | What it does                                                                                                  | Expected                                                                                        |
| ------ | ---------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| TC-1.1 | AC-1.1                 | Integration (API)   | POST /api/signup with a name, a new email and an 8-character password                                         | 201 and a session cookie; one `users` row with `email_verified = false`                         |
| TC-1.2 | AC-1.1                 | Integration (React) | Fill in the sign-up form and submit                                                                           | Header shows the Account menu and "Check your email to verify"                                  |
| TC-1.3 | AC-1.2                 | Integration (API)   | Sign up twice with the same email                                                                             | Second call returns 409 "An account with this email already exists"; still only one `users` row |
| TC-1.4 | AC-1.3, AC-1.4         | Unit                | Run the password and email checks on `"1234567"`, `"12345678"`, `"bob@"`, `"bobgmail.com"`, `"bob@gmail.com"` | Only `"12345678"` and `"bob@gmail.com"` pass                                                    |
| TC-1.5 | AC-1.3, AC-1.4         | Integration (API)   | POST /api/signup directly (skipping the form) with a 7-character password, then with email `"bob@"`           | Both return 400 naming the rule; no `users` row                                                 |
| TC-1.6 | AC-1.3, AC-1.4         | Integration (React) | Submit the form with a 7-character password, then with email `"bob@"`                                         | Error next to that field; no request sent                                                       |
| TC-2.1 | AC-2.1                 | Integration (API)   | Sign up, read the link from the fake email service, POST /api/verify-email with its token                     | 200; `email_verified = true`; token's `used_at` is set                                          |
| TC-2.2 | AC-2.2                 | Integration (API)   | Use the same link twice; then use a made-up token                                                             | Both return 400 "This link is no longer valid" (expiry is NT-5)                                 |
| TC-2.3 | AC-2.2                 | Integration (React) | Verify page gets a 400 back                                                                                   | Shows "This link is no longer valid" and a "Send a new link" button                             |
| TC-2.4 | AC-2.3                 | Integration (API)   | Unverified user with items in the cart calls POST /api/orders                                                 | 403 "Please verify your email first"; no `orders` row; cart unchanged                           |
| TC-2.5 | AC-1.1, AC-2.1, AC-6.2 | E2E                 | Sign up → open the verification link → add an item → place the order                                          | Order appears on the Orders page                                                                |
| TC-2.6 | AC-2.2, NFR-24          | Integration (API)   | Unverified user: `loginAs(user)`, POST /api/resend-verification                                                | 200; a new link is recorded by the fake email service; the old link now gets 400, the new one works |
| TC-2.7 | Resend link diagram    | Integration (API)   | Ask for a new link twice within a minute; move the fake clock forward 61 seconds and ask again                | Second call gets 429 and no email is sent; the third gets 200                                  |
| TC-2.8 | Resend link diagram    | Integration (API)   | Already-verified user asks for a new link                                                                      | 400 "Your email is already verified"; no email sent                                            |
| TC-2.9 | AC-2.2                 | Integration (React) | Click "Send a new link" (API returns 200)                                                                      | Shows "We've sent a new link to your email"                                                    |

### Login: log in, log out, reset password, log out everywhere (US-3, US-4, US-5)

<!-- Cover AC-3.1 to AC-3.3, AC-4.1 to AC-4.4, AC-5.1, AC-5.2. Lockout is NT-1 to NT-4. -->

| ID     | Covers | Level               | What it does                                                                                                        | Expected                                                                                     |
| ------ | ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| TC-3.1 | AC-3.1 | Integration (API)   | `createUser()`, then POST /api/login with that email and the correct password                                       | 200 and a session cookie; one new `sessions` row for that user                               |
| TC-3.2 | AC-3.2 | Integration (API)   | POST /api/login with empty fields, then with a badly formatted email (format rules themselves are tested in TC-1.4) | 400 for both; no `sessions` row                                                              |
| TC-3.3 | AC-3.2 | Integration (API)   | `createUser()`, then POST /api/login with the wrong password; then with an email that has no account                | Both return 401 with the same message, "Email or password is incorrect"; no `sessions` row  |
| TC-3.4 | AC-3.2 | Integration (React) | Login page gets a 401 back                                                                                          | Shows "Email or password is incorrect"; header still shows "Log in"                          |
| TC-3.5 | AC-3.1 | Integration (React) | Start on a product page, go to the login page and log in (API returns 200)                                          | Back on the product page; header shows the Account menu                                      |
| TC-3.6 | AC-3.3 | Integration (API)   | `loginAs(user)`, POST /api/logout with that cookie, then use the same cookie on a route that needs login            | Logout returns 200 and clears the cookie; the `sessions` row is gone; the old cookie gets 401 |
| TC-3.7 | AC-3.3 | Integration (React) | Logged in, click Log out (API returns 200)                                                                          | Homepage as a guest; header shows "Log in"                                                   |
| TC-4.1 | AC-4.1 | Integration (API)   | POST /api/forgot-password with an email that has an account, then with one that doesn't                            | Both 200 with the same message; one reset email recorded (only for the real account); one `reset_password` token row |
| TC-4.2 | AC-4.1 | Integration (React) | On the login page, click "Forgot password?", enter an email and submit (API returns 200)                            | Shows "If an account exists, we've sent a reset link"                                        |
| TC-4.3 | AC-4.2 | Integration (API)   | `loginAs(user)`, then take the link from the fake email service and POST /api/reset-password with a valid new password | 200; the new password logs in and the old one gets 401; token's `used_at` is set; the user's sessions are all gone (the earlier cookie gets 401) |
| TC-4.4 | AC-4.2 | Integration (React) | Submit a valid new password on the reset page (API returns 200)                                                     | Shows "Password changed" and goes to the login page                                          |
| TC-4.5 | AC-4.3 | Integration (API)   | Use the same reset link twice; then a made-up token; then a verify email token                                     | All return 400 "This link is no longer valid" (expiry is NT-5)                               |
| TC-4.6 | AC-4.3 | Integration (React) | Reset page gets a 400 back                                                                                          | Shows "This link is no longer valid" and a "Request a new link" button                      |
| TC-4.7 | AC-4.4 | Integration (API)   | With a valid link, send a 7-character password, then the current password                                         | Both 400 naming the rule; password hash unchanged; token still unused, so the same link works for a retry |
| TC-4.8 | AC-4.4 | Integration (React) | Type a 7-character password on the reset page and submit                                                            | Error next to the password field; no request sent                                            |
| TC-5.1 | AC-5.1 | Integration (API)   | `loginAs(user)` twice (two devices), POST /api/logout-all with the first cookie                                     | 200; no `sessions` rows left for the user; both cookies now get 401                          |
| TC-5.2 | AC-5.1 | Integration (React) | In Settings, click "Log out of all devices" (API returns 200)                                                       | Homepage as a guest; header shows "Log in"                                                   |

Also covered elsewhere: AC-5.2, a guest trying "Log out of all devices" (SC-1 for the route, SC-3 for the Settings page); the login lock (NT-1 to NT-4).

### Cart and checkout (US-6, US-7 cart)

<!-- Cover AC-6.1 to AC-6.3, AC-7.1, AC-7.3. -->

| ID | Covers | Level | What it does | Expected |
|---|---|---|---|---|
| TC-6.1 | AC-6. | | | |

### Orders: history, emails, cancelling, tracking (US-7 orders, US-8, US-9)

<!-- Cover AC-7.2, AC-8.1, AC-8.2, AC-9.1 to AC-9.4. Tracking (FR-14) is v1 behavior: add one test that the tracking page still works with orders from the database. -->

| ID | Covers | Level | What it does | Expected |
|---|---|---|---|---|
| TC-7.1 | AC-7. | | | |

### Profile (US-10, US-11)

<!-- Cover AC-10.1, AC-10.2, AC-11.1 to AC-11.4. -->

| ID | Covers | Level | What it does | Expected |
|---|---|---|---|---|
| TC-10.1 | AC-10. | | | |

### Settings (US-12 to US-15)

<!-- Cover AC-12.1 to AC-12.4, AC-13.1 to AC-13.3, AC-14.1 to AC-14.3, AC-15.1 to AC-15.4. -->

| ID | Covers | Level | What it does | Expected |
|---|---|---|---|---|
| TC-12.1 | AC-12. | | | |

## Shared checks

<!-- One test written once and run against a list of routes or pages (Vitest's it.each), so a new route only needs adding to the list. -->

Security checks belong to the server, so most of these are API tests: React can hide a button, but only the server can refuse a request.

### SC-1: Routes that need login refuse guests (NFR-6)

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every route that needs a session: POST /api/logout-all, /api/account/change-email, /api/account/change-password, /api/orders, /api/orders/:id/cancel, and the cart, profile, address and settings routes as they're added
- **Steps:** call each route with no cookie, then with the cookie of a session that has expired (fake clock + 7 days)
- **Expected:** 401 every time, and nothing in the database changes

### SC-2: Nobody can read or change someone else's data

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every route that takes an ID: orders, order cancel, tracking, cart items, addresses
- **Steps:** `createUser` twice (A and B); B creates the item; A requests it by its ID
- **Expected:** 404 "not found" (not 403, so A can't even tell it exists), and B's data is unchanged

### SC-3: Pages that need login send guests to the login page

- **Level:** Integration (React), one `it.each` over the list
- **Runs against:** Orders, Profile, Settings
- **Steps:** `renderWithProviders` each page as a guest
- **Expected:** redirected to the login page

### SC-4: Passwords and tokens are stored only as hashes (NFR-1)

- **Level:** Integration (API)
- **Runs against:** sign up, reset password, change password (password hashes); login (session token); verify, reset and change email links (link tokens)
- **Steps:** do each action, then read the row straight from the test database
- **Expected:** the stored value is not the plain password or token; the password hash starts with `$2` (bcrypt) or `$argon2`

### SC-5: The server rejects bad input even without the form (NFR-7)

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every route that takes a body
- **Steps:** send missing fields, wrong types (a number where text is expected) and SQL-looking text such as `' OR 1=1 --`
- **Expected:** 400 for missing or wrong fields; SQL-looking text is stored as plain text or rejected, never run

### SC-6: No duplicates where the data must be unique

- **Level:** Integration (API)
- **Runs against:** sign up and change email (one account per email), adding the same product to the cart twice (one row, quantity goes up), setting a default address (only one default)
- **Steps:** do the action twice
- **Expected:** still one row (or one default), and a clear message where the user did something wrong

## Non-functional checks

<!-- How you'll verify key NFRs that aren't covered by a shared check above. -->

### NT-1: Login lock starts and ends (NFR-3)

- **Level:** Integration (API), fake clock. Set the IP with the `X-Forwarded-For` header, which needs `trust proxy` on.
- **Steps:**
  1. From IP A, log in with a wrong password 5 times within 15 minutes.
  2. Try again from IP A with the correct password.
  3. Move the clock forward 15 minutes and try again.
- **Expected:** the 5th attempt gets 401; step 2 gets 429 "Too many attempts. Try again in 15 minutes."; step 3 gets 200 and IP A's `login_lockouts` row is gone.

### NT-2: The lock is per IP, not per account (NFR-3)

- **Level:** Integration (API)
- **Steps:**
  1. Lock IP A, then log in to the same account from IP B with the correct password.
  2. From a new IP, fail 5 times using 5 different emails, including some with no account.
- **Expected:** step 1 gets 200, so nobody can lock out someone else's account; step 2 locks that IP.

### NT-3: The count starts over (NFR-3)

- **Level:** Integration (API), fake clock
- **Steps:**
  1. 4 wrong passwords, 1 correct, then 4 more wrong.
  2. 4 wrong passwords, wait 16 minutes, then 1 more wrong.
- **Expected:** never locked in either case: a successful login resets the count, and so does the 15-minute window running out.

### NT-4: A password reset clears the lock (NFR-3)

- **Level:** Integration (API)
- **Steps:** lock IP A, then complete a password reset from IP A and log in with the new password.
- **Expected:** 200 straight away, without waiting 15 minutes.

### NT-5: Emailed links expire after 1 hour and work once (NFR-17)

- **Level:** Integration (API), fake clock
- **Steps:**
  1. Create a verify email, reset password and change email link; use each at 59 minutes.
  2. Create fresh ones and use each at 61 minutes.
  3. Use a link from step 1 a second time.
- **Expected:** step 1 works; steps 2 and 3 return 400 "This link is no longer valid".

## Done when
-
