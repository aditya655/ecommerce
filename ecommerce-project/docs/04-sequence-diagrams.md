# Sequence Diagrams: E-commerce App v2

_Last updated: 2026-12-14_

<!--
Only draw flows where several parts talk to each other and the order matters
(login, logout, saving profile/settings). Simple UI-only features don't need one.
Mermaid:  ->> request,  -->> response,  alt/else = success vs. failure.

-->

**Checks in these flows:** every "check" step on the Browser and every "re-check" or "check" of a request body on the Server uses the same Zod schema from `shared/schemas/` (NFR-26). For example, the sign-up schema holds the email format and the 8-character password rule, so the form and the server can't disagree. The server's check returns 400 naming each failing field. Checks that need the database (does the email exist, is the token still valid) are separate steps after it.

## Flow: Create account

**Covers:** US-1, US-2 · **Tests:** TC-1.1 to TC-1.6, TC-2.5, SC-4

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    User->>B: fills in name, email, password, clicks Sign up
    B->>B: check email format and password length (instant feedback)
    B->>S: POST /api/signup {first_name, last_name, email, password}
    S->>S: re-check email format and password length
    alt invalid email or password under 8 characters
        S-->>B: 400 + which rule failed
        B-->>User: error next to that field (AC-1.3, AC-1.4)
    else valid
        S->>DB: find user by email
        DB-->>S: user row (or none)
        alt email already taken
            S-->>B: 409 "An account with this email already exists"
            B-->>User: shows error (AC-1.2)
        else email is new
            S->>S: hash password
            S->>DB: insert user (email_verified = false)
            DB-->>S: new user id
            S->>S: generate verification token, hash it
            S->>DB: insert auth_token (purpose = verify_email, expires in 1 hour)
            DB-->>S: ok
            S->>E: send verification link to email
            E-->>S: accepted
            S->>S: generate session token, hash it
            S->>DB: insert session (expires_at = now + 7 days)
            DB-->>S: ok
            S-->>B: 201 Created + Set-Cookie (token, httpOnly, Secure)
            B-->>User: logged in, Account menu, "Check your email to verify"
        end
    end
```

**Error cases:**

- Invalid email format or password under 8 characters → 400 with the rule that failed; checked before any database query (AC-1.3, AC-1.4, NFR-7).
- Email already has an account → 409 "An account with this email already exists" (AC-1.2).
- Email service fails to send → the account is still created; the user can use "Send a new link" later.

**Security notes:**

- The browser's checks are only for quick feedback; the server re-checks everything, because anyone can send the request without the form.
- The password is hashed with bcrypt/argon2 before it's stored; only the hashes of the verification and session tokens are stored.
- Sign up reveals that an email already has an account (unlike log in). Accepted trade-off: a vague message would confuse real shoppers.

---

## Flow: Log in

**Covers:** US-3 · **Tests:** TC-3.1 to TC-3.5, NT-1 to NT-4

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    User->>B: enters email + password, clicks Log in
    B->>S: POST /api/login {email, password}
    S->>DB: find login_lockouts row for the request's IP address
    DB-->>S: lockout row (or none)
    alt IP locked (locked_until is in the future)
        S-->>B: 429 "Too many attempts. Try again in 15 minutes."
        B-->>User: shows error, stays logged out (NFR-3)
    else not locked
        S->>DB: find user by email
        DB-->>S: user row (or none)
        S->>S: compare password with password_hash
        alt correct email and password
            S->>DB: delete login_lockouts row for this IP (count starts over)
            S->>S: generate random token, hash it
            S->>DB: insert session (token_hash, expires_at = now + 7 days)
            DB-->>S: ok
            S-->>B: 200 OK + Set-Cookie (token, httpOnly, Secure)
            B-->>User: back to previous page, header shows Account menu
        else wrong password or no account
            S->>DB: count the failure for this IP (start a new 15-minute window if the last one is over)
            opt this is the 5th failure in the window
                S->>DB: set locked_until = now + 15 minutes, reset the count
            end
            S-->>B: 401 "Email or password is incorrect"
            B-->>User: shows error, stays logged out
        end
    end
```

