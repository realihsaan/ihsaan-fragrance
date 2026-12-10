<!-- refreshed: 2026-12-10 -->
# Architecture

**Analysis Date:** 2026-12-10

## System Overview

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                    App Router Pages (Server Components)                       │
│  `app/page.jsx` · `app/shop/page.jsx` · `app/product/page.jsx` · `app/admin`   │
│  Thin wrappers that export metadata and render one client component           │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ render
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                  Client UI Layer (React 19, "use client")                     │
│  `components/storefront.jsx` (all storefront pages, 2,578 LOC)                │
│  `components/admin-panel.jsx` · `components/account-panel.jsx`                │
│  `components/site-chrome.jsx` · `components/store-context.jsx`                │
│  `components/catalog.js` (static fallback catalog + defaults)                 │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ fetch() JSON
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                API Route Handlers (Node runtime, `app/api/**/route.js`)       │
│  auth · storefront · checkout · orders · admin · reviews · newsletter         │
│  contact · courier/remittance · uploads/[filename] · webhooks/stripe          │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ calls
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     Server Helpers (`lib/server/*.js`)                        │
│  db.js (MySQL pool) · session.js · passwords.js · admin.js · payments.js      │
│  stripe.js · email.js                                                         │
└───────────────┬──────────────────┬──────────────────┬────────────────────────┘
                │                  │                  │
                ▼                  ▼                  ▼
┌───────────────────────┐ ┌────────────────┐ ┌─────────────────────────────────┐
│ MySQL `ihsaan_fragrance`│ │ Filesystem      │ │ External Services               │
│ `database/schema.sql`  │ │ `public/assets/ │ │ Stripe Checkout + webhooks      │
│ mysql2/promise pool    │ │ uploads/`       │ │ SMTP (nodemailer), Google OAuth │
│                        │ │                │ │ JazzCash / EasyPaisa HTTP APIs  │
└───────────────────────┘ └────────────────┘ └─────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Root layout | Global metadata, JSON-LD org/website schema, mounts `StoreProvider` and `SiteChrome` around every page | `app/layout.jsx` |
| Page wrappers | Export per-route `metadata`, read async `searchParams`, render a client component with a `kind` prop | `app/*/page.jsx`, `app/not-found.jsx` |
| Storefront monolith | Renders home, shop, product, cart, checkout, wishlist, order, track, contact, story, policies, 404 from one `kind` switch | `components/storefront.jsx` |
| Store context | Client state for cart, wishlist, coupon, live products/content, auth user, toast; localStorage persistence; polls `/api/storefront` | `components/store-context.jsx` |
| Catalog defaults | Static fallback products, shipping rates, coupons, page copy defaults, currency/money formatter | `components/catalog.js` |
| Site chrome | Header, search dropdown, cart drawer, mobile nav drawer, footer, newsletter signup; hidden on `/admin` | `components/site-chrome.jsx` |
| Admin panel | Login gate, dashboard, products, inventory, storefront content editor, image library, orders/remittance verification, review moderation, settings | `components/admin-panel.jsx` |
| Account panel | Sign in / sign up / password reset / profile edit / account order history | `components/account-panel.jsx` |
| Admin API | Single method + `body.type` dispatcher for products, content, orders, reviews, remittance | `app/api/admin/route.js` |
| Auth API | Actions: `login`, `signup`, `logout`, `profile`, `forgot_password`, `reset_password` | `app/api/auth/route.js` |
| Checkout API | Server-side price calculation, stock reservation transaction, COD/bank/wallet order creation, Stripe Checkout creation | `app/api/checkout/route.js` |
| Stripe webhook | Signature verification, paid-order persistence, inventory-safe refund, refund status sync | `app/api/webhooks/stripe/route.js` |
| DB pool | Lazy singleton MySQL connection pool (`connectionLimit: 10`, `decimalNumbers: true`, UTC timezone) | `lib/server/db.js` |
| Session | Scrypt-hashed passwords, SHA-256 token hashes in `user_sessions`, HttpOnly `ihsaan_session` cookie, `authorizeAdmin` guard | `lib/server/session.js`, `lib/server/passwords.js`, `lib/server/admin.js` |
| Payments helpers | Bank/wallet settings resolution, JazzCash HMAC + API call, EasyPaisa API call, sandbox simulation fallbacks | `lib/server/payments.js` |
| Stripe helper | Lazy Stripe client, validated allowed-country list, validated `APP_URL` | `lib/server/stripe.js` |
| Email helper | Nodemailer transporter with simulation mode when SMTP is unset; order, reset, contact templates | `lib/server/email.js` |
| DB schema | CREATE TABLE + seed data for products, inventory, content, settings, users, sessions, resets, orders, items, history, reviews, newsletter | `database/schema.sql` |
| Local setup script | Creates MySQL DB/user, applies schema, idempotently adds newer columns, seeds admin, writes `.env.local` | `scripts/setup-local-mysql.mjs` |

