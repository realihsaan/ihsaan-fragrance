# Codebase Structure

**Analysis Date:** 2026-12-10

## Directory Layout

```text
/var/www/html/ihsaan-fragrance/
├── app/                          # Next.js 16 App Router: pages, layout, API routes, SEO files
│   ├── layout.jsx                # Root layout: metadata, JSON-LD, StoreProvider + SiteChrome
│   ├── page.jsx                  # "/" home wrapper
│   ├── globals.css               # Global styles (imports ../css/style.css)
│   ├── not-found.jsx             # 404 wrapper
│   ├── robots.js                 # robots.txt route
│   ├── sitemap.js                # sitemap.xml route
│   ├── account/page.jsx          # /account
│   ├── admin/page.jsx            # /admin
│   ├── cart/page.jsx             # /cart
│   ├── checkout/page.jsx         # /checkout
│   ├── contact/page.jsx          # /contact
│   ├── courier/page.jsx          # /courier (standalone client page)
│   ├── order/page.jsx            # /order (Stripe return)
│   ├── policies/page.jsx         # /policies
│   ├── product/page.jsx          # /product?id=…
│   ├── shop/page.jsx             # /shop
│   ├── story/page.jsx            # /story
│   ├── track/page.jsx            # /track
│   ├── wishlist/page.jsx         # /wishlist
│   └── api/                      # Route handlers (Node runtime, JSON)
│       ├── admin/                # /api/admin (GET/POST/DELETE/PATCH)
│       │   ├── route.js
│       │   ├── images/route.js   # /api/admin/images (GET/POST/DELETE)
│       │   └── settings/route.js # /api/admin/settings (GET/POST)
│       ├── auth/                 # /api/auth (GET/POST)
│       │   ├── route.js
│       │   └── google/           # /api/auth/google + /callback
│       │       ├── route.js
│       │       └── callback/route.js
│       ├── checkout/route.js     # /api/checkout (GET/POST)
│       ├── contact/route.js      # /api/contact (POST)
│       ├── courier/remittance/route.js  # /api/courier/remittance (GET/POST)
│       ├── newsletter/route.js   # /api/newsletter (POST)
│       ├── orders/               # /api/orders/{account,session,track}
│       │   ├── account/route.js
│       │   ├── session/route.js
│       │   └── track/route.js
│       ├── reviews/route.js      # /api/reviews (GET/POST)
│       ├── storefront/route.js   # /api/storefront (GET)
│       ├── uploads/[filename]/route.js  # /api/uploads/:filename (GET)
│       └── webhooks/stripe/route.js     # /api/webhooks/stripe (POST)
├── components/                   # Client UI (all "use client")
│   ├── storefront.jsx            # All 12 storefront page renderers + ProductCard (2,578 LOC)
│   ├── site-chrome.jsx           # Header, search, cart drawer, mobile nav, footer
│   ├── store-context.jsx         # StoreProvider + useStore (cart, wishlist, auth, catalog, toast)
│   ├── catalog.js                # Static fallback products, shipping, coupons, copy, money()
│   ├── account-panel.jsx         # Auth forms, profile, account order history
│   └── admin-panel.jsx           # Admin dashboard, orders, products, content, media, reviews
├── lib/
│   └── server/                   # Server-only helpers imported by route handlers/scripts
│       ├── db.js                 # MySQL pool singleton + pingDatabase()
│       ├── session.js            # Cookie session, getCurrentUser, authorizeAdmin
│       ├── passwords.js          # scrypt hash/verify
│       ├── admin.js              # Re-export of authorizeAdmin
│       ├── payments.js           # Bank/wallet settings, JazzCash/EasyPaisa processors
│       ├── stripe.js             # Stripe client, APP_URL and country validation
│       └── email.js              # Nodemailer transporter + email templates
├── database/
│   └── schema.sql                # MySQL DDL + seed products/inventory/content/settings
├── scripts/
│   ├── setup-local-mysql.mjs     # npm run db:setup: provision DB/user/schema/admin/.env.local
│   └── test-smtp.mjs             # npm run test:smtp: SMTP verification/test email
├── supabase/
│   └── migrations/               # Postgres (Supabase) migrations, not used by runtime
│       ├── 20261108010000_create_store_orders.sql
│       ├── 20261108020000_create_storefront_admin.sql
│       ├── 20261108030000_create_product_reviews.sql
│       └── 20261108040000_remove_discovery_box.sql
├── public/
│   └── assets/
│       ├── images/               # Static store images (logo-ring.png, d.png present)
│       ├── uploads/              # Runtime admin/courier uploads (served via /api/uploads)
│       └── videos/               # hero_bg.mp4, woman_used.mp4, d.mp4
├── css/
│   └── style.css                 # Legacy base stylesheet imported by app/globals.css
├── js/
│   ├── main.js                   # Unreferenced legacy vanilla-JS storefront script
│   └── products.js               # Unreferenced legacy browser catalog data
├── .planning/codebase/           # Generated GSD codebase maps (this directory)
├── package.json                  # Scripts + deps: next 16, react 19, mysql2, nodemailer, stripe
├── package-lock.json             # npm lockfile
├── pnpm-lock.yaml                # pnpm lockfile also present
├── next.config.mjs               # Redirects, upload cache headers, allowedDevOrigins
├── README.md                     # Setup, routes, payments, SMTP documentation
└── AGENTS.md                     # Next.js 16 agent rules (generated by next dev)
```

