# Test Plan: E-commerce App v2

_Last updated: 2026-12-14_

## Approach

<!-- Which tools, where tests run (locally, CI on every push?), how test data is set up and reset. -->

| Level       | What it checks                                              | Tool                                                                                                                        | Example in this app                                                             |
| ----------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Unit        | One function or component in isolation                      | Vitest                                                                                                                      | `formatMoney`, the shared Zod schemas (password length, email format), order total calculation |
| Integration | Pieces working together (component + state, API + database) | Vitest + React Testing Library (jsdom) for components; Vitest + Supertest against a test PostgreSQL database for API routes | Login form shows an error; POST /api/login with a wrong password returns 401    |
| End-to-end  | The whole app in a real browser, like a user                | Playwright                                                                                                                  | Sign up → verify email → place order                                            |

<!-- Rule of thumb: many unit tests, some integration tests, a few E2E tests for the most important journeys. -->

**Where tests run:**

- **Locally**, while working: `npm test` runs the Vitest tests; Playwright runs the E2E tests.
- **GitHub Actions**, on every push and every pull request: type check (frontend and backend), lint, Vitest and Playwright all run. A PostgreSQL service container gives each run its own empty test database. A pull request is only merged when every check is green, so `main` always passes.
- **Deploy:** after a merge to `main` passes, GitHub Actions deploys it (React build to S3, API to Elastic Beanstalk), logging in to AWS with OIDC ([ADR-001](adr/001-hosting-on-aws.md)). A failed check means no deploy.

## Existing tests (v1)

<!-- What the course already covers, so you don't duplicate it. -->

All run with Vitest + React Testing Library in jsdom (`vitest.config.js`).

| File                               | Level       | What it checks                                                                                |
| ---------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| `src/util/money.test.js`           | Unit        | `formatMoney` turns 1999 cents into $19.99 and always shows 2 decimals                        |
| `src/pages/home/Product.test.jsx`  | Integration | `Product` component shows the product's details, and clicking Add to Cart adds it to the cart |
| `src/pages/home/HomePage.test.jsx` | Integration | `HomePage` loads and displays the list of products                                            |

These become `.ts` / `.tsx` during the TypeScript migration (06-typescript-migration.md) and must keep passing.

### RG-1: v1 smoke test (written before the TypeScript migration)

Checkout, Orders and tracking have no tests, so converting them could break something without any test noticing. This one test is the safety net. It's written and passing on the JavaScript version first, then run after every migration step.

- **Level:** E2E (Playwright)
- **Covers:** FR-1 to FR-14 (v1), and the assumption in 01-requirements.md that v1 keeps working throughout v2
- **Steps:** open the homepage → search for a product → add 2 of it to the cart → open checkout → change the delivery option → place the order → find it on the Orders page → open its tracking page
- **Expected:** every step shows what v1 shows today: the header cart count goes to 2, the payment summary updates with the delivery option, the order appears with its total, and tracking shows the item and quantity

## Shared test helpers

<!-- Code that many test files reuse, so each test stays short. -->

- **Test data:** `createUser({ verified?: boolean })` inserts a user into the test database and returns it with its plain password; `loginAs(user)` logs in through Supertest and returns the session cookie.
- **Fake email service:** in tests, emails aren't really sent. The fake records each message so a test can read the link out of it.
- **Test data builders:** `makeProduct()`, `makeCartItem()`, `makeOrder()` and so on return a valid object of the shared type (for example `Product`), and take overrides: `makeProduct({ priceCents: 0 })`. Mock data is built with them instead of written by hand, so a mock missing a field or using an old field name is a type error, not a test that passes against data the real API never sends.
- **Typed axios mock:** `vi.mock('axios')` plus `vi.mocked(axios.get)`, so the mocked calls and the data they return are type checked in `.ts` tests.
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
| TC-1.4 | AC-1.3, AC-1.4         | Unit                | Run the sign-up schema's password and email checks on `"1234567"`, `"12345678"`, `"bob@"`, `"bobgmail.com"`, `"bob@gmail.com"` | Only `"12345678"` and `"bob@gmail.com"` pass                                                    |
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

