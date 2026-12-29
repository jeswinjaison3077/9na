# 9NA

Marketplace storefront and `/admin` panel. Next.js, TypeScript, Tailwind, Framer Motion, PostgreSQL.

## Run it
Needs Node 20.9 or newer.

    npm install
    cp .env.example .env.local      # set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)
    npm run dev

Store: http://localhost:3000 · Admin: http://localhost:3000/admin

With `DATABASE_URL` empty, an embedded Postgres stores everything in `./data`.
The sample products are placeholders without photos. Delete them from Admin → Products.

## Deploying
- Set `DATABASE_URL` to a hosted Postgres (Supabase, Neon, ...). Required on Vercel, whose disk is not persistent.
  Tables are created on first start. The hosted-Postgres path has not been tested yet.
- Set `SITE_URL` for the sitemap. Serve over HTTPS (session cookies are secure-only in production).
- Images are stored in the database. That is persistent, but move them to object storage as the catalogue grows.
  Vercel also caps request bodies at about 4.5 MB, so upload smaller photos there.

## Status
Working: homepage controlled from admin, categories, filters, sorting, pagination, typo-tolerant search,
product pages with variants, cart, wishlist, accounts, addresses, coupons, Cash on Delivery checkout,
stock control, order tracking, cancel and return, printable order summary, verified-buyer reviews, support form,
admin products (images, drafts, scheduling, bulk actions, duplicate), categories, orders, customers, coupons, banners.

Needs your credentials, not built yet:
- Online payments (Razorpay: UPI, cards, net banking, wallets)
- Email verification, password reset, order emails and SMS
- Google sign-in
- Courier tracking integration, analytics service

Not built yet:
- Profile editing and photo, review photos, helpful votes and reporting
- Replacement requests, refund money transfer, GST invoice
- Product-, category-level and automatic promotions
- Inventory history screen (changes are logged in `inventory_log`), deeper analytics reports, admin settings page
- Brand management screen (brand is a text field), category drag-reorder (uses an order number)
- Comparison, gift cards, referrals, loyalty, multiple sellers, live chat, stock and price alerts

## Before taking real customers
- Delivery estimates are a placeholder rule, not courier data.
- Login throttling is per server process.
- Add privacy, terms and returns policy pages, and error monitoring.