## Pattern Overview

**Overall:** Thin App Router server wrappers over a client-rendered single-page storefront, backed by raw-SQL Node route handlers and a MySQL database.

**Key Characteristics:**
- Next.js 16 App Router with JavaScript/JSX only (no TypeScript). Every API route declares `export const runtime = "nodejs"`.
- Page files are intentionally minimal: they export SEO `metadata` and return one client component (`<Storefront kind="..." />`, `<AccountPanel />`, `<AdminPanel />`, or the standalone courier page).
- Storefront data is not server-rendered from MySQL; the browser bootstraps through `GET /api/storefront` and `GET /api/auth` inside `StoreProvider`.
- Cart/wishlist/coupon are client-only state persisted in `localStorage` under the `ihsaan-` prefix; orders are persisted server-side at checkout.
- Pricing is authoritative on the server: `app/api/checkout/route.js` re-reads products/inventory and recomputes subtotal, discount, shipping and totals.
- All SQL is hand-written with `mysql2` prepared statements. No ORM, query builder, or migration framework.
- A single admin API endpoint multiplexes operations via HTTP method plus `body.type` (`product`, `content`, `order`, `order-whatsapp`, `order-courier`, `order-payment-status`, `order-remittance`, `review`, `create_review`, `delete_review`, `product-image`).
- No `middleware.js`; authorization is enforced per route handler by reading the session cookie.

## Layers

**Routing / Pages:**
- Purpose: URL routing, document metadata, server/client boundary.
- Location: `app/`
- Contains: `layout.jsx`, `page.jsx`, per-route `page.jsx`, `not-found.jsx`, `sitemap.js`, `robots.js`, `globals.css`.
- Depends on: `components/*` client components.
- Used by: Next.js runtime.

**Client UI:**
- Purpose: All interactive rendering and client-side data fetching.
- Location: `components/`
- Contains: page renderers, chrome, context, static fallback catalog.
- Depends on: `/api/*` endpoints, `next/image`, `next/link`, `next/navigation`.
- Used by: App Router pages.

**API Boundary:**
- Purpose: Validate input, authorize, orchestrate DB transactions, call external services, return JSON.
- Location: `app/api/**/route.js`
- Contains: `GET`/`POST`/`PATCH`/`DELETE` handlers with inline regex validation.
- Depends on: `lib/server/*`, `components/catalog.js`.
- Used by: browser components, Stripe, courier portal.

**Server Domain Helpers:**
- Purpose: Shared infrastructure used by route handlers and scripts.
- Location: `lib/server/`
- Contains: `db.js`, `session.js`, `passwords.js`, `admin.js`, `payments.js`, `stripe.js`, `email.js`.
- Depends on: `mysql2/promise`, `node:crypto`, `next/headers`, `stripe`, `nodemailer`.
- Used by: all API routes and `scripts/test-smtp.mjs`.