Flow: browse → add to cart → cart icon → checkout page → "Place your order" → Orders page. What happens after the order is placed is in the Orders section.

| ID      | Covers               | Level               | What it does                                                                                                                  | Expected                                                                                                                                   |
| ------- | -------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| TC-6.1  | AC-6.3               | Integration (API)   | With no session cookie, load the products list and a search                                                                   | 200 with products for both; no 401                                                                                                         |
| TC-6.2  | AC-6.3               | Integration (React) | As a guest, open the homepage, search, and add a product to the cart                                                          | Products and results show; header cart count goes up; never sent to the login page                                                        |
| TC-6.3  | FR-2 (v1)            | Integration (React) | Click the cart icon in the header                                                                                             | Checkout page opens and lists the cart items                                                                                               |
| TC-6.4  | AC-6.1               | Integration (React) | As a guest with 2 items, click "Place your order" (API returns 401)                                                           | Asked to log in or sign up; the 2 items are still on the checkout page                                                                     |
| TC-6.5  | AC-6.1               | E2E                 | As a guest, add 2 items, click "Place your order", log in to an account whose cart is empty                                   | Back on checkout with the same 2 items and quantities                                                                                      |
| TC-6.6  | AC-6.1               | E2E                 | As a guest, add 2 of product X; log in to an account that already has 1 of X and 1 of Y in its cart                          | Checkout shows X with quantity 3 and Y with quantity 1; the browser's guest cart is empty                                                |
| TC-6.7  | AC-6.2               | Integration (API)   | Verified user with 2 cart items and a saved address calls POST /api/orders                                                   | 201 with the order id; one `orders` row, two `order_items` rows (status `preparing`) with matching products and quantities; cart is empty |
| TC-6.8  | AC-6.2               | Integration (React) | Logged in and verified, click "Place your order" (API returns 201)                                                            | Goes to the Orders page without asking to log in; header cart count is 0                                                                  |
| TC-6.9  | Place order diagram  | Integration (API)   | Verified user with an empty cart calls POST /api/orders                                                                       | 400 "Your cart is empty"; no `orders` row                                                                                                  |
| TC-6.10 | Place order diagram  | Integration (React) | Click "Place your order" twice quickly                                                                                        | Button is disabled after the first click; only one request is sent                                                                         |
| TC-6.11 | Place order diagram  | Integration (API)   | Send two POST /api/orders for the same user at the same time                                                                  | Exactly one `orders` row; the other request gets 400 "Your cart is empty"                                                                  |
| TC-6.12 | AC-6.1               | Integration (API)   | Account cart has 1 of X; POST /api/cart-items/merge with 2 of X and 1 of Y                                                   | 200; `cart_items` has X with quantity 3 and Y with quantity 1, one row each                                                               |
| TC-6.13 | AC-6.1               | Integration (React) | Guest with items in the browser cart logs in (login and merge APIs return 200)                                               | The merge request is sent with the guest items, then the browser's guest cart is cleared                                                  |
| TC-6.14 | Cart diagram         | Integration (API)   | Merge with one valid item and one product ID that doesn't exist                                                              | 400 naming the bad item; the account cart is unchanged (nothing half-merged)                                                              |
| TC-7.1  | AC-7.1               | Integration (API)   | `loginAs(user)` twice (two devices). Add 2 of a product with the first cookie, then load the cart with the second             | Same product and quantity 2; one `cart_items` row for that user                                                                            |
| TC-7.2  | AC-7.1               | Integration (React) | A logged-in user opens the site (cart API returns 3 items)                                                                    | Header cart count is 3; checkout lists the same 3 items                                                                                    |
| TC-7.3  | AC-7.3               | E2E                 | Log in, add items, log out, then open the site in the same browser                                                            | Header cart count is 0; checkout shows an empty cart; Orders asks to log in                                                                |

Also covered elsewhere: someone else's cart (SC-2), adding the same product twice (SC-6), unverified user ordering (TC-2.4).

### Orders: history, emails, cancelling, tracking (US-7 orders, US-8, US-9)