## Directory Purposes

**`app/`:**
- Purpose: Routing, metadata, API boundary.
- Contains: 16 page/layout/not-found files, 17 `route.js` files, `globals.css`, `sitemap.js`, `robots.js`.
- Key files: `app/layout.jsx`, `app/page.jsx`, `app/product/page.jsx`, `app/api/checkout/route.js`, `app/api/admin/route.js`.

**`app/api/`:**
- Purpose: All server endpoints. Every route uses `export const runtime = "nodejs"` and returns `NextResponse.json`.
- Contains: auth (incl. Google OAuth), storefront content, checkout, orders (account/session/track), admin (data/settings/images), reviews, newsletter, contact, courier remittance, uploads, Stripe webhook.
- Key files: `app/api/checkout/route.js` (348 LOC, pricing + stock transaction), `app/api/admin/route.js` (607 LOC, admin dispatcher), `app/api/webhooks/stripe/route.js` (180 LOC, paid-order persistence/refunds).

**`components/`:**
- Purpose: All interactive UI. Every file starts with `"use client"` except `catalog.js`.
- Contains: 2 page bundles (`storefront.jsx`, `admin-panel.jsx`), account flow, chrome, context, static defaults.
- Key files: `components/store-context.jsx`, `components/storefront.jsx`, `components/admin-panel.jsx`, `components/catalog.js`.

**`lib/server/`:**
- Purpose: Reusable server infrastructure. Never imported by client components.
- Contains: database, session/auth, password hashing, payment processors, Stripe, email.
- Key files: `lib/server/db.js`, `lib/server/session.js`, `lib/server/payments.js`, `lib/server/email.js`.

**`database/`:**
- Purpose: Canonical MySQL schema and seeds.
- Contains: `schema.sql` with 12 tables and seed rows.
- Key files: `database/schema.sql`.

**`scripts/`:**
- Purpose: Provisioning and diagnostics run via npm scripts.
- Contains: MySQL setup (creates DB `ihsaan_fragrance`, user `ihsaan_app`, applies schema, idempotent `ALTER TABLE` upgrades, admin user, writes `.env.local` mode `0600`) and SMTP test.
- Key files: `scripts/setup-local-mysql.mjs`, `scripts/test-smtp.mjs`.

**`supabase/`:**
- Purpose: Historical Postgres/Supabase schema migrations.
- Contains: 4 SQL migrations for orders, storefront admin tables, reviews, and removing the `box` product.
- Key files: `supabase/migrations/*.sql`. These are not imported or executed by the Next.js app; runtime persistence is MySQL.

**`public/assets/`:**
- Purpose: Static media plus runtime uploads.
- Contains: `images/` (2 files), `uploads/` (7 files), `videos/` (3 files).
- Key files: `public/assets/images/logo-ring.png`; uploads named `<key>-<uuid>.(jpg|png|webp|avif)`.

**`css/`:**
- Purpose: Base stylesheet kept from the original static storefront; imported by `app/globals.css`.
- Contains: `css/style.css` (101 LOC of global base/header/hero rules).

**`js/`:**
- Purpose: Legacy static-site scripts. Not referenced by any App Router file.
- Contains: `js/main.js` (vanilla DOM storefront) and `js/products.js` (browser catalog constants).
- Key files: `js/main.js`, `js/products.js`.

**`.planning/codebase/`:**
- Purpose: GSD-generated codebase documentation.
- Contains: `ARCHITECTURE.md`, `STRUCTURE.md`, and other focus documents.
- Key files: this file and `ARCHITECTURE.md`.

## Key File Locations

**Entry Points:**
- `app/layout.jsx`: Root layout, global metadata, JSON-LD, provider/chrome mounting.
- `app/page.jsx`: Home route; renders `<Storefront kind="home" />`.
- `app/courier/page.jsx`: Standalone client page (does not use `SiteChrome` content component pattern; still gets global chrome because layout wraps all pages and `SiteChrome` only hides on `/admin`).
- `components/storefront.jsx:2561`: `Storefront({ kind })` page dispatcher.
- `components/admin-panel.jsx:706`: `AdminPanel` entry.
- `components/account-panel.jsx:38`: `AccountPanel` entry.