**Persistence:**
- Purpose: Durable store for catalog, inventory, content, users, sessions, orders, reviews, newsletter.
- Location: MySQL database `ihsaan_fragrance`; schema in `database/schema.sql`; setup in `scripts/setup-local-mysql.mjs`.
- Contains: 12 tables (see Data Flow / Structure).
- `supabase/migrations/*.sql` contains Postgres migrations that are not referenced by application code; the running app reads/writes MySQL only.

**Static Assets:**
- Purpose: Images, videos, runtime uploads.
- Location: `public/assets/images/`, `public/assets/videos/`, `public/assets/uploads/`.
- Uploads are written to `public/assets/uploads/` and served through `app/api/uploads/[filename]/route.js` with a strict filename regex and `no-store` headers.

## Data Flow

### Storefront Bootstrap (every non-admin page)

1. Root layout mounts `StoreProvider` and `SiteChrome` (`app/layout.jsx:130-132`).
2. `StoreProvider` reads cart/wishlist/coupon from `localStorage` (`components/store-context.jsx:237-239`).
3. It fetches `GET /api/auth` to resolve `configured` + `user` (`components/store-context.jsx:163`).
4. It fetches `GET /api/storefront` for products, stock and editable content (`components/store-context.jsx:185`). The handler reads `store_products`, `inventory`, `storefront_content` in parallel and merges content over `DEFAULT_CONTENT` (`app/api/storefront/route.js:20-63`).
5. Live content refreshes every 15 seconds, on tab visibility change, on the `storefront-changed` window event, on `localStorage` key `maison-storefront-changed`, and via a `BroadcastChannel("maison-storefront")` (`components/store-context.jsx:201-224`).
6. `SiteChrome` renders header/footer/cart drawer around children; it returns only `children` when `pathname.startsWith("/admin")` (`components/site-chrome.jsx:60`).

### Page Dispatch

1. Each route page renders `<Storefront kind="…" />` (e.g. `app/shop/page.jsx`, `app/product/page.jsx`).
2. `Storefront` maps `kind` to a local page function: `home`, `shop`, `product`, `cart`, `checkout`, `wishlist`, `order`, `track`, `contact`, `story`, `policies`, `notFound` (`components/storefront.jsx:2561-2576`).
3. `app/product/page.jsx` awaits `searchParams`, rejects `id=box` via `notFound()`, and generates product SEO metadata from the static catalog (`app/product/page.jsx:5-29`).

### Cash on Delivery / Bank / Wallet Checkout

1. `CheckoutPage` loads payment capabilities from `GET /api/checkout` (bank details, wallet merchant, card availability) and prefills the signed-in customer (`components/storefront.jsx:1479-1500`).
2. `POST /api/checkout` validates body shape, item IDs, quantities (max 20 total), payment method, email, name, phone and address (`app/api/checkout/route.js:31-186`).
3. It resolves the customer from the session cookie; guests may check out by supplying name/email (`app/api/checkout/route.js:68-103`).
4. It re-reads products and stock, then starts a MySQL transaction and selects inventory `FOR UPDATE` (`app/api/checkout/route.js:187-195`).
5. It recomputes line totals, coupon discount, shipping, total in cents, generates `randomUUID()` order IDs and `IH` + 10 hex public IDs, and inserts `orders`, `order_status_history`, `order_items`, then decrements `inventory` (`app/api/checkout/route.js:222-300`).
6. Bank transfer and wallet methods are marked `payment_status = 'paid'`; COD stays `pending`; JazzCash/EasyPaisa call `processJazzCashPayment` / `processEasyPaisaPayment` and simulate success when credentials are absent (`app/api/checkout/route.js:243-275`, `lib/server/payments.js`).
7. After commit, `sendOrderConfirmationEmail` is fired without awaiting and its failure is only logged (`app/api/checkout/route.js:304-330`).
8. The client receives `{ orderId, total, status, paymentMethod, paymentReference }`, clears the cart/coupon, and renders the confirmation panel.