<!-- Cover AC-7.2, AC-8.1, AC-8.2, AC-9.1 to AC-9.4. Tracking (FR-14) is v1 behavior: add one test that the tracking page still works with orders from the database. -->

| ID     | Covers    | Level               | What it does                                                                                     | Expected                                                                                  |
| ------ | --------- | ------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| TC-7.4 | AC-7.2    | Integration (API)   | Place an order with one session, then load the orders list with a second session for the same user | The order is in the list with its id, date, total and items                              |
| TC-7.5 | AC-7.2    | Integration (React) | Open the Orders page (orders API returns 2 orders)                                               | Both orders show with order date, total, order ID and each item's expected delivery date |
| TC-7.6 | FR-14 (v1) | Integration (React) | On the Orders page, click "Track package" on an item (tracking API returns its data)            | Tracking page opens for that item and shows its arrival date, quantity and status        |
| TC-8.1 | AC-8.1    | Integration (API)   | Place an order, then read the message the fake email service recorded                           | One confirmation email to the user's address with the order ID, each item, the total and a link to the Orders page |
| TC-8.2 | AC-8.2    | Integration (API)   | Make the fake email service fail, then place an order                                            | Still 201; the order and its items are saved; the cart is empty; the failure is logged (NFR-24) |
| TC-9.1 | AC-9.1    | Integration (API)   | Place an order (items `preparing`), then POST /api/orders/:id/cancel                             | 200; every item's status is `cancelled`                                                  |
| TC-9.2 | AC-9.1    | Integration (React) | On the Orders page, click "Cancel order" and confirm (API returns 200)                          | The order shows as Cancelled; no cancel option on it anymore                             |
| TC-9.3 | AC-9.2    | Integration (React) | Open the Orders page with one `preparing` order and one `shipped` order                          | Cancel option only on the preparing one                                                  |
| TC-9.4 | AC-9.3    | Integration (API)   | Place an order, set an item to `shipped` in the test database, then cancel it                    | 409 "This order has already shipped"; no status changes                                  |
| TC-9.5 | AC-9.3    | Integration (React) | Click "Cancel order" (API returns 409)                                                           | Shows "This order has already shipped"; cancel option removed                            |
| TC-9.6 | Cancel order diagram | Integration (API) | Cancel the same order twice                                                                | Second call gets 409 "This order is already cancelled."                                  |
| TC-9.7 | AC-9.4    | Integration (API)   | Cancel an order, then read the fake email service                                                | One cancellation email to the user with the order ID                                     |

Also covered elsewhere: guests placing an order are sent to log in (TC-6.4); guests or expired sessions on order, cancel and tracking routes (SC-1); someone else's orders, cancel or tracking (SC-2); guests opening the Orders page (SC-3); the order ID being created (TC-6.7).

### Profile (US-10, US-11)

<!-- Cover AC-10.1, AC-10.2, AC-11.1 to AC-11.4. -->

The profile page holds name, phone and saved addresses. Email and password are changed in Settings.

