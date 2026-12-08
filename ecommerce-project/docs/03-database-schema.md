# Database Schema: E-commerce App v2 (PostgreSQL)
_Last updated: 2026-12-07_

## Diagram
<!--
Mermaid erDiagram (GitHub renders it). Relationships:  ||--o{ one-to-many,  ||--|| one-to-one.
Generic example: replace with your own tables.
-->
```mermaid
erDiagram
    TABLE_A ||--o{ TABLE_B : "has"
    TABLE_A {
        int id PK
        text name
    }
    TABLE_B {
        int id PK
        int table_a_id FK
        timestamp created_at
    }
```

## Tables

### users
_One row = one shopper account_

| Column | Type | Constraints |
|---|---|---|
| id | integer | PRIMARY KEY (auto-generated) |
| first_name | text | NOT NULL |
| last_name | text | NOT NULL |
| email | text | NOT NULL, UNIQUE |
| password_hash | text | NOT NULL (bcrypt/argon2 hash; never the real password) |
| phone | text | NULL allowed; E.164 format, e.g. +14255551234 |
| email_verified | boolean | NOT NULL, DEFAULT false |
| theme | text | NOT NULL, DEFAULT 'light', one of: light, dark |
| created_at | timestamp | NOT NULL, DEFAULT now() |

### products
_One row = one product for sale_

| Column | Type | Constraints |
|---|---|---|
| id | text | PRIMARY KEY (same IDs as v1 data) |
| name | text | NOT NULL |
| image | text | NOT NULL (image file path) |
| rating_stars | numeric(2,1) | NOT NULL, CHECK (0 to 5) |
| rating_count | integer | NOT NULL, CHECK (>= 0) |
| price_cents | integer | NOT NULL, CHECK (> 0) |

### delivery_options
_One row = one shipping choice at checkout_

| Column | Type | Constraints |
|---|---|---|
| id | text | PRIMARY KEY |
| delivery_days | integer | NOT NULL, CHECK (> 0) |
| price_cents | integer | NOT NULL, CHECK (>= 0) |

### cart_items (junction: users ↔ products)
_One row = one product in a shopper's cart_

| Column | Type | Constraints |
|---|---|---|
| id | integer | PRIMARY KEY (auto-generated) |
| user_id | integer | FOREIGN KEY → users.id, NOT NULL, ON DELETE CASCADE |
| product_id | text | FOREIGN KEY → products.id, NOT NULL |
| quantity | integer | NOT NULL, CHECK (quantity > 0) |
| delivery_option_id | text | FOREIGN KEY → delivery_options.id, NOT NULL |
| | | UNIQUE (user_id, product_id) |

### orders
_One row = one placed order_

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PRIMARY KEY (like v1's long order IDs) |
| user_id | integer | FOREIGN KEY → users.id, NULL allowed, ON DELETE SET NULL |
| placed_at | timestamp | NOT NULL, DEFAULT now() |
| total_cents | integer | NOT NULL, CHECK (>= 0) |

### order_items (junction: orders ↔ products)
_One row = one product within a placed order (also holds its tracking status)_

| Column | Type | Constraints |
|---|---|---|
| id | integer | PRIMARY KEY (auto-generated) |
| order_id | uuid | FOREIGN KEY → orders.id, NOT NULL, ON DELETE CASCADE |
| product_id | text | FOREIGN KEY → products.id, NOT NULL |
| quantity | integer | NOT NULL, CHECK (quantity > 0) |
| price_cents | integer | NOT NULL (price at the time of purchase) |
| delivery_option_id | text | FOREIGN KEY → delivery_options.id, NOT NULL |
| estimated_delivery | date | NOT NULL |
| status | text | NOT NULL, DEFAULT 'preparing', one of: preparing, shipped, delivered, cancelled |

### addresses, sessions, auth_tokens
_To be filled in next session (needed for US-11, US-3/US-5, and US-2/US-4/US-13)._

## Decisions
<!--
One line each: the choice and why.
-->
-