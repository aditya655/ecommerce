# Database Schema: E-commerce App v2 (PostgreSQL)

_Last updated: 2026-12-14_

## Diagram



```mermaid
erDiagram
    USERS            ||--o{ CART_ITEMS  : "has in cart"
    PRODUCTS         ||--o{ CART_ITEMS  : "added as"
    DELIVERY_OPTIONS ||--o{ CART_ITEMS  : "chosen for"
    USERS            ||--o{ ORDERS      : "places"
    ORDERS           ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS         ||--o{ ORDER_ITEMS : "sold as"
    DELIVERY_OPTIONS ||--o{ ORDER_ITEMS : "chosen for"
    USERS            ||--o{ ADDRESSES   : "saves"
    USERS            ||--o{ SESSIONS    : "logs in with"
    USERS            ||--o{ AUTH_TOKENS : "is emailed"

    USERS {
        int       id PK
        text      first_name
        text      last_name
        text      email UK
        text      password_hash
        text      phone
        boolean   email_verified
        text      theme
        timestamptz created_at
    }

    LOGIN_LOCKOUTS {
        text      ip_address PK
        int       failed_count
        timestamptz first_failed_at
        timestamptz locked_until
    }

    PRODUCTS {
        text      id PK
        text      name
        text      image
        numeric   rating_stars
        int       rating_count
        int       price_cents
        text[]    keywords
    }

    DELIVERY_OPTIONS {
        text      id PK
        int       delivery_days
        int       price_cents
    }

    CART_ITEMS {
        int       id PK
        int       user_id FK
        text      product_id FK
        int       quantity
        text      delivery_option_id FK
    }

    ORDERS {
        uuid      id PK
        int       user_id FK
        timestamptz placed_at
        int       total_cents
        text      ship_full_name
        text      ship_line1
        text      ship_line2
        text      ship_city
        text      ship_state
        text      ship_postal_code
        text      ship_country
    }

    ORDER_ITEMS {
        int       id PK
        uuid      order_id FK
        text      product_id FK
        int       quantity
        int       price_cents
        text      delivery_option_id FK
        date      estimated_delivery
        text      status
    }

    ADDRESSES {
        int       id PK
        int       user_id FK
        text      full_name
        text      line1
        text      line2
        text      city
        text      state
        text      postal_code
        text      country
        boolean   is_default
    }

    SESSIONS {
        int       id PK
        int       user_id FK
        text      token_hash UK
        timestamptz created_at
        timestamptz expires_at
    }

    AUTH_TOKENS {
        int       id PK
        int       user_id FK
        text      token_hash UK
        text      purpose
        text      new_email
        timestamptz expires_at
        timestamptz used_at
        timestamptz created_at
    }
```



## Tables

### users

_One row = one shopper account_

| Column         | Type      | Constraints                                            |
| -------------- | --------- | ------------------------------------------------------ |
| id             | integer   | PRIMARY KEY (auto-generated)                           |
| first_name     | text      | NOT NULL                                               |
| last_name      | text      | NOT NULL                                               |
| email          | text      | NOT NULL, UNIQUE                                       |
| password_hash  | text      | NOT NULL (bcrypt/argon2 hash; never the real password) |
| phone          | text      | NULL allowed; E.164 format, e.g. +14255551234          |
| email_verified | boolean   | NOT NULL, DEFAULT false                                |
| theme          | text      | NOT NULL, DEFAULT 'light', one of: light, dark         |
| created_at     | timestamptz | NOT NULL, DEFAULT now()                                |

### products

_One row = one product for sale_

| Column       | Type         | Constraints                       |
| ------------ | ------------ | --------------------------------- |
| id           | text         | PRIMARY KEY (same IDs as v1 data) |
| name         | text         | NOT NULL                          |
| image        | text         | NOT NULL (image file path)        |
| rating_stars | numeric(2,1) | NOT NULL, CHECK (0 to 5)          |
| rating_count | integer      | NOT NULL, CHECK (>= 0)            |
| price_cents  | integer      | NOT NULL, CHECK (> 0)             |
| keywords     | text[]       | NOT NULL, DEFAULT '{}'            |