**Error cases:**

- Wrong password or unknown email → same 401 message, so the form doesn't reveal which emails have accounts (AC-3.2).
- Missing or badly formatted email/password → 400, rejected before any database query (NFR-7).
- 5 failed logins from one IP address within 15 minutes, for any emails → the 5th still gets the normal 401; every login attempt from that IP for the next 15 minutes gets 429 "Too many attempts. Try again in 15 minutes.", even with the correct password (NFR-3).

**Security notes:**

- The password travels only over HTTPS and is checked against the bcrypt/argon2 hash; it's never stored or logged.
- Only the token's hash is stored in `sessions`; the raw token lives only in an httpOnly, Secure cookie (NFR-6).
- The lock is per IP address, not per account, so someone who knows your email can't lock you out; only their own IP gets blocked.
- Unknown emails count as failures too, so one IP can't try many emails without being locked, and the 429 doesn't reveal whether an email has an account.
- While locked, the password isn't checked at all, so guessing during the lock teaches an attacker nothing, and attempts during the lock don't extend it.
- Trade-offs: an attacker using many IP addresses gets 5 guesses per IP, and people sharing one IP (an office or school network) share one lock. Both are listed as known v2 limitations in the requirements (section 7).
- The IP comes from Express's `req.ip`. Behind a load balancer or proxy, set `trust proxy` so it's the visitor's IP, not the proxy's; otherwise every visitor shares one lock.
- A successful password reset clears the lock for the IP that submits the new password (see Reset password).

---

## Flow: Log out

**Covers:** US-3 · **Tests:** TC-3.6, TC-3.7

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    User->>B: clicks Log out (in Account menu)
    B->>S: POST /api/logout (session cookie)
    S->>S: hash token from cookie
    S->>DB: delete session where token_hash matches
    DB-->>S: deleted (users row untouched)
    S-->>B: 200 OK + clear session cookie
    B-->>User: homepage as guest, header shows "Log in"
```

**Error cases:**

- No cookie or session already expired → still respond 200 and clear the cookie; the user ends up logged out either way.

**Security notes:**

- Only this device's session row is deleted; other devices stay logged in (use Log out of all devices for those).
- The session is deleted on the server, not just the cookie in the browser, so a copied cookie stops working too.

---

## Flow: Log out of all devices

**Covers:** US-5 · **Tests:** TC-5.1, TC-5.2, SC-1

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    User->>B: clicks "Log out of all devices"
    B->>S: POST /api/logout-all (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session where token_hash matches
    DB-->>S: session (user_id), or none
    alt session found
        S->>DB: delete all sessions where user_id matches
        DB-->>S: deleted (users row untouched)
        S-->>B: 200 OK + clear session cookie
        B-->>User: homepage as guest, header shows "Log in"
    else no session (expired or missing)
        S-->>B: 401 not logged in
        B-->>User: redirected to login page (AC-5.2)
    end
```

**Error cases:**

- No valid session → 401 and redirect to login; nothing is deleted (AC-5.2).

**Security notes:**

- The `user_id` comes from the session the server looked up, never from the request, so nobody can log out someone else's devices.

---

## Flow: Verify email

**Covers:** US-2 · **Tests:** TC-2.1 to TC-2.3, NT-5

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    E-->>User: email with verification link (sent during Create account)
    User->>B: clicks link (opens /verify-email?token=...)
    B->>S: POST /api/verify-email {token}
    S->>S: hash token from the link
    S->>DB: find auth_token where token_hash matches and purpose = verify_email
    DB-->>S: token row (user_id, expires_at, used_at), or none
    S->>S: check row exists, not expired, not used
    alt link valid
        S->>DB: set users.email_verified = true, set token used_at = now()
        DB-->>S: ok
        S-->>B: 200 OK
        B-->>User: "Your email is verified" (AC-2.1)
    else expired, already used, or not found
        S-->>B: 400 "This link is no longer valid"
        B-->>User: shows message + "Send a new link" button (AC-2.2)
    end
