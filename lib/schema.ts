export const SCHEMA = `
create table if not exists users(id serial primary key, name text not null, email text not null unique, phone text,
  password_hash text not null, role text not null default 'customer' check(role in('customer','admin')),
  blocked boolean not null default false, created_at timestamptz not null default now());
create table if not exists sessions(token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null);
create table if not exists addresses(id serial primary key, user_id int not null references users on delete cascade,
  name text not null, phone text not null, line1 text not null, city text not null, state text not null, pincode text not null,
  is_default boolean not null default false, created_at timestamptz not null default now());
create table if not exists categories(id serial primary key, name text not null, slug text not null unique,
  parent_id int references categories on delete restrict, description text not null default '', image_id int, position int not null default 0);
create table if not exists images(id serial primary key, mime text not null, data bytea not null, created_at timestamptz not null default now());
create table if not exists products(id serial primary key, name text not null, slug text not null unique, brand text not null default '',
  category_id int references categories on delete restrict, description text not null default '',
  highlights text not null default '', specs text not null default '', tags text not null default '',
  warranty text not null default '', returnable boolean not null default true, dimensions text not null default '',
  seo_title text not null default '', seo_description text not null default '',
  status text not null default 'draft' check(status in('draft','published','archived')), publish_at timestamptz,
  featured boolean not null default false, bestseller boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists products_listing on products(status, category_id);
create table if not exists product_images(product_id int not null references products on delete cascade,
  image_id int not null references images on delete cascade, position int not null default 0, primary key(product_id,image_id));
create table if not exists variants(id serial primary key, product_id int not null references products on delete cascade,
  sku text not null unique, size text not null default '', color text not null default '',
  price int not null check(price>0), mrp int not null check(mrp>=price), stock int not null check(stock>=0),
  image_id int references images on delete set null, active boolean not null default true);
create table if not exists inventory_log(id serial primary key, variant_id int not null references variants on delete cascade,
  change int not null, reason text not null, created_at timestamptz not null default now());
create table if not exists cart_items(cart_id text not null, variant_id int not null references variants on delete cascade,
  qty int not null check(qty between 1 and 10), updated_at timestamptz not null default now(), primary key(cart_id,variant_id));
create table if not exists wishlist(user_id int not null references users on delete cascade,
  product_id int not null references products on delete cascade, created_at timestamptz not null default now(), primary key(user_id,product_id));
create table if not exists coupons(code text primary key, kind text not null check(kind in('percent','flat','shipping')),
  value int not null default 0, min_total int not null default 0, first_order boolean not null default false,
  expires_at timestamptz, active boolean not null default true);
create table if not exists orders(id serial primary key, number text not null unique, user_id int not null references users,
  idem_key text not null unique, status text not null default 'placed', payment_method text not null, payment_status text not null default 'pending',
  subtotal int not null, discount int not null, shipping int not null, total int not null, coupon text,
  address jsonb not null, tracking text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists order_items(id serial primary key, order_id int not null references orders on delete cascade,
  product_id int references products on delete set null, variant_id int references variants on delete set null,
  name text not null, label text not null, sku text not null, price int not null, qty int not null);
create table if not exists order_events(id serial primary key, order_id int not null references orders on delete cascade,
  status text not null, note text not null default '', created_at timestamptz not null default now());
create table if not exists reviews(id serial primary key, product_id int not null references products on delete cascade,
  user_id int not null references users on delete cascade, rating int not null check(rating between 1 and 5),
  body text not null, hidden boolean not null default false, created_at timestamptz not null default now(), unique(product_id,user_id));
create table if not exists banners(id serial primary key, title text not null, subtitle text not null default '',
  link text not null default '/shop', image_id int, position int not null default 0, active boolean not null default true);
create table if not exists settings(key text primary key, value text not null);
create table if not exists tickets(id serial primary key, email text not null, subject text not null, message text not null,
  status text not null default 'open', created_at timestamptz not null default now());
create table if not exists subscribers(email text primary key, created_at timestamptz not null default now());
`;
