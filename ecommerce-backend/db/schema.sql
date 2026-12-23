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