```

**Error cases:**

- Link expired (older than 1 hour), already used, or not found → the same "This link is no longer valid" message with a "Send a new link" button (AC-2.2).
- "Not found" usually means the link was cut off or mistyped when copied, or it was replaced by a newer link.
- If the email never arrives (spam folder, typo in the address at sign up), the user never reaches this flow; they use "Send a new link" from their account instead.

**Security notes:**

- Only the token's hash is stored, so a leaked database can't be used to verify emails.
- The token works once (`used_at`) and for 1 hour (`expires_at`), and only for `purpose = verify_email`, so a password reset link can't be used here.
- All three failures show the same message, so the response doesn't reveal whether a token exists.
- The link opens a page that sends a POST, so email scanners that open links automatically don't use up the token.
- Verifying doesn't log the user in; the link only proves they own the email.

---

## Flow: Send a new verification link

**Covers:** US-2, NFR-24 · **Tests:** TC-2.6 to TC-2.9, SC-1

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    User->>B: clicks "Send a new link" (verify page, account banner, or the place order message)
    B->>S: POST /api/resend-verification (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session → user (id, email, email_verified)
    DB-->>S: user, or none
    alt no session
        S-->>B: 401 not logged in
        B-->>User: redirected to login page, then back to try again
    else email already verified
        S-->>B: 400 "Your email is already verified"
        B-->>User: shows message
    else not verified
        S->>DB: find newest verify_email token for this user
        DB-->>S: token row (created_at), or none
        alt newest link sent less than 1 minute ago
            S-->>B: 429 "Please wait a minute before asking for another link"
            B-->>User: shows message
        else OK to send
            S->>DB: set used_at = now() on this user's unused verify_email tokens (old links stop working)
            S->>S: generate verification token, hash it
            S->>DB: insert auth_token (purpose = verify_email, expires in 1 hour)
            DB-->>S: ok
            S->>E: send verification link to the user's email
            E-->>S: accepted
            S-->>B: 200 OK
            B-->>User: "We've sent a new link to your email"
        end
    end
```

**Error cases:**

- Not logged in → 401; the user logs in and clicks again. Users are logged in right after sign up, so this is rare.
- Already verified → 400 "Your email is already verified".
- Asked again within a minute → 429 and no email, so the button can't be used to flood an inbox.
- Email service fails → logged; the user can try again after a minute (NFR-24).

**Security notes:**

- The email address comes from the session, never from the request, so nobody can send links to someone else's inbox.
- Sending a new link cancels the older ones (their `used_at` is set), so only the newest link works.
- The 1-minute limit uses `auth_tokens.created_at`; no extra table is needed.

---

## Flow: Reset password

**Covers:** US-4 · **Tests:** TC-4.1 to TC-4.8, NT-4, NT-5

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    Note over User,E: Part 1: request a reset link
    User->>B: clicks "Forgot password?" on the login page, enters email, submits
    B->>S: POST /api/forgot-password {email}
    S->>DB: find user by email
    DB-->>S: user row (or none)
    opt user exists
        S->>S: generate reset token, hash it
        S->>DB: insert auth_token (purpose = reset_password, expires in 1 hour)
        DB-->>S: ok
        S->>E: send reset link to email
        E-->>S: accepted
    end
    S-->>B: 200 OK
    B-->>User: "If an account exists, we've sent a reset link" (AC-4.1)

    Note over User,E: Part 2: use the link
    E-->>User: email with reset link
    User->>B: clicks link (opens /reset-password?token=...)
    User->>B: types new password
    B->>B: check password rules (instant feedback)
    B->>S: POST /api/reset-password {token, new_password}
    S->>S: hash token from the link
    S->>DB: find auth_token where token_hash matches and purpose = reset_password
    DB-->>S: token row (user_id, expires_at, used_at), or none
    S->>S: check row exists, not expired, not used
    alt expired, already used, or not found
        S-->>B: 400 "This link is no longer valid"
        B-->>User: shows message + "Request a new link" button (AC-4.3)
    else link valid
        S->>DB: get the user's current password_hash
        DB-->>S: password_hash
        S->>S: re-check password rules, compare new password with current hash
        alt under 8 characters or same as current password
            S-->>B: 400 + which rule failed
            B-->>User: error next to the password field (AC-4.4)
        else new password valid
            S->>S: hash new password
            S->>DB: update password_hash, set token used_at = now(), delete all sessions for user
            S->>DB: delete login_lockouts row for the request's IP address (clears the login lock)
            DB-->>S: ok
            S-->>B: 200 OK
            B-->>User: "Password changed", redirected to login page (AC-4.2)
        end
    end
