# ADR-003: Build login and sessions myself, with proven libraries for the crypto
Status: Accepted · Date: 2026-12-17

## Context
- v2 adds accounts: sign up, log in and out, email verification, password reset, change email and password, log out of all devices, and a per-IP login lock (US-1 to US-5, US-12, US-13, NFR-1 to NFR-6, NFR-17 to NFR-20).
- The docs were already designed around my own sessions: the `sessions` and `auth_tokens` tables (03) and the login flows (04).
- This is a learning project: understanding how login actually works is part of the point, and a common interview topic.

## Decision
- I write the login, session and token logic myself, following the OWASP cheat sheets on authentication, session management and password storage.
- I never write my own cryptography. Passwords are hashed with **bcrypt or argon2** (a well-known library), and tokens come from Node's **`crypto.randomBytes`**.
- Sessions are random tokens in **secure, httpOnly cookies**. The database stores only a hash of each token (03 Decisions), and sessions expire after 7 days (NFR-6).

## Alternatives considered
- **A library such as Passport or Auth.js:** less code, but much of the logic is hidden, and my docs would need reworking around its design.
- **A hosted service such as Amazon Cognito, Auth0 or Clerk:** the safest and the most common at work, but I'd learn the service, not how login works, and most of my flows would change.

## Consequences
- Security depends on my own code, so the security tests in 05 (SC-1 to SC-4, NT-1 to NT-7) matter even more, and must all pass before release.
- More code to write in v2 than with a library.
- Having built it myself, I'll understand what a library or a hosted service does for me when I use one at work. Moving to Cognito could be revisited in a later version.
