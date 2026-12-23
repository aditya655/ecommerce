CREATE TABLE users(
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  phone text,
  email_verified boolean NOT NULL DEFAULT false,
  theme text NOT NULL DEFAULT 'light' CHECK(theme IN ('light', 'dark')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id text PRIMARY KEY,
  name text NOT NULL,
  image text NOT NULL,
  rating_stars numeric(2,1) NOT NULL CHECK (rating_stars BETWEEN 0 AND 5),
  rating_count integer NOT NULL CHECK (rating_count >= 0),
  price_cents integer NOT NULL CHECK (price_cents > 0),
  keywords text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE delivery_options (
  id text PRIMARY KEY,
  delivery_days integer NOT NULL CHECK (delivery_days > 0),
  price_cents integer NOT NULL CHECK (price_cents >= 0)
);

CREATE TABLE cart_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  delivery_option_id text NOT NULL REFERENCES delivery_options(id),
  UNIQUE (user_id, product_id)
);

CREATE TABLE orders (
  id uuid PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  placed_at timestamptz NOT NULL DEFAULT now(),
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  ship_full_name text NOT NULL,
  ship_line1 text NOT NULL,
  ship_line2 text,
  ship_city text NOT NULL,
  ship_state text NOT NULL,
  ship_postal_code text NOT NULL,
  ship_country text NOT NULL
);

CREATE TABLE order_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  price_cents integer NOT NULL,
  delivery_option_id text NOT NULL REFERENCES delivery_options(id),
  estimated_delivery date NOT NULL,
  status text NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'shipped', 'delivered', 'cancelled'))
);

CREATE TABLE addresses (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY ,
  user_id integer  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  line1 text NOT NULL,
  line2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'US',
  is_default boolean NOT NULL DEFAULT false
);

CREATE UNIQUE INDEX one_default_address_per_user ON addresses (user_id) WHERE is_default = true;

CREATE TABLE sessions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE auth_tokens (
  id integer  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  purpose text NOT NULL CHECK (purpose IN ('verify_email', 'reset_password', 'change_email')),
  new_email text,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_lockouts (
  ip_address text PRIMARY KEY,
  failed_count integer NOT NULL DEFAULT 0,
  first_failed_at timestamptz NOT NULL,
  locked_until timestamptz
);