### Stripe Card Checkout

1. `POST /api/checkout` with `paymentMethod: "stripe"` creates a Stripe Checkout Session with `line_items`, shipping options, billing/shipping address collection and metadata (`app/api/checkout/route.js:128-176`). Currency is hard-coded to `usd`.
2. Browser redirects to `session.url`; success returns to `/order?session_id=…`, cancel returns to `/checkout?cancelled=1`.
3. Stripe posts to `POST /api/webhooks/stripe`; the handler verifies the raw body signature with `STRIPE_WEBHOOK_SECRET` (`app/api/webhooks/stripe/route.js:137-153`).
4. `savePaidOrder` re-fetches the session and line items, starts a transaction, checks `orders.stripe_session_id` `FOR UPDATE` for idempotency, locks inventory rows, inserts the order and items, and decrements stock only when available (`app/api/webhooks/stripe/route.js:8-119`).
5. If stock is short, the order is stored as `inventory_issue`, a Stripe refund is issued with idempotency key `inventory-refund-<session>`, and status becomes `refunded` (`app/api/webhooks/stripe/route.js:124-134`).
6. `charge.refunded` updates matching orders to `refunded` by `stripe_payment_intent_id` (`app/api/webhooks/stripe/route.js:163-177`).
7. `OrderPage` polls `GET /api/orders/session?session_id=…` up to 10 times (1.2s interval) until the webhook-created order is readable (`components/storefront.jsx:1892-1916`, `app/api/orders/session/route.js`).

### Authentication & Sessions

1. `POST /api/auth` dispatches on `action`: `signup`, `login`, `logout`, `profile`, `forgot_password`, `reset_password` (`app/api/auth/route.js:31-164`).
2. Passwords are hashed as `scrypt:<saltHex>:<derivedHex>` (`lib/server/passwords.js`).
3. `createSession` generates 32 random bytes as the cookie token, stores only its SHA-256 hash in `user_sessions`, and sets an HttpOnly, SameSite=Lax cookie valid 14 days (`lib/server/session.js:33-47`).
4. `getCurrentUser` validates the cookie shape, hashes it, and joins `user_sessions` to `users` with an expiry check (`lib/server/session.js:12-30`).
5. Google OAuth starts at `GET /api/auth/google` (state cookie, redirect to Google), and `GET /api/auth/google/callback` exchanges the code, fetches userinfo, finds-or-creates a MySQL user with a random password hash, and creates a session (`app/api/auth/google/route.js`, `app/api/auth/google/callback/route.js`).
6. Admin endpoints call `authorizeAdmin()` which returns `{ error, status }` for 401/403 or `{ user }` for role `admin` (`lib/server/session.js:58-63`).

### Admin Operations

1. `AdminPanel` signs in through `/api/auth`, then loads `GET /api/admin` and `GET /api/admin/images` in parallel (`components/admin-panel.jsx:790-836`).
2. `GET /api/admin` returns products with stock, content sections, pending/approved reviews, order counts, revenue aggregates, per-product sales, the 100 most recent orders with items and status history (`app/api/admin/route.js:66-215`).
3. Mutations go to `POST` (create product), `DELETE ?id=` (delete product only when no order/review history), or `PATCH` with `type` `product`, `product-image`, `content`, `order`, `order-whatsapp`, `order-courier`, `order-payment-status`, `order-remittance`, `review`, `create_review`, `delete_review` (`app/api/admin/route.js:217-607`).
4. Payment settings (bank + wallet) are read/written through `GET`/`POST /api/admin/settings` (`app/api/admin/settings/route.js`).
5. Image library upload/delete is handled by `GET`/`POST`/`DELETE /api/admin/images`; uploads are 5 MB max JPEG/PNG/WebP/AVIF, given UUID filenames, and deletion is blocked while any product or section references the image (`app/api/admin/images/route.js`).
6. After mutations the panel dispatches `window.dispatchEvent(new Event("storefront-changed"))` / `localStorage` signal so other tabs refresh (`components/admin-panel.jsx`, `components/store-context.jsx:217-224`).

