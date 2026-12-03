# Database Schema: <App Name> v2 (PostgreSQL)
_Last updated: YYYY-MM-DD_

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
<!-- One small table per database table. Only the columns that matter. -->

### <table_name>
_One row = <!-- what one row represents -->_

| Column | Type | Constraints |
|---|---|---|
| id | | PRIMARY KEY |
| | | |

## Decisions
<!--
One line each: the choice and why. For example:
- prices stored in cents (integer) or decimal?
- copy the price into order_items at purchase time?
- user settings (like dark mode) in the database, in the browser, or both?
- what happens to orders if a user deletes their account?
-->
-