**Configuration:**
- `package.json`: Scripts `dev`/`start` on port 3001, `db:setup`, `test:smtp`; dependencies.
- `next.config.mjs`: Legacy `.html` redirects, upload cache headers, `allowedDevOrigins`, `poweredByHeader: false`.
- `.env.local` (present, not read): runtime secrets and MySQL credentials written by setup.
- `.env.example` (present, not read): documented environment variable template.
- `app/layout.jsx`: `metadataBase`, OpenGraph/Twitter/robots defaults.
- `app/sitemap.js`, `app/robots.js`: SEO routes.

**Core Logic:**
- `components/store-context.jsx`: client store, localStorage persistence, storefront polling, auth bootstrap.
- `components/storefront.jsx`: storefront page implementations and all client API calls.
- `components/admin-panel.jsx`: admin UI and `/api/admin*` client calls.
- `app/api/checkout/route.js`: server pricing, stock reservation, order creation, Stripe session.
- `app/api/admin/route.js`: admin read model and write dispatcher.
- `app/api/webhooks/stripe/route.js`: paid order persistence, inventory check, refund.
- `lib/server/session.js`: session lifecycle and admin guard.
- `database/schema.sql`: data model.

**Database Tables (`database/schema.sql`):**
- `store_products`, `inventory`, `storefront_content`, `store_settings`
- `users`, `user_sessions`, `password_resets`
- `orders`, `order_items`, `order_status_history`
- `product_reviews`, `newsletter_subscribers`

**Testing:**
- Not detected. There is no test runner, no `*.test.*`/`*.spec.*` files, and no `test` script in `package.json`.

## Naming Conventions

**Files:**
- React components: kebab-case `.jsx` (`storefront.jsx`, `site-chrome.jsx`, `store-context.jsx`, `admin-panel.jsx`, `account-panel.jsx`).
- App Router pages: always `page.jsx` inside a lowercase route folder (`app/shop/page.jsx`).
- API handlers: always `route.js` inside a lowercase resource folder (`app/api/orders/track/route.js`); dynamic segment in brackets (`app/api/uploads/[filename]/route.js`).
- Server helpers: lowercase noun `.js` (`db.js`, `session.js`, `payments.js`).
- SQL: `snake_case` (`database/schema.sql`, `supabase/migrations/*.sql`).
- Scripts: kebab-case `.mjs` (`setup-local-mysql.mjs`, `test-smtp.mjs`).
- Styles: one kebab-case global file (`css/style.css`) plus `app/globals.css`.