### Order Tracking

1. `TrackPage` posts a free-text query to `POST /api/orders/track` (`components/storefront.jsx:2020`).
2. The handler "smart detects" an email vs `IH…` order ID, optionally defaults email to the signed-in customer, looks up one/many orders, joins items + `store_products` + status history, and returns both a `orders[]` list and backward-compatible single-order fields (`app/api/orders/track/route.js`).
3. Signed-in customers see account-linked orders via `GET /api/orders/account`, which aggregates rows and status history (`app/api/orders/account/route.js`).

### Reviews, Newsletter, Contact, Courier

- Reviews: `GET /api/reviews?productId=` returns approved reviews; `POST /api/reviews` requires a signed-in customer, checks qualifying orders for `verified_purchase`, and inserts as `pending` until admin approval (`app/api/reviews/route.js`).
- Newsletter: `POST /api/newsletter` validates email and uses `INSERT IGNORE INTO newsletter_subscribers` (`app/api/newsletter/route.js`).
- Contact: `POST /api/contact` validates and calls `sendContactEmail` (`app/api/contact/route.js`).
- Courier remittance: public `/courier` page uses `GET /api/courier/remittance?query=` to look up by order ID or CN, and `POST` to attach a remittance reference and base64 payment proof, setting `payment_status = 'submitted'` until an admin verifies it (`app/api/courier/remittance/route.js`, `app/courier/page.jsx`).

**State Management:**
- Client: one React Context (`StoreContext`) created in `components/store-context.jsx`; `useStore()` throws outside the provider.
- Persistence: `localStorage` keys `ihsaan-cart`, `ihsaan-wish`, `ihsaan-coupon`; a `maison-storefront-changed` storage key acts as a cross-tab refresh signal.
- Server: MySQL is the source of truth for products, stock, orders, users, content, reviews. No Redis/cache layer; `/api/storefront` is explicitly `force-dynamic` / `no-store`.

## Key Abstractions

**Storefront `kind` switch:**
- Purpose: Reuse one client bundle and one store context across all storefront routes.
- Examples: `components/storefront.jsx` (`HomePage` line 852, `ShopPage` 1093, `ProductPage` 1135, `CartPage` 1408, `CheckoutPage` 1441, `WishlistPage` 1877, `OrderPage` 1882, `TrackPage` 1994, `ContactPage` 2356, `StoryPage` 2418, `PoliciesPage` 2521, `NotFoundPage` 2557).
- Pattern: page wrapper chooses `kind`; component owns all hooks and rendering.

**`StoreProvider` / `useStore`:**
- Purpose: Single client store for cart, wishlist, coupon, catalog, content, auth, toasts.
- Examples: `components/store-context.jsx`; consumed by `components/storefront.jsx`, `components/site-chrome.jsx`, `components/account-panel.jsx`, `components/admin-panel.jsx`.
- Pattern: Context + `useCallback` actions (`add`, `setQuantity`, `toggleWish`, `applyCoupon`, `refreshStorefront`) + `useMemo` value.

**Static catalog fallback:**
- Purpose: Provides defaults before `/api/storefront` resolves and when MySQL is unavailable.
- Examples: `components/catalog.js` (`PRODUCTS`, `SHIPPING`, `COUPONS`, `DEFAULT_CONTENT`, `money`).
- Pattern: DB response overwrites `products`/`content`; `PRODUCTS` and `DEFAULT_CONTENT` remain the fallback and admin initial values.

**Session guard:**
- Purpose: Uniform auth check for customer/admin routes.
- Examples: `lib/server/session.js` (`getCurrentUser`, `authorizeAdmin`), re-exported by `lib/server/admin.js`.
- Pattern: Route handler calls guard, maps `{ error, status }` to a JSON response before doing work.

