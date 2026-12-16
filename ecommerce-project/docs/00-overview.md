# Overview: E-commerce App v2
_Last updated: 2026-12-16_

<!--
The first page anyone reads. One page: what the app is, how the parts fit together,
and where to find the details. Details live in 01–07; this page links to them.
-->

## What this is
<!-- 2–3 sentences: what the app does, who it's for, and what v2 adds over v1. -->
A demo online store. Shoppers browse products, add them to a cart, place orders and track each item's delivery. Guests can browse and fill a cart, but need an account to place an order.

It's a portfolio project: the products and orders are made up, and no real money or shipping is involved.

v1 kept the cart and orders only in the browser. v2 adds:
- **Accounts:** sign up, verify email, log in and out, reset a forgotten password by email link. The cart and orders follow the shopper to any device.
- **Profile:** name, phone and saved shipping addresses.
- **Settings:** change password or email, light/dark mode, delete account, log out of all devices.
- **Orders:** cancel an order before it ships, and get a confirmation email.


## Architecture

<!--
One box per part that runs separately, one arrow per way they talk.
Label each arrow with what goes over it (HTTPS + JSON, SQL, an API call…).
Replace each "TBD" once hosting, database location and email service are decided (01 §8).
Mermaid flowchart: A -->|"label"| B is a solid arrow, A -.->|"label"| B a dotted one.
-->

```mermaid
flowchart LR
    User([Shopper])
    Browser["Browser<br/>React + TypeScript"]
    Server["API server<br/>Express + TypeScript<br/>hosted on: AWS, TBD"]
    DB[("PostgreSQL<br/>hosted on: TBD")]
    Email["Email service<br/>TBD: SES or Resend"]
    Shared["shared/<br/>Zod schemas"]

    User -->|"clicks, types"| Browser
    Browser -->|"HTTPS: page files, images<br/>and JSON API calls + session cookie"| Server
    Server -->|"parameterized SQL (pg)"| DB
    Server -->|"API call: send this email"| Email
    Email -->|"verification, reset,<br/>order emails"| User
    Shared -.->|"imported when built"| Browser
    Shared -.->|"imported when built"| Server
```

**Notes on the diagram**
<!-- Anything the boxes don't show: where HTTPS ends, what runs in the browser vs. the server, why shared/ isn't a running part. -->
- **Solid arrows** are requests while the app runs; each one starts where the work starts (the server asks the database, never the other way round). Every arrow also carries an answer back, which isn't drawn.
- **One server, two jobs:** the Express server sends the built React app (HTML, JavaScript, CSS) and product images to the browser, and answers the JSON API calls. That's how v1 is deployed on Elastic Beanstalk too.
- **In the browser:** React runs entirely here. The guest cart and a guest's theme are kept in `localStorage`, so they never reach the server until the guest logs in.
- **The browser never talks to the database or the email service.** Everything goes through the server, which checks the session and the request first (NFR-6, NFR-7).
- **`shared/` doesn't run on its own** (dotted arrows): its schemas are copied into both the frontend and the backend when they're built, so both check data with the same rules (NFR-26).
- **HTTPS** covers the browser ↔ server arrow (NFR-5). Where exactly it's set up (on the server or in front of it) depends on the hosting decision.
- **TBD boxes** get filled in once hosting, database location and email service are decided (see Open decisions).

## Tech stack
<!-- One row per layer: what you chose, and a few words on why. Link the ADR when there is one. -->
| Layer | Choice | Why |
|---|---|---|
| Frontend | React + TypeScript (HTML and CSS), built with Vite | v1 was already React; TypeScript catches mistakes before users do (06) |
| Backend | Node.js + Express + TypeScript | v1's API was already Express, and it's the same language as the frontend |
| Database | PostgreSQL | The data is related (users, carts, orders), and the database itself enforces rules like one account per email (03) |
| Database access | `pg` with parameterized SQL, no ORM | Writing the SQL directly is how I learn it; parameters prevent SQL injection (NFR-7, 03 Decisions) |
| Validation and shared types | Zod schemas in `shared/` | Each data shape is defined once, for both sides, and checked while the app runs (NFR-26, 06) |
| Auth (login, sessions) | My own: hashed passwords (bcrypt or argon2) and session tokens in httpOnly cookies | To learn how login works; meets NFR-1 and NFR-6 |
| Email | TBD: Amazon SES or Resend | Open question in 01 §8 |
| Hosting | AWS; which services is TBD | Fixed in 01; where PostgreSQL runs is an open question in 01 §8 |
| Testing | Vitest, React Testing Library, Supertest, Playwright | Unit, integration and end-to-end tests (05) |
| CI | GitHub Actions | Type check, lint and all tests on every push and pull request (05) |

## Main user journey
<!-- What a shopper does across the whole site, in order. Details and failure cases are in 02-user-stories.md. -->
1. **Arrive as a guest** on the homepage. Guests can browse, search and add to the cart.
2. **Sign up** with name, email and password, then click the link emailed to verify the address (needed before ordering). A returning shopper **logs in** with email and password instead. Either way, any guest cart is merged into the account cart.
3. **Add to cart:** pick a quantity (1–10 from the list, or "10+" to type 11–999) and click Add to Cart. The cart count in the header goes up.
4. **Check out:** the cart icon opens the checkout page. Change quantities, remove items, pick a delivery option and a saved address, then click "Place your order". (A guest is asked to log in or sign up here.) A confirmation email is sent.
5. **Orders page:** see past orders, cancel one while it's still preparing, or add an item to the cart again.
6. **Track a package:** see an item's delivery date and a progress bar (preparing → shipped → delivered).
7. **Profile:** edit name and phone, and add, edit or delete shipping addresses.
8. **Settings:** change password or email, switch light/dark mode, log out of all devices, or delete the account.
9. **Log out:** back to the homepage as a guest.