| ID      | Covers               | Level               | What it does                                                                                       | Expected                                                                                  |
| ------- | -------------------- | ------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| TC-10.1 | AC-10.1              | Integration (React) | Logged in, open the Account menu and click Profile (API returns the user's details)               | Profile page opens and shows their first name, last name, phone and saved addresses     |
| TC-10.2 | AC-10.1              | Integration (API)   | Update first name, last name and phone                                                             | 200; the `users` row has the new values; loading the profile again returns them         |
| TC-10.3 | AC-10.1              | Integration (React) | Change the name and click Save (API returns 200)                                                   | Shows "Profile updated" and the new name                                                  |
| TC-10.4 | AC-10.2              | Integration (API)   | Send an empty first name, then the phone `"123abc"`                                                | 400 naming the field each time; the `users` row is unchanged                             |
| TC-10.5 | AC-10.2              | Integration (React) | Clear the name field and click Save                                                                | Error next to the name field; no request sent                                            |
| TC-11.1 | AC-11.1              | Integration (API)   | Add an address with every required field                                                           | 201; one new `addresses` row for that user                                               |
| TC-11.2 | AC-11.1              | Integration (React) | Fill in the address form and click Save (API returns 201)                                          | The address appears in the list                                                           |
| TC-11.3 | AC-11.2              | Integration (API)   | Add two addresses, then mark the second as default                                                 | Only the second has `is_default = true`                                                   |
| TC-11.4 | AC-11.2              | Integration (React) | Open checkout with two saved addresses (API says the second is default)                           | The second address is pre-selected                                                        |
| TC-11.5 | AC-11.3              | Integration (API)   | Add an address with no city, then one with no postal code                                          | 400 naming the field each time; no `addresses` row                                       |
| TC-11.6 | AC-11.3              | Integration (React) | Leave the city empty and click Save                                                                | Error next to the city field; no request sent                                            |
| TC-11.7 | AC-11.4              | Integration (API)   | Edit one saved address, then delete another                                                        | The edited row has the new values; the deleted row is gone                               |
| TC-11.8 | AC-11.4              | Integration (React) | Edit an address, then delete one (API returns success)                                             | The list updates right away, without a reload                                            |
| TC-11.9 | Schema decision      | Integration (API)   | Place an order to a saved address, then edit and delete that address                              | The order's `ship_*` fields are unchanged (orders copy the address)                      |

Also covered elsewhere: guests opening Profile are sent to log in (SC-3); guests on the profile and address routes (SC-1); someone else's addresses (SC-2); only one default address (SC-6).

### Settings (US-12 to US-15)

<!-- Cover AC-12.1 to AC-12.4, AC-13.1 to AC-13.3, AC-14.1 to AC-14.3, AC-15.1 to AC-15.4. -->

Settings holds change password, change email, light/dark mode, delete account and log out of all devices (tested in Login). Everything except light/dark mode needs login.

| ID      | Covers               | Level               | What it does                                                                                                     | Expected                                                                                                              |
| ------- | -------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| TC-12.1 | AC-12.1              | Integration (API)   | `loginAs(user)` twice; with the first cookie, POST /api/account/change-password with the right current password and a valid new one | 200; the new password logs in and the old gets 401; the first cookie still works, the second gets 401; a "Your password was changed" email is recorded |
| TC-12.2 | AC-12.1              | Integration (React) | Submit the change password form (API returns 200)                                                                | Shows "Password changed"; still logged in                                                                             |
| TC-12.3 | AC-12.2              | Integration (API)   | Send the wrong current password                                                                                  | 400 "Current password is incorrect"; password hash unchanged; other sessions untouched                               |
| TC-12.4 | AC-12.2              | Integration (React) | Form gets a 400 "Current password is incorrect" back                                                             | Error next to the current password field                                                                              |
| TC-12.5 | AC-12.3, AC-12.4     | Integration (API)   | Send a 7-character new password, then the current password as the new one                                       | 400 with the password rules each time; password hash unchanged                                                       |
| TC-12.6 | AC-12.3              | Integration (React) | Type a 7-character new password and submit                                                                       | Password rules shown next to the field; no request sent                                                              |
| TC-13.1 | AC-13.1              | Integration (API)   | POST /api/account/change-email with a new email and the right current password                                  | 200; `users.email` is unchanged; one `change_email` token row holding the new email; a link is emailed to the NEW address |
| TC-13.2 | AC-13.1              | Integration (React) | Submit the change email form (API returns 200)                                                                   | Shows "Check your new email. Your login email won't change until you click the link."                                |
| TC-13.3 | AC-13.2              | Integration (API)   | Take the link from the fake email service, POST /api/confirm-email-change                                       | 200; `users.email` is the new one; logging in with the new email works, the old gets 401; a notice is emailed to the OLD address |
| TC-13.4 | AC-13.3              | Integration (API)   | Ask to change to an email another account already uses                                                         | 409 "This email is already in use"; no token row; no email sent                                                      |
| TC-13.5 | Change email diagram | Integration (API)   | Ask to change email with the wrong current password                                                              | 400; no token row; no email sent                                                                                      |
| TC-14.1 | AC-14.1              | Integration (React) | On each page (`it.each` over the pages), click the theme toggle in the header                                                  | The dark theme applies right away on every page                                                                       |
| TC-14.2 | AC-14.2              | Integration (API)   | Logged in, save the theme as dark; then load the user with a second session                                     | `users.theme` is `dark`, and the second session gets `dark`                                                           |
| TC-14.3 | AC-14.2              | Integration (React) | Load the site as a logged-in user whose theme is dark (API returns `dark`)                                       | The site loads in dark mode                                                                                           |
| TC-14.4 | AC-14.3              | Integration (React) | As a guest, switch to dark mode, then reload the page                                                            | Still dark; no request sent to the server                                                                             |
| TC-15.1 | AC-15.1              | Integration (API)   | User with a cart, an address and a delivered order deletes their account with the right password                | 200; the `users` row and every row tied to it are gone; logging in with that email gets 401                          |
| TC-15.2 | AC-15.1              | Integration (React) | Confirm account deletion (API returns 200)                                                                       | Logged out; homepage as a guest                                                                                       |
| TC-15.3 | AC-15.2              | Integration (API)   | Delete the account with the wrong password                                                                       | 400 "Password is incorrect"; the `users` row is still there                                                          |
| TC-15.4 | AC-15.3              | Integration (React) | Click "Delete account"                                                                                           | A confirmation warns that this can't be undone; no request sent until the user confirms                              |
| TC-15.5 | AC-15.4              | Integration (API)   | User with a `preparing` order tries to delete their account                                                     | Refused with "You have orders that haven't been delivered yet…"; nothing deleted                                     |

Also covered elsewhere: guests opening Settings are sent to log in (SC-3); guests on the change password, change email and delete routes (SC-1); passwords stored as hashes (SC-4); one account per email (SC-6); change email link expiry (NT-5).

## Shared checks

<!-- One test written once and run against a list of routes or pages (Vitest's it.each), so a new route only needs adding to the list. -->

Security checks belong to the server, so most of these are API tests: React can hide a button, but only the server can refuse a request.

### SC-1: Routes that need login refuse guests (NFR-6)

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every route that needs a session: POST /api/logout-all, /api/resend-verification, /api/account/change-email, /api/account/change-password, /api/account/delete, /api/orders, /api/orders/:id/cancel, /api/cart-items (all methods) and /api/cart-items/merge, and the cart, profile, address and settings routes as they're added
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

### SC-5: The server rejects bad input even without the form (NFR-7, NFR-26)

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every route that takes a body (each validates it with its Zod schema from `shared/schemas/`)
- **Steps:** send missing fields, wrong types (a number where text is expected), extra fields that aren't in the schema, and SQL-looking text such as `' OR 1=1 --`
- **Expected:** 400 for missing or wrong fields, and the response names each failing field (so the form can show it next to the field, NFR-22); extra fields are dropped, never saved; SQL-looking text is stored as plain text or rejected, never run

### SC-6: No duplicates where the data must be unique

- **Level:** Integration (API)
- **Runs against:** sign up and change email (one account per email), adding the same product to the cart twice (one row, quantity goes up), setting a default address (only one default)
- **Steps:** do the action twice
- **Expected:** still one row (or one default), and a clear message where the user did something wrong

### SC-7: API responses match their shared schemas (NFR-26)

TypeScript only checks code, not the data the server really sends. This check catches the backend and the shared schemas drifting apart, for example a route that renames a field.

- **Level:** Integration (API), one `it.each` over the list
- **Runs against:** every GET route the frontend calls, each paired with its schema: products, delivery options, cart items, payment summary, orders, one order, and the v2 routes as they're added (profile, addresses, …)
- **Steps:** `loginAs(user)` with a cart, an address and an order, call each route, and parse the body with its schema (`schema.safeParse(res.body)`)
- **Expected:** every parse succeeds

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

### NT-6: Password fields are masked (NFR-2)
- **Level:** Integration (React), one `it.each` over the forms
- **Steps:** render the sign up, log in, reset password, change password, change email and delete account forms.
- **Expected:** every password input has `type="password"`.

### NT-7: Session cookie settings (NFR-6)
- **Level:** Integration (API)
- **Steps:** log in and read the `Set-Cookie` header.
- **Expected:** the cookie has `HttpOnly`, `Secure` and `SameSite`, and expires in 7 days. (SC-1 checks that expired sessions get 401.)

### NT-8: A failed request shows a message, not a broken page (NFR-13)
- **Level:** Integration (React), one `it.each` over the pages
- **Steps:** render the homepage, checkout, Orders, Profile and Settings with the API returning 500, then with the network failing.
- **Expected:** each page shows a clear error message; none is blank.

### NT-9: Emails go out within 10 seconds (NFR-23)
- **Level:** Integration (API)
- **Steps:** sign up, request a password reset and place an order; note when each request finished and when the fake email service received the email.
- **Expected:** each email is handed over within 10 seconds of its request.

### NT-10: Accessibility (NFR-11)
- **Level:** E2E (Playwright with the axe accessibility checker)
- **Steps:** run axe on every page, in light and in dark mode; then sign up, add an item and place an order using only the keyboard.
- **Expected:** no axe violations at WCAG 2.1 AA (this includes color contrast and missing alt text); the keyboard-only journey can be finished.

### NT-11: Browsers and screen sizes (NFR-10)
- **Level:** E2E
- **Steps:** run every E2E test in Playwright's Chromium (Chrome and Edge), Firefox and WebKit (Safari) browsers, at desktop width and at 375px wide.
- **Expected:** every E2E test passes in all of them.

### NT-12: No payment card data is stored (NFR-16)
- **Level:** Manual review
- **Steps:** read the schema and the place order request.
- **Expected:** no table has card number, expiry or CVC columns, and the checkout form doesn't send them.

## Done when

<!-- Exit criteria: v2 testing is finished only when every box is ticked. -->

**Automated (GitHub Actions, on `main`):**

- [ ] Every test case (TC), shared check (SC) and automated non-functional check (NT-1 to NT-11) is written and passes.
- [ ] Every acceptance criterion in 02-user-stories.md has at least one passing test, and every story's **Tests:** line lists them.
- [ ] The v1 tests and RG-1 still pass.
- [ ] Type check (TypeScript strict mode) and lint pass with no errors (NFR-15).
- [ ] The E2E tests pass in Chromium, Firefox and WebKit, and at 375px wide (NT-11).
- [ ] No test is skipped (`.skip`) or limited with `.only`, and none is marked blocked in this plan.

**By hand, once before release:**

- [ ] NT-12 review done: no payment card data stored (NFR-16).
- [ ] User acceptance test: someone who hasn't seen the site signs up, adds an item and places an order without help in under 3 minutes (NFR-14).

**On the deployed site:**

- [ ] `http://` requests redirect to `https://` (NFR-5), and CloudFront reaches the server over HTTPS too (the Elastic Beanstalk origin uses HTTPS, not HTTP).
- [ ] The Let's Encrypt certificate on the server renews: a renewal dry run succeeds.
- [ ] The server can't be reached directly: a request to the Elastic Beanstalk address (not through CloudFront) is refused, and RDS refuses connections from anywhere but the server.
- [ ] The login lock sees real IPs (NFR-3): for a test login, the IP Express logs is my own IP, not CloudFront's (`trust proxy` is 2, see 01 §7).
- [ ] No secrets in the repo or the deployed files: the database password and session secret come from Parameter Store.
- [ ] The homepage, checkout and Orders page load in under 2 seconds (NFR-9), measured with Lighthouse.
- [ ] RDS automated daily backups are turned on, and one has been restored to a new instance to check it works (NFR-12). Ongoing 99% uptime is monitored in v3.
- [ ] Billing alarms at $10 and $25 exist, and the CloudWatch alarms (health check, 5xx errors, CPU) exist and have each been seen to fire once.

**Bugs:**

- [ ] No known bug breaks an acceptance criterion or a security NFR.