**Admin dispatcher:**
- Purpose: Keep one endpoint for the large admin surface.
- Examples: `app/api/admin/route.js` (`GET`, `POST`, `DELETE`, `PATCH` with `body.type` branches).
- Pattern: Method selects operation class; `type` selects sub-operation; validation inline per branch.

**Payment strategy:**
- Purpose: Support COD, bank transfer, JazzCash, EasyPaisa, Stripe.
- Examples: `lib/server/payments.js` (`PAYMENT_METHODS`, `getBankDetailsAsync`, `getWalletMerchant`, `processJazzCashPayment`, `processEasyPaisaPayment`), `lib/server/stripe.js`.
- Pattern: COD is default; bank/wallet are marked paid immediately; Stripe uses hosted Checkout + signed webhook; absent wallet credentials trigger deterministic simulator responses.

**Email with simulation:**
- Purpose: Keep local development working without SMTP.
- Examples: `lib/server/email.js` (`getEmailTransporter` returns `null` when unconfigured; `sendEmail` logs `[Email Simulation]`).
- Pattern: Callers fire-and-forget and log errors.

**Upload reference validation:**
- Purpose: Prevent path traversal and orphan deletes.
- Examples: `app/api/admin/images/route.js` (`UPLOAD_NAME` UUID regex), `app/api/uploads/[filename]/route.js` (same regex), `app/api/storefront/route.js` (`storefrontImageUrl` rewrites legacy `/assets/uploads/` to `/api/uploads/`).
- Pattern: Filenames must match `key-<uuid>.(jpg|png|webp|avif)`; deletion checks product/section references first.

## Entry Points

**Root layout:**
- Location: `app/layout.jsx`
- Triggers: Every route render.
- Responsibilities: Global metadata, JSON-LD schemas, `StoreProvider`, `SiteChrome`.

**Storefront pages:**
- Location: `app/page.jsx`, `app/shop/page.jsx`, `app/product/page.jsx`, `app/cart/page.jsx`, `app/checkout/page.jsx`, `app/wishlist/page.jsx`, `app/order/page.jsx`, `app/track/page.jsx`, `app/story/page.jsx`, `app/contact/page.jsx`, `app/policies/page.jsx`, `app/not-found.jsx`
- Triggers: HTTP navigation.
- Responsibilities: Metadata + render `<Storefront kind="…" />`.

**Account page:**
- Location: `app/account/page.jsx`
- Triggers: `/account` navigation, Google OAuth return, password reset link (`?reset_token=`).
- Responsibilities: Render `<AccountPanel />`.

**Admin page:**
- Location: `app/admin/page.jsx`
- Triggers: `/admin` navigation.
- Responsibilities: Render `<AdminPanel />`; `SiteChrome` suppresses public chrome on this path.

**Courier portal:**
- Location: `app/courier/page.jsx`
- Triggers: `/courier` navigation or shared `?order=IH…` / `?cn=…` links.
- Responsibilities: Standalone client page for COD remittance lookup and proof submission.

**API handlers:**
- Locations: `app/api/auth/route.js`, `app/api/auth/google/route.js`, `app/api/auth/google/callback/route.js`, `app/api/storefront/route.js`, `app/api/checkout/route.js`, `app/api/orders/account/route.js`, `app/api/orders/session/route.js`, `app/api/orders/track/route.js`, `app/api/admin/route.js`, `app/api/admin/settings/route.js`, `app/api/admin/images/route.js`, `app/api/reviews/route.js`, `app/api/newsletter/route.js`, `app/api/contact/route.js`, `app/api/courier/remittance/route.js`, `app/api/uploads/[filename]/route.js`, `app/api/webhooks/stripe/route.js`
- Triggers: Browser `fetch()`, Stripe webhook, direct navigation to uploads.
- Responsibilities: Validation, authorization, SQL, external calls, JSON responses.

