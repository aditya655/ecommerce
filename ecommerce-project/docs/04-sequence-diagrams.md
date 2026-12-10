# Sequence Diagrams: Ecommerce App v2

_Last updated: 2026-12-09 _

<!--
Only draw flows where several parts talk to each other and the order matters
(login, logout, saving profile/settings). Simple UI-only features don't need one.
Mermaid:  ->> request,  -->> response,  alt/else = success vs. failure.

-->

## Flow: Create account

**Covers:** US-1, US-2 · **Tests:** TC-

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
            S->>DB: insert auth_token (purpose = verify_email, expires in 24 hours)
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

**Covers:** US-3 · **Tests:** TC-

```mermaid
sequenceDiagram
    actor User
    participant B as Browser (React)
    participant S as Server (Express)
    participant DB as Database (PostgreSQL)

    User->>B: enters email + password, clicks Log in
    B->>S: POST /api/login {email, password}
    S->>DB: find user by email
    DB-->>S: user row (or none)
    S->>S: compare password with password_hash
    alt correct email and password
        S->>S: generate random token, hash it
        S->>DB: insert session (token_hash, expires_at = now + 7 days)
        DB-->>S: ok
        S-->>B: 200 OK + Set-Cookie (token, httpOnly, Secure)
        B-->>User: back to previous page, header shows Account menu
    else wrong password or no account
        S-->>B: 401 "Email or password is incorrect"
        B-->>User: shows error, stays logged out
    end
```

**Error cases:**

- Wrong password or unknown email → same 401 message, so the form doesn't reveal which emails have accounts (AC-3.2).
- Missing or badly formatted email/password → 400, rejected before any database query (NFR-7).

**Security notes:**

- The password travels only over HTTPS and is checked against the bcrypt/argon2 hash; it's never stored or logged.
- Only the token's hash is stored in `sessions`; the raw token lives only in an httpOnly, Secure cookie (NFR-6).

---

## Flow: Log out

**Covers:** US-3 · **Tests:** TC-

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

**Covers:** US-5 · **Tests:** TC-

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

**Covers:** US-2 · **Tests:** TC-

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

- Link expired (older than 24 hours), already used, or not found → the same "This link is no longer valid" message with a "Send a new link" button (AC-2.2).
- "Not found" usually means the link was cut off or mistyped when copied, or it was replaced by a newer link.
- If the email never arrives (spam folder, typo in the address at sign up), the user never reaches this flow; they use "Send a new link" from their account instead.

**Security notes:**

- Only the token's hash is stored, so a leaked database can't be used to verify emails.
- The token works once (`used_at`) and for 24 hours (`expires_at`), and only for `purpose = verify_email`, so a password reset link can't be used here.
- All three failures show the same message, so the response doesn't reveal whether a token exists.
- The link opens a page that sends a POST, so email scanners that open links automatically don't use up the token.
- Verifying doesn't log the user in; the link only proves they own the email.

---

## Flow: Reset password

**Covers:** US-4 · **Tests:** TC-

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
- Reset links last 1 hour, not 24 like verify links, because whoever has one can take over the account.
- The token only works for `purpose = reset_password`, so a verify email link can't reset a password.
- A successful reset deletes every session for the user, so anyone who was logged in with the old password is logged out everywhere.
- The browser's password check is only for quick feedback; the server re-checks the rules.
- Only the current password is compared (bcrypt can check one hash at a time); blocking all past passwords would need a password history table, which isn't in the schema.