**Functions:**
- React components: PascalCase (`StoreProvider`, `SiteChrome`, `AdminPanel`, `ProductCard`, `HomePage`).
- Hooks/actions/server functions: camelCase (`useStore`, `getDatabasePool`, `getCurrentUser`, `authorizeAdmin`, `createSession`, `processJazzCashPayment`).
- API route exports: uppercase HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`).

**Variables:**
- camelCase in JS/JSX (`productById`, `orderStatus`, `paymentMethod`, `storefrontChanged`).
- UPPER_SNAKE_CASE for module constants (`PRODUCTS`, `DEFAULT_CONTENT`, `SHIPPING`, `COUPONS`, `PAYMENT_METHODS`, `SESSION_DAYS`, `UPLOAD_NAME`).
- MySQL columns: snake_case (`public_id`, `total_cents`, `payment_status`, `created_at`).

**Types:**
- No TypeScript types or JSDoc typedefs. Domain shapes are plain objects; API responses use camelCase JSON, while DB rows use snake_case.

**IDs and Codes:**
- Product IDs: lowercase alphanumeric/underscore/hyphen, max 16 chars (`edp`, `edt`, `ext`, dynamic `p<15hex>`).
- Order public IDs: `IH` + 10 uppercase hex chars (`IH90D7D9FD02`).
- Internal user/order/review IDs: UUID v4.
- Uploaded filenames: `<key>-<uuid>.<ext>` (e.g. `product-edp-29ebbae5-….png`), enforced by `UPLOAD_NAME` in `app/api/uploads/[filename]/route.js`.

**CSS:**
- Global class names are short, lowercase, often abbreviated (`top`, `bar`, `wrap`, `sbtn`, `ph`, `rw`); some BEM-like state classes (`is-open`, `active`, `on`); custom properties use `--gold-primary`, `--surface-primary`, etc. in `app/globals.css`. No CSS modules.

## Where to Add New Code

**New storefront page (e.g. `/journal`):**
- Primary code: create `app/journal/page.jsx` that exports `metadata` and returns `<Storefront kind="journal" />` (follow `app/story/page.jsx`).
- Page implementation: add `function JournalPage()` inside `components/storefront.jsx` and register it in the `pages` map at `components/storefront.jsx:2562`.
- Navigation: add a link in `components/site-chrome.jsx` (desktop nav and/or mobile drawer and footer).
- SEO: add the URL to `app/sitemap.js` and, if needed, disallow rules in `app/robots.js`.
- Styles: add classes to `app/globals.css` (or the imported `css/style.css` for base rules).

**New standalone client page (not part of the storefront switch):**
- Implementation: `app/<route>/page.jsx` with `"use client"` and local state (pattern: `app/courier/page.jsx`).
- If the page should not show public chrome, extend the early-return in `components/site-chrome.jsx:60`.

**New API endpoint:**
- Handler: `app/api/<resource>/route.js` with `export const runtime = "nodejs"` and verb exports.
- Shared logic: put DB/external logic in `lib/server/<name>.js`; import `getDatabasePool` from `lib/server/db.js` and `getCurrentUser`/`authorizeAdmin` from `lib/server/session.js`.
- Validation: follow existing inline checks (e.g. `app/api/reviews/route.js`), or add shared validators under `lib/` and import them.
- Client call site: add `fetch()` in the relevant component (`components/storefront.jsx`, `components/admin-panel.jsx`, `components/site-chrome.jsx`).

**New admin capability:**
- Server: add a `body.type` branch in `PATCH`/`POST`/`DELETE` of `app/api/admin/route.js`, or a new subroute under `app/api/admin/` for a distinct resource (pattern: `settings`, `images`).
- Client: extend `components/admin-panel.jsx`; use `adminRequest()` at `components/admin-panel.jsx:747` for JSON calls.
- Auth: always call `authorizeAdmin()` at the top of the handler.

**New server helper:**
- Location: `lib/server/<domain>.js`; keep it server-only (no `"use client"`, no React imports).

**Database change:**
- Schema: update `database/schema.sql` with `CREATE TABLE IF NOT EXISTS` / seed `INSERT … ON DUPLICATE KEY UPDATE`.
- Migration: add an idempotent `SHOW COLUMNS` + `ALTER TABLE` block in `scripts/setup-local-mysql.mjs` (see the orders column upgrades around lines 140-220) and document the new column in the relevant handler.
- Types: keep amounts in integer cents (`*_cents`) as existing tables do.

**New product / catalog change:**
- Runtime: create/edit via `components/admin-panel.jsx` → `POST/PATCH /api/admin` (products + inventory are written together in a transaction).
- Defaults: update `components/catalog.js` `PRODUCTS` and the seed block in `database/schema.sql`.
- Do not add a second product list; `js/products.js` is unreferenced.

**New static image/video:**
- Static, committed media: `public/assets/images/` or `public/assets/videos/`, referenced as `/assets/images/<file>`.
- User-uploaded media: `public/assets/uploads/` through `POST /api/admin/images`; serve via `/api/uploads/<filename>`. Do not bypass the UUID filename pattern.
- If adding a default hero/product image, note that `next.config.mjs` only adds no-cache headers to `/assets/uploads/:path*`.

**Utilities:**
- Shared client helpers: colocate in `components/` (e.g. `catalog.js` for money/currency) or add a `components/utils.js`; shared server helpers go in `lib/server/`.

**Tests (currently absent):**
- If adding tests, create a top-level `tests/` or co-located `*.test.*` files, add a test runner (e.g. Vitest) to `package.json`, and cover API handlers with mocked MySQL (`mysql2/promise`) and pure helpers (`lib/server/passwords.js`, `lib/server/payments.js`, `components/catalog.js`).

## Special Directories

**`.next/`:**
- Purpose: Next.js build output and cache.
- Generated: Yes.
- Committed: No (`.gitignore`).

**`node_modules/`:**
- Purpose: Installed dependencies.
- Generated: Yes.
- Committed: No.

**`public/assets/uploads/`:**
- Purpose: Runtime-uploaded images (admin media, product images, courier payment proofs).
- Generated: Partially (files created at runtime).
- Committed: Some files are present in the working tree; uploads are served through `app/api/uploads/[filename]/route.js`, not directly.

**`public/assets/images/` and `public/assets/videos/`:**
- Purpose: Static design media referenced by seeds, defaults and components.
- Generated: No.
- Committed: Yes (present in repo).

**`supabase/`:**
- Purpose: Unused Postgres migration history.
- Generated: No.
- Committed: Yes.

**`js/`:**
- Purpose: Legacy vanilla JS files from the static site.
- Generated: No.
- Committed: Yes.
- Notes: `js/main.js` and `js/products.js` are not imported anywhere; `css/style.css` is still imported by `app/globals.css`.

**`.planning/codebase/`:**
- Purpose: Codebase maps consumed by GSD planning/execution.
- Generated: Yes.
- Committed: As configured by the project (currently untracked directory).

---

*Structure analysis: 2026-12-10*