**Scripts:**
- Location: `scripts/setup-local-mysql.mjs`, `scripts/test-smtp.mjs`
- Triggers: `npm run db:setup`, `npm run test:smtp`.
- Responsibilities: Provision local MySQL and admin user; verify/send SMTP test.

## Architectural Constraints

- **Runtime:** All API handlers force Node.js (`export const runtime = "nodejs"`); no Edge runtime usage.
- **Threading:** Single Node.js event loop; concurrency safety for stock relies on MySQL transactions and `SELECT … FOR UPDATE` in checkout and the Stripe webhook (`app/api/checkout/route.js:187-195`, `app/api/webhooks/stripe/route.js:40-55`).
- **Database:** MySQL must be reachable and configured via `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`; `getDatabasePool()` throws a setup error otherwise (`lib/server/db.js`).
- **Global state:** Module-level singletons for the MySQL pool (`pool` in `lib/server/db.js`), Stripe client (`stripe` in `lib/server/stripe.js`), and nodemailer transporter (`transporter` in `lib/server/email.js`).
- **Auth boundary:** No `middleware.js`; every protected handler must call `getCurrentUser()` or `authorizeAdmin()` itself.
- **Filesystem:** Admin image uploads and courier proof uploads write into `public/assets/uploads/` under `process.cwd()` (`app/api/admin/images/route.js`, `app/api/courier/remittance/route.js`). This requires a writable persistent filesystem.
- **Static export compatibility:** None; the app uses route handlers and cookies, so it must run as a Node server (`next start`).
- **Currency:** Catalog prices are unit amounts (e.g. `120`, `140`), orders store cents, and the display formatter uses `NEXT_PUBLIC_STORE_CURRENCY` / `NEXT_PUBLIC_STORE_CURRENCY_SYMBOL` (default `PKR`, `Rs. `) (`components/catalog.js:71-88`). Stripe checkout hard-codes `currency: "usd"`.
- **Navigation quirks:** `/product` and `/track` read `window.location.search` client-side rather than `useSearchParams`; `app/product/page.jsx` separately awaits async `searchParams` for metadata.
- **No test framework, linter, or type checker** is configured (see STRUCTURE.md, TESTING is not a focus).

## Anti-Patterns

### Monolithic client components

**What happens:** `components/storefront.jsx` (2,578 LOC) contains 12 page implementations, and `components/admin-panel.jsx` (2,272 LOC) contains dashboard, orders, products, content, media, reviews and settings views in single files.
**Why it's wrong:** Any change risks unrelated pages, hooks cannot be reused across files, bundle size is maximal, and testability is near zero.
**Do this instead:** Extract one component per page/section (e.g. `components/storefront/checkout.jsx`, `components/admin/orders.jsx`) and keep `components/storefront.jsx` as the dispatcher shown at `components/storefront.jsx:2561-2576`.

### SQL inside route handlers

**What happens:** Product, order, review and admin queries are written inline in `app/api/*/route.js` (e.g. `app/api/admin/route.js:66-215`, `app/api/orders/track/route.js`).
**Why it's wrong:** The same joins and revenue rules are duplicated across admin, tracking and account routes; schema changes require edits in multiple handlers.
**Do this instead:** Move queries into `lib/server/` modules (e.g. `lib/server/orders.js`, `lib/server/catalog.js`) and call them from handlers.

### Duplicated catalog source of truth

**What happens:** Product defaults exist in `components/catalog.js`, `database/schema.sql` seeds, `js/products.js`, and inline arrays in `components/admin-panel.jsx` (`EMPTY_PRODUCTS`).
**Why it's wrong:** Prices, stock and product IDs can drift; admin fallback can show empty or stale products.
**Do this instead:** Keep `components/catalog.js` as the single shared default module and import it in seeds/tools; treat MySQL as authoritative at runtime.

### Imperative DOM manipulation inside React