### delivery_options

_One row = one shipping choice at checkout_

| Column        | Type    | Constraints            |
| ------------- | ------- | ---------------------- |
| id            | text    | PRIMARY KEY            |
| delivery_days | integer | NOT NULL, CHECK (> 0)  |
| price_cents   | integer | NOT NULL, CHECK (>= 0) |

### cart_items (junction: users ↔ products)

_One row = one product in a shopper's cart_

| Column             | Type    | Constraints                                         |
| ------------------ | ------- | --------------------------------------------------- |
| id                 | integer | PRIMARY KEY (auto-generated)                        |
| user_id            | integer | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE |
| product_id         | text    | FOREIGN KEY → products.id, NOT NULL                 |
| quantity           | integer | NOT NULL, CHECK (quantity > 0)                      |
| delivery_option_id | text    | FOREIGN KEY → delivery_options.id, NOT NULL         |
|                    |         | UNIQUE (user_id, product_id)                        |

### orders

_One row = one placed order_

| Column           | Type      | Constraints                                              |
| ---------------- | --------- | -------------------------------------------------------- |
| id               | uuid      | PRIMARY KEY (like v1's long order IDs)                   |
| user_id          | integer   | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE      |
| placed_at        | timestamptz | NOT NULL, DEFAULT now()                                  |
| total_cents      | integer   | NOT NULL, CHECK (>= 0)                                   |
| ship_full_name   | text      | NOT NULL (copied from the address at checkout)           |
| ship_line1       | text      | NOT NULL                                                 |
| ship_line2       | text      | NULL allowed                                             |
| ship_city        | text      | NOT NULL                                                 |
| ship_state       | text      | NOT NULL                                                 |
| ship_postal_code | text      | NOT NULL                                                 |
| ship_country     | text      | NOT NULL                                                 |

### order_items (junction: orders ↔ products)

_One row = one product within a placed order (also holds its tracking status)_

| Column             | Type    | Constraints                                                                     |
| ------------------ | ------- | ------------------------------------------------------------------------------- |
| id                 | integer | PRIMARY KEY (auto-generated)                                                    |
| order_id           | uuid    | FOREIGN KEY → orders.id, NOT NULL, ON DELETE CASCADE                            |
| product_id         | text    | FOREIGN KEY → products.id, NOT NULL                                             |
| quantity           | integer | NOT NULL, CHECK (quantity > 0)                                                  |
| price_cents        | integer | NOT NULL (price at the time of purchase)                                        |
| delivery_option_id | text    | FOREIGN KEY → delivery_options.id, NOT NULL                                     |
| estimated_delivery | date    | NOT NULL                                                                        |
| status             | text    | NOT NULL, DEFAULT 'preparing', one of: preparing, shipped, delivered, cancelled |

### addresses

_One row = one saved shipping address for a shopper_

| Column      | Type    | Constraints                                         |
| ----------- | ------- | --------------------------------------------------- |
| id          | integer | PRIMARY KEY (auto-generated)                        |
| user_id     | integer | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE |
| full_name   | text    | NOT NULL (recipient, may differ from account name)  |
| line1       | text    | NOT NULL (street address)                           |
| line2       | text    | NULL allowed (apt, suite)                           |
| city        | text    | NOT NULL                                            |
| state       | text    | NOT NULL                                            |
| postal_code | text    | NOT NULL                                            |
| country     | text    | NOT NULL, DEFAULT 'US'                              |
| is_default  | boolean | NOT NULL, DEFAULT false                             |
|             |         | UNIQUE(user_id) WHERE is_default = true             |

### sessions

_One row = one logged-in device/browser_

| Column     | Type      | Constraints                                                      |
| ---------- | --------- | ---------------------------------------------------------------- |
| id         | integer   | PRIMARY KEY (auto-generated)                                     |
| user_id    | integer   | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE              |
| token_hash | text      | NOT NULL, UNIQUE (hash of the cookie value; never the raw token) |
| created_at | timestamptz | NOT NULL, DEFAULT now()                                          |
| expires_at | timestamptz | NOT NULL                                                         |

### auth_tokens

_One row = one emailed one-time link_

| Column     | Type      | Constraints                                                  |
| ---------- | --------- | ------------------------------------------------------------ |
| id         | integer   | PRIMARY KEY (auto-generated)                                 |
| user_id    | integer   | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE          |
| token_hash | text      | NOT NULL, UNIQUE                                             |
| purpose    | text      | NOT NULL, one of: verify_email, reset_password, change_email |
| new_email  | text      | NULL allowed; only used when purpose = change_email          |
| expires_at | timestamptz | NOT NULL                                                     |
| used_at    | timestamptz | NULL allowed; NULL = not used yet                            |
| created_at | timestamptz | NOT NULL, DEFAULT now()                                      |

### login_lockouts

_One row = one IP address with recent failed logins (no link to `users`)_

| Column          | Type      | Constraints                                               |
| --------------- | --------- | --------------------------------------------------------- |
| ip_address      | text      | PRIMARY KEY (the IP that failed to log in)                |
| failed_count    | integer   | NOT NULL, DEFAULT 0 (failed logins in the current window) |
| first_failed_at | timestamptz | NOT NULL; start of the current 15-minute window           |
| locked_until    | timestamptz | NULL allowed; NULL or past = not locked (NFR-3)           |

## Decisions

<!--
One line each: the choice and why.
-->

- The backend talks to PostgreSQL with `pg` and parameterized SQL, not an ORM. v1's Sequelize models and SQLite database are removed in v2. Writing the SQL directly is how I learn it, and it uses PostgreSQL features like `ON CONFLICT` and partial unique indexes as they are, without going through an ORM. Parameters, never string building, keep it safe from SQL injection (NFR-7).
- Orders copy the shipping address instead of linking to `addresses`, so editing or deleting a saved address never changes past orders.
- Sessions and auth tokens store only a hash of the token, so a leaked database can't be used to log in.
- One `auth_tokens` table with a `purpose` column covers verify email, reset password and change email, because all three work the same way.
- At most one default address per user, enforced with a partial unique index.
- Expired sessions and tokens are rejected on every read (`expires_at` check, plus `used_at` for tokens) and deleted by a daily cleanup job.
- Link lifetimes: reset password, verify email and change email all 1 hour (NFR-17); sessions 7 days (NFR-6).
- Login lockout (NFR-3) is per IP address, in its own `login_lockouts` table with one row per IP, so nobody can lock someone else out just by knowing their email. It keeps only the current window, not a history of attempts; a successful login or password reset deletes the IP's row, and the daily cleanup job deletes rows whose window and lock are both over.
- A guest's cart lives in the browser, not the database (`cart_items` needs a `user_id`). On log in or sign up it's merged in with `INSERT ... ON CONFLICT (user_id, product_id) DO UPDATE`, adding the quantities; the existing unique constraint makes this work without a schema change.
- A new verification link cancels older unused ones by setting their `used_at`, and `auth_tokens.created_at` enforces at most one new link a minute; no extra columns needed.
- Status lives on `order_items`, not `orders`, because items in one order can ship separately.
- An account can't be deleted while any of its order items are still preparing or shipped, so nobody loses track of a package in transit.
- Deleting an account deletes everything tied to it, including past orders (`ON DELETE CASCADE` on every `user_id`), for privacy: no personal data is kept after deletion.
- What the API sends and accepts is described by Zod schemas in `shared/schemas/` (NFR-26), not by these tables directly. The API never sends some columns (`password_hash`, token hashes) and adds others (a cart item with its product), so a schema matches the API's shape, not a row. When a column the API uses is added or renamed here, its schema changes in the same PR, and SC-7 in 05-test-plan.md catches one that was missed.
- `keywords` helps find products using the search bar. Best to leave empty than null since zod.optional() accepts a missing value but not null, so column should never give one
- `timestamptz` stores an exact moment. Better than timestamp since PostgreSQL uses the timezone to convert to UTC when saving and then convert to the connection's time zone.