```

**Error cases:**

- Email has no account → same message as when it does, and no email is sent (AC-4.1).
- Link expired (older than 1 hour), already used, or not found → "This link is no longer valid" with a button to request a new one (AC-4.3).
- New password under 8 characters or the same as the current one → error next to the field; the token is not used up, so the user can try again with the same link (AC-4.4).

**Security notes:**

- The "Forgot password" response is the same whether or not the email has an account, so the form can't be used to find out who has an account.
- Reset links last 1 hour, the same as verify and change email links (NFR-17), because whoever has one can take over the account.
- The token only works for `purpose = reset_password`, so a verify email link can't reset a password.
- A successful reset deletes every session for the user, so anyone who was logged in with the old password is logged out everywhere.
- A successful reset also clears the login lock (NFR-3) for the IP that submitted it, so a shopper locked out after forgetting their password can log in right away. This is safe because a reset needs the emailed link.
- The browser's password check is only for quick feedback; the server re-checks the rules.
- Only the current password is compared (bcrypt can check one hash at a time); blocking all past passwords would need a password history table, which isn't in the schema.


---

## Flow: Cancel order

**Covers:** US-9 · **Tests:** TC-9.1 to TC-9.7, SC-2

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    User->>B: clicks "Cancel order" on the Orders page, confirms
    B->>S: POST /api/orders/:id/cancel (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session where token_hash matches
    DB-->>S: session (user_id), or none
    S->>DB: find order where id matches AND user_id matches, with its items' status
    DB-->>S: order + item statuses, or none
    alt no session
        S-->>B: 401 not logged in
        B-->>User: redirected to login page
    else order not found or not this user's
        S-->>B: 404 "Order not found"
        B-->>User: shows error
    else any item already shipped or delivered
        S-->>B: 409 "This order has already shipped"
        B-->>User: shows message, cancel option removed (AC-9.3)
    else all items still preparing
        S->>DB: set status = cancelled where order_id matches AND status = preparing
        DB-->>S: ok
        S-->>B: 200 OK
        B-->>User: order shows as Cancelled (AC-9.1)
        opt cancellation email (AC-9.4, Could)
            S->>E: send cancellation confirmation with order ID
            E-->>S: accepted
            E-->>User: email "Your order was cancelled"
        end
    end
```

**Error cases:**

- Not logged in or session expired → 401, redirected to login.
- Order doesn't exist or belongs to someone else → 404 "Order not found" (same response for both).
- Any item already shipped or delivered → 409 "This order has already shipped" (AC-9.3). The Orders page also hides the cancel option for shipped orders (AC-9.2).
- Order already cancelled → 409 "This order is already cancelled."

**Security notes:**

- The user comes from the session, and the order is only found if `orders.user_id` matches, so nobody can cancel someone else's order by changing the ID in the request.
- Someone else's order gets 404, not 403, so the response doesn't confirm that the order exists.
- The server re-checks status at the moment it cancels (`AND status = preparing`), so an out-of-date page can't cancel an order that just shipped (NFR-25).
- Order IDs are UUIDs, so they're hard to guess, but the ownership check is what actually protects them. IDs aren't secrets and aren't hashed.

---

## Flow: Change email