Things that happen along the way:
- Changing email and resetting a forgotten password also work through an emailed link. Links work once and expire after 1 hour.
- A session lasts 7 days, then the shopper logs in again.
- The cart, orders and settings are saved to the account, so the shopper sees the same things on any device.

## One request, end to end
<!--
One everyday action, from the click to the database and back. It shows how the boxes above work together.
The full flows are in 04-sequence-diagrams.md.
-->
A logged-in shopper clicks **Add to Cart** (the full flow is "Cart" in 04-sequence-diagrams.md):
1. **Browser:** React sends `POST /api/cart-items` with `{ productId, quantity }` as JSON over HTTPS. The browser attaches the session cookie by itself.
2. **Server, who is this?** Express hashes the token from the cookie and looks up the session in PostgreSQL to find the user. No valid session → 401.
3. **Server, is the request valid?** The `addToCartSchema` from `shared/` checks the body. Bad or missing fields → 400 naming each one.
4. **Database:** a parameterized SQL query adds the product to the user's cart, or raises its quantity if it's already there (`INSERT … ON CONFLICT … DO UPDATE`).
5. **Back to the browser:** the server answers 200. React reloads the cart through `getJson`, which checks the response against `cartItemSchema`, and the header's cart count goes up.

For a guest, none of this reaches the server: the item is saved in the browser (`localStorage`) and merged into the account cart when they log in.

## Repo layout
<!-- The main folders and key files, and what kind of thing lives in each. Not every file: that goes out of date fast. -->
```
Ecommerce/
├── package.json             # planned (06): npm workspace root, so both apps can import shared/
├── README.md                # project summary and live site link
├── ecommerce-project/       # frontend: React + TypeScript, built with Vite
│   ├── src/
│   │   ├── main.tsx, App.tsx    # app entry point and page routes
│   │   ├── components/          # parts used on many pages (Header)
│   │   ├── pages/               # one folder per page: home, checkout, orders, tracking (v2 adds login, profile, settings…)
│   │   └── util/                # small helpers (formatMoney, search; v2 adds the getJson API helper)
│   ├── docs/                # planning docs 00–07 (Markdown + Mermaid diagrams)
│   ├── public/              # static files served as they are
│   └── vite.config.ts, vitest.config.js, tsconfig*.json   # build, test and TypeScript settings
├── ecommerce-backend/       # backend: Express API (JavaScript now, TypeScript in v2)
│   ├── server.js            # starts the server and connects the routes
│   ├── routes/              # one file per API area: products, cart items, orders, …
│   ├── models/, defaultData/, backend/   # v1 Sequelize models, SQLite and starting data; replaced by pg + a seed script in v2
│   └── images/              # product images
├── shared/                  # planned (06): Zod schemas used by BOTH frontend and backend
│   └── schemas/
└── ecommerce-project-js/    # the v1 frontend in plain JavaScript, kept for reference (not changed in v2)
```
Tests sit next to the code they test (`Product.test.tsx` beside `Product.tsx`).

## Docs, in reading order
| Doc | Read it for |
|---|---|
| [01 Requirements](01-requirements.md) | What v2 does and doesn't include: scope, functional (FR) and non-functional (NFR) requirements, constraints, open questions |
| [02 User stories](02-user-stories.md) | Each feature from the shopper's side (US), with acceptance criteria (AC) that say when it works |
| [03 Database schema](03-database-schema.md) | The PostgreSQL tables, how they connect (ER diagram), and the decisions behind them |
| [04 Sequence diagrams](04-sequence-diagrams.md) | Step by step, what the browser, server, database and email service do in each multi-step flow (sign up, log in, place order…) |
| [05 Test plan](05-test-plan.md) | How every acceptance criterion and NFR is tested (TC, SC, NT IDs), with which tools, and when v2 testing is done |
| [06 TypeScript migration](06-typescript-migration.md) | How the JavaScript code is converted to TypeScript: order of steps, shared Zod schemas, risks and rollback |
| [07 Feature spec template](07-feature-spec-TEMPLATE.md) | A one-page template, copied once per feature just before building it |

## Open decisions
<!-- Decisions this page depends on that aren't made yet. Link 01 §8 instead of repeating it; remove each one once it's decided (and point to its ADR). -->
The full list is in [01 §8 Open questions](01-requirements.md#8-open-questions). The ones that affect this page:
- **Hosting:** which AWS services run the app. v1 runs on Elastic Beanstalk (see README).
- **Where PostgreSQL runs:** Amazon RDS, or a free hosted option.
- **Email service:** Amazon SES or Resend.

Also open, but not shown on this page: how an order moves from "preparing" to "shipped" in a demo with no real shipping (needed for Cancel order, US-9).

01 §8 still lists "build login myself or use a library?", but every doc already assumes my own bcrypt + sessions, so it only needs marking as decided.
