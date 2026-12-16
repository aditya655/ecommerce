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
The boxes are below; add the arrows and replace each "?".
Hosting isn't decided yet (01 §8): write "TBD" for now and come back to it.
Mermaid flowchart: A --> B, or A -- "label" --> B.
-->

```mermaid
flowchart LR
    User([Shopper])
    Browser["Browser<br/>React + TypeScript"]
    Server["API server<br/>Express + TypeScript<br/>hosted on: ?"]
    DB[("PostgreSQL<br/>hosted on: ?")]
    Email["Email service<br/>?"]
    Shared["shared/<br/>Zod schemas"]

    %% Add the arrows here, for example:
    %% User --> Browser
```

**Notes on the diagram**
<!-- Anything the boxes don't show: where HTTPS ends, what runs in the browser vs. the server, why shared/ isn't a running part. -->
-

## Tech stack
<!-- One row per layer: what you chose, and a few words on why. Link the ADR when there is one. -->
| Layer | Choice | Why |
|---|---|---|
| Frontend | | |
| Backend | | |
| Database | | |
| Database access | | |
| Validation and shared types | | |
| Auth (login, sessions) | | |
| Email | | |
| Hosting | | |
| Testing | | |
| CI | | |

## One request, end to end
<!--
Walk through one everyday action (for example, adding an item to the cart) in 4–6 numbered steps,
from the click to the database and back. It shows how the boxes above work together.
The full flows are in 04-sequence-diagrams.md.
-->
1.

## Repo layout
<!-- What each top-level folder holds. -->
| Folder | What's in it |
|---|---|
| `ecommerce-project/` | |
| `ecommerce-project/docs/` | |
| `ecommerce-backend/` | |
| `shared/` (planned, see 06) | |

## Docs, in reading order
| Doc | Read it for |
|---|---|
| [01 Requirements](01-requirements.md) | |
| [02 User stories](02-user-stories.md) | |
| [03 Database schema](03-database-schema.md) | |
| [04 Sequence diagrams](04-sequence-diagrams.md) | |
| [05 Test plan](05-test-plan.md) | |
| [06 TypeScript migration](06-typescript-migration.md) | |
| [07 Feature spec template](07-feature-spec-TEMPLATE.md) | |

## Open decisions
<!-- Decisions this page depends on that aren't made yet. Link 01 §8 instead of repeating it; remove each one once it's decided (and point to its ADR). -->
-