**Covers:** US-13 · **Tests:** TC-13.1 to TC-13.5, NT-5

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    Note over User,E: Part 1: request the change (logged in, from Settings)
    User->>B: in Settings, enters new email + current password, submits
    B->>B: check email format (instant feedback)
    B->>S: POST /api/account/change-email {new_email, current_password} (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session → user (id, email, password_hash)
    DB-->>S: user, or none
    S->>S: check email format, compare current password with password_hash
    S->>DB: find any user with new_email
    DB-->>S: user row, or none
    alt no session
        S-->>B: 401 not logged in
        B-->>User: redirected to login page
    else bad email format or wrong current password
        S-->>B: 400 + which check failed
        B-->>User: error next to that field
    else new email already used by another account
        S-->>B: 409 "This email is already in use"
        B-->>User: shows error, nothing changes (AC-13.3)
    else all checks pass
        S->>S: generate token, hash it
        S->>DB: insert auth_token (purpose = change_email, new_email, expires in 1 hour)
        DB-->>S: ok
        S->>E: send confirmation link to the NEW email
        E-->>S: accepted
        S-->>B: 200 OK
        B-->>User: "Check your new email. Your login email won't change until you click the link." (AC-13.1)
    end

    Note over User,E: Part 2: confirm from the new inbox (no session needed)
    E-->>User: email to the new address with confirmation link
    User->>B: clicks link (opens /confirm-email-change?token=...)
    B->>S: POST /api/confirm-email-change {token}
    S->>S: hash token from the link
    S->>DB: find auth_token where token_hash matches and purpose = change_email
    DB-->>S: token row (user_id, new_email, expires_at, used_at), or none
    S->>S: check row exists, not expired, not used
    alt expired, already used, or not found
        S-->>B: 400 "This link is no longer valid"
        B-->>User: shows message, can request again from Settings
    else link valid
        S->>DB: set users.email = new_email, email_verified = true, token used_at = now()
        DB-->>S: ok (old email returned for the notice)
        S->>E: send "Your email was changed" notice to the OLD email
        E-->>S: accepted
        S-->>B: 200 OK
        B-->>User: "Your email has been changed. Log in with it from now on." (AC-13.2)
    end
```

**Error cases:**

- Not logged in → 401, redirected to login (Part 1 needs a session; Part 2 doesn't).
- Bad email format or wrong current password → 400, error next to the field; nothing is sent.
- New email already used by another account → 409 "This email is already in use" (AC-13.3).
- Link expired (older than 1 hour), already used, or not found → "This link is no longer valid"; the user starts again from Settings.
- Someone else signs up with the new email between Part 1 and Part 2 → the `UNIQUE` constraint on `users.email` rejects the update, and the user sees "This email is already in use."

**Security notes:**

- Part 1 requires the current password, so someone using an unlocked, logged-in device can't change the email and take over the account.
- The link goes to the NEW email, which proves the user owns it before anything changes; the login email stays the same until then (AC-13.1).
- The token only works for `purpose = change_email`, and the new address waits in `auth_tokens.new_email`, not in `users`, until it's confirmed.
- A notice goes to the OLD email after the change, so if someone else made the change, the real owner finds out.
- Only the token's hash is stored; the link works once (`used_at`) and for 1 hour (`expires_at`).

---

## Flow: Change password

**Covers:** US-12 · **Tests:** TC-12.1 to TC-12.6

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    User->>B: in Settings, enters current password + new password, submits
    B->>B: check new password rules (instant feedback)
    B->>S: POST /api/account/change-password {current_password, new_password} (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session → session id + user (email, password_hash)
    DB-->>S: session + user, or none
    S->>S: compare current password with password_hash, check new password rules
    alt no session
        S-->>B: 401 not logged in
        B-->>User: redirected to login page
    else wrong current password
        S-->>B: 400 "Current password is incorrect"
        B-->>User: error next to the current password field (AC-12.2)
    else new password under 8 characters or same as current
        S-->>B: 400 + the password rules
        B-->>User: error next to the new password field (AC-12.3, AC-12.4)
    else all checks pass
        S->>S: hash new password
        S->>DB: update password_hash, delete sessions where user_id matches AND id is not this session
        DB-->>S: ok
        S->>E: send "Your password was changed" notice to the user's email
        E-->>S: accepted
        S-->>B: 200 OK
        B-->>User: "Password changed", still logged in here, other devices logged out (AC-12.1)
    end
```

**Error cases:**

- Not logged in or session expired → 401, redirected to login.
- Wrong current password → "Current password is incorrect"; nothing changes (AC-12.2).
- New password under 8 characters or the same as the current one → password rules shown; nothing changes (AC-12.3, AC-12.4).

**Security notes:**

- Requires the current password even though the user is logged in, so someone using an unlocked device can't change it.
- Every other session for the user is deleted, so anyone logged in elsewhere with the old password is logged out; this device's session is kept so the user isn't kicked out (AC-12.1).
- A notice goes to the user's email, so if someone else changed the password, the real owner finds out and can use Forgot password.
- No email link is needed: being logged in plus knowing the current password is enough proof. Forgot password uses a link because the user knows neither.
- The browser's password check is only for quick feedback; the server re-checks the rules.

---

## Flow: Cart (add an item, and merge a guest cart on login)

**Covers:** US-6, US-7 · **Tests:** TC-6.2, TC-6.5, TC-6.6, TC-6.12 to TC-6.14, TC-7.1 to TC-7.3, SC-2, SC-6

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    Note over User,DB: Part 1: add to cart
    User->>B: picks a quantity, clicks "Add to Cart"
    alt guest (not logged in)
        B->>B: save the item in the browser's guest cart (localStorage)
        B-->>User: header cart count goes up
    else logged in
        B->>S: POST /api/cart-items {productId, quantity} (session cookie)
        S->>S: hash token from cookie
        S->>DB: find session → user_id
        S->>S: check the product exists and quantity is a whole number above 0
        S->>DB: insert cart_item, or add to its quantity if the product is already in the cart
        DB-->>S: ok
        S-->>B: 200 OK
        B-->>User: header cart count goes up
    end

    Note over User,DB: Part 2: guest logs in or signs up with items in the guest cart
    B->>S: POST /api/login or /api/signup (see those flows)
    S-->>B: 200 or 201 + session cookie
    opt guest cart is not empty
        B->>S: POST /api/cart-items/merge {items: [{productId, quantity, deliveryOptionId}]} (session cookie)
        S->>S: check every product exists and every quantity is above 0
        alt any item invalid
            S-->>B: 400 + which item
            B-->>User: shows message; guest cart kept so nothing is lost
        else all valid
            S->>DB: BEGIN; for each item: insert, or add the quantities if already in the account cart; COMMIT
            DB-->>S: ok
            S-->>B: 200 + the merged cart
            B->>B: clear the guest cart from localStorage
            B-->>User: checkout shows the merged cart (AC-6.1)
        end
    end
```

**Error cases:**

- Product doesn't exist or quantity isn't a whole number above 0 → 400; nothing is saved.
- Merge fails halfway → the transaction rolls back, and the guest cart stays in the browser, so the user can try again.
- Session expired while shopping → 401; the item stays in the browser as a guest cart until they log in again.

**Security notes:**

- The cart only holds product IDs and quantities; prices always come from the database at checkout, so editing the guest cart can't lower a price.
- The `user_id` comes from the session, never from the request, so nobody can add to someone else's cart.
- The merge runs in one transaction, so it either adds every item or none.
- `UNIQUE (user_id, product_id)` on `cart_items` means a product can only have one row per user; adding it again raises the quantity.

---

## Flow: Place order

**Covers:** US-6, US-7, US-8 (and AC-2.3) · **Tests:** TC-2.4, TC-6.4 to TC-6.11, TC-7.4, TC-8.1, TC-8.2

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)
    participant E as Email service (e.g. AWS SES)

    User->>B: picks a shipping address, clicks "Place your order"
    B->>B: disable the button (stops a double click placing two orders)
    B->>S: POST /api/orders {address_id} (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session → user (id, email, email_verified)
    DB-->>S: user, or none
    alt no session (guest or expired)
        S-->>B: 401 not logged in
        B-->>User: asked to log in or sign up, cart items kept (AC-6.1)
    else email not verified
        S-->>B: 403 "Please verify your email first"
        B-->>User: shows message + "Send a new link", no order placed (AC-2.3)
    else logged in and verified
        S->>DB: find cart_items where user_id matches, with product prices and delivery options
        DB-->>S: cart rows, or none
        S->>DB: find address where id matches AND user_id matches
        DB-->>S: address, or none
        alt cart is empty
            S-->>B: 400 "Your cart is empty"
            B-->>User: shows message
        else address missing or not this user's
            S-->>B: 400 "Choose a shipping address"
            B-->>User: asked to pick or add an address
        else ready to order
            S->>S: calculate total and delivery dates from database prices
            S->>DB: BEGIN transaction
            S->>DB: insert order (user_id, total_cents, ship_* copied from the address)
            DB-->>S: new order id
            S->>DB: insert order_items, one per cart row (product, quantity, price_cents, delivery option, estimated_delivery, status = preparing)
            S->>DB: delete cart_items where user_id matches
            S->>DB: COMMIT
            DB-->>S: ok (all three writes saved together)
            S-->>B: 201 Created (order id)
            B-->>User: Orders page shows the new order, cart is empty (AC-6.2, AC-7.2)
            opt confirmation email (US-8)
                S->>E: send confirmation (order id, items, total, link to Orders page)
                E-->>S: accepted
                E-->>User: confirmation email (AC-8.1)
            end
        end
    end
```

**Error cases:**

- Guest or expired session → 401; asked to log in or sign up, and the cart items are kept (AC-6.1).
- Email not verified → 403 "Please verify your email first"; no order is placed (AC-2.3).
- Cart is empty → 400 "Your cart is empty".
- Address missing or belongs to someone else → 400 "Choose a shipping address".
- Any write in the transaction fails → everything rolls back: no order, no order items, and the cart is untouched.
- Confirmation email fails → the order still stands and appears on the Orders page (AC-8.2).
- A product was removed from the store while in the cart → 400 asking the user to remove it (rare).
- Double click on "Place your order" → the button is disabled after the first click, so only one order is created.

**Security notes:**

- The user comes from the session, never from the request body.
- Prices and the total are calculated on the server from the `products` and `delivery_options` tables, never taken from the browser, so nobody can edit the request to pay less.
- The address is only used if `addresses.user_id` matches, so nobody can ship to (or read) someone else's saved address by changing `address_id`.
- The three writes (order, order items, empty cart) run in one transaction, so a crash halfway can't leave an order with no items or an emptied cart with no order.
- The shipping address and prices are copied into the order, so later changes to the saved address or the product's price don't change past orders.

---

## Flow: Delete account

**Covers:** US-15, NFR-19, NFR-21 · **Tests:** TC-15.1 to TC-15.5, SC-1

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    User->>B: in Settings, clicks "Delete account"
    B-->>User: confirmation: "This can't be undone", asks for password (AC-15.3)
    User->>B: enters password, confirms
    B->>S: POST /api/account/delete {password} (session cookie)
    S->>S: hash token from cookie
    S->>DB: find session → user (id, password_hash)
    DB-->>S: user, or none
    alt no session
        S-->>B: 401 not logged in
        B-->>User: redirected to login page
    else wrong password
        S-->>B: 400 "Password is incorrect"
        B-->>User: error next to the password field (AC-15.2)
    else password correct
        S->>DB: any order_items for this user's orders with status preparing or shipped?
        DB-->>S: count
        alt orders still on the way
            S-->>B: 409 "You have orders that haven't been delivered yet..."
            B-->>User: shows message, account kept (AC-15.4)
        else nothing on the way
            S->>DB: delete user (ON DELETE CASCADE removes cart, orders, addresses, sessions, tokens)
            DB-->>S: ok
            S-->>B: 200 OK + clear session cookie
            B-->>User: logged out, homepage as a guest (AC-15.1)
        end
    end
```

**Error cases:**

- Not logged in or session expired → 401, redirected to login.
- Wrong password → 400 "Password is incorrect"; nothing is deleted (AC-15.2).
- Any item still preparing or shipped → 409 with the "orders that haven't been delivered yet" message (AC-15.4).

**Security notes:**

- Requires the password even though the user is logged in, so someone using an unlocked device can't delete the account (NFR-19).
- One `DELETE` on `users` removes everything through `ON DELETE CASCADE`, so no personal data is left behind (NFR-21).
- Deleting the `sessions` rows logs the account out on every device, not just this one.