**What happens:** `SiteChrome` toggles drawer classes through `document.getElementById` and injects a raw `<script>` fallback (`components/site-chrome.jsx`), while `animateFlyToCart` reads `window.event` (`components/store-context.jsx:38-44`).
**Why it's wrong:** React state and DOM state can diverge; the injected script bypasses hydration and is hard to maintain; `window.event` is non-standard.
**Do this instead:** Drive drawer visibility entirely from React state/classes already present, and pass the click event explicitly to `add()` (already supported as `eventOrElement`).

### `force-dynamic` polling instead of server rendering

**What happens:** Every visitor fetches `/api/storefront` on mount, every 15 seconds, on focus, and on broadcast events (`components/store-context.jsx:185-224`), while `app/page.jsx` and all shop pages are static wrappers.
**Why it's wrong:** Initial product HTML is empty/fallback, SEO depends on client fetch, and DB load scales with open tabs.
**Do this instead:** Fetch catalog/content in the server page (or a shared server function) and pass initial data into `StoreProvider`; keep polling only for admin-initiated changes.

### Untyped, copy-pasted validation

**What happens:** Email, product ID, UUID, order ID and URL regexes are redefined in many files (`app/api/auth/route.js`, `app/api/checkout/route.js`, `app/api/admin/route.js`, `app/api/reviews/route.js`, `components/account-panel.jsx`, `components/storefront.jsx`).
**Why it's wrong:** Rules drift (e.g. password limits, image URL checks) and fixes must be repeated.
**Do this instead:** Centralize validators in `lib/validation.js` and import them everywhere.

## Error Handling

**Strategy:** Per-handler `try/catch` returning `NextResponse.json({ error }, { status })`, with `console.error` logging; client components keep local `error`/`message` state.

**Patterns:**
- Input errors → 400; unauthenticated → 401; non-admin → 403; missing records → 404; conflicts (duplicate email, insufficient stock, image in use) → 409; unavailable services → 503.
- MySQL writes that span tables use `beginTransaction` / `commit` / `rollback` with `connection.release()` in `finally` (checkout, admin product create/delete/update, admin order update, Stripe webhook).
- Stripe webhook throws on persistence failure so Stripe retries (`app/api/webhooks/stripe/route.js:155-160`).
- Email failures are non-fatal: `sendOrderConfirmationEmail(...).catch(err => console.error(...))` (`app/api/checkout/route.js:304-330`); absent SMTP returns `{ simulated: true, success: true }`.
- Upload handlers map `ENOENT` to 404 and filesystem errors to 503.
- Client fetch failures set a user-facing message; for example `StoreProvider` falls back to `PRODUCTS`/`DEFAULT_CONTENT` with a toast when `/api/storefront` fails (`components/store-context.jsx:185-198`).

## Cross-Cutting Concerns

**Logging:** `console.error` / `console.log` only. Notable labels: `"Could not create checkout:"`, `"Stripe webhook signature verification failed:"`, `"[Email Simulation]"`.
**Validation:** Inline regex/type/length checks at the start of each handler; no schema library (no Zod/Yup).
**Authentication:** HttpOnly cookie `ihsaan_session`; hashed server-side sessions; `authorizeAdmin` for admin API surface; Google OAuth as an alternate customer login.
**Authorization:** Admin role checked per endpoint; customer-only actions (reviews, account orders, checkout profile linkage) checked through `getCurrentUser()`.
**SEO:** `app/layout.jsx` metadata + JSON-LD, per-page `metadata` exports, `app/sitemap.js`, `app/robots.js`, and product JSON-LD generated in `components/storefront.jsx`.
**Styling:** Single global stylesheet `app/globals.css` imports `css/style.css` and overrides tokens; components use global class names and occasional inline styles. No CSS modules, Tailwind, or styled-components.
**Config:** `next.config.mjs` sets `poweredByHeader: false`, `outputFileTracingRoot`, `allowedDevOrigins` (localhost/LAN), no-cache headers for `/assets/uploads/:path*`, and permanent redirects from every legacy `.html` URL to its App Router route.

---

*Architecture analysis: 2026-12-10*
