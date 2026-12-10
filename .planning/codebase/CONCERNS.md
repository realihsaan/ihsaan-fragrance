# Codebase Concerns

**Analysis Date:** 2026-12-10

**Scope:** Full repository at `/var/www/html/ihsaan-fragrance` (`app/`, `lib/`, `components/`, `database/`, `scripts/`, `supabase/`, `js/`, `css/`). `node_modules/` and `.next/` excluded.

**Context:** Next.js 16 App Router storefront backed by local MySQL. No test suite, linting, type checking, or CI exists in the repository.

---

## Tech Debt

**Monolithic client components:**
- Issue: Nearly every storefront surface is implemented in one client component, and the whole admin UI in another. All storefront routes mount `components/storefront.jsx` (2,578 lines) via thin page wrappers (`app/page.jsx`, `app/shop/page.jsx`, `app/product/page.jsx`, `app/cart/page.jsx`, `app/checkout/page.jsx`, `app/track/page.jsx`, `app/story/page.jsx`, `app/contact/page.jsx`, `app/policies/page.jsx`, `app/wishlist/page.jsx`, `app/order/page.jsx`, `app/not-found.jsx`). `components/admin-panel.jsx` is 2,272 lines.
- Files: `components/storefront.jsx`, `components/admin-panel.jsx`, `components/site-chrome.jsx` (525 lines)
- Impact: Any edit risks unrelated pages; bundle is loaded on every route; state and effects are hard to reason about.
- Fix approach: Split by page and extract hooks (`useCheckout`, `useTracking`, `useReviews`) into `components/` modules; move server-fetchable data to React Server Components.

**Runaway global stylesheet:**
- Issue: `app/globals.css` is 11,235 lines, starts with `@import "../css/style.css";`, and contains 593 `!important` declarations, 46 media queries, and dozens of duplicated selectors (e.g. `.admin-*`, `.hero`, `.card`, `.bar`, `.copy`, mobile-nav blocks). Legacy `css/style.css` is still imported rather than retired.
- Files: `app/globals.css`, `css/style.css` (101 lines), `app/layout.jsx`
- Impact: Specificity fights, regressions when changing colors/layout, large CSS payload, and conflicting dark/light definitions (`:root` in `app/globals.css` redefines tokens also set in `css/style.css`).
- Fix approach: Delete the `@import`, move tokens to one `:root`, migrate rules into CSS modules or Tailwind, and remove dead selectors incrementally with visual diffing.

**Four sources of truth for products/pricing:**
- Issue: The catalogue is duplicated in `components/catalog.js` (`PRODUCTS`, `SHIPPING`, `COUPONS`), `database/schema.sql` (seed rows), `js/products.js` (legacy copy), and `supabase/migrations/20261108010000_create_store_orders.sql`. SEO metadata is also hardcoded against the static list: `app/product/page.jsx` uses `components/catalog.js` `productById`, and `app/sitemap.js` lists only `edp`, `edt`, `ext`.
- Files: `components/catalog.js`, `database/schema.sql`, `js/products.js`, `supabase/migrations/20261108010000_create_store_orders.sql`, `app/product/page.jsx`, `app/sitemap.js`
- Impact: Admin-created products get no metadata or sitemap entry; prices/stock can diverge between UI defaults and MySQL; SEO metadata can advertise a product that no longer exists.
- Fix approach: Keep DB as the only source, generate metadata and sitemap from MySQL (or a build-time catalogue export), and delete the legacy copies.

**Dead/orphaned code:**
- Issue: `js/main.js` (114 lines) and `js/products.js` are a pre-Next static site implementation with `.html` links, `localStorage`-only "sessions" (`ls.get('session')`), and client-side fake user records. They are not imported anywhere (`grep` for `/js/` returns nothing). `supabase/migrations/*` describe Postgres/RLS/auth.users tables that the app never uses after moving to MySQL.
- Files: `js/main.js`, `js/products.js`, `supabase/migrations/20261108010000_create_store_orders.sql`, `supabase/migrations/20261108020000_create_storefront_admin.sql`, `supabase/migrations/20261108030000_create_product_reviews.sql`, `supabase/migrations/20261108040000_remove_discovery_box.sql`
- Impact: Misleads contributors about the real auth/data model and hides insecure legacy patterns; dead migrations suggest infrastructure that does not exist.
- Fix approach: Delete `js/` and `supabase/`, or document them as archival outside the app tree.

**Ad-hoc migration system:**
- Issue: `scripts/setup-local-mysql.mjs` (273 lines) is the de facto migration runner, issuing long sequences of `ALTER TABLE ... ADD COLUMN` by hand each run, plus data backfills. There is no version table, no rollback, and `database/schema.sql` does not match the final shape produced by the script (e.g., `storefront_content.body_text`, `orders.remittance_*`).
- Files: `scripts/setup-local-mysql.mjs`, `database/schema.sql`
- Impact: Schema drift, non-reproducible environments, and risky production changes.
- Fix approach: Adopt a real migration tool (e.g., `node-pg-migrate`-style or Knex/Prisma migrations) with numbered, checked-in migrations.

**Duplicate lockfiles and package-manager ambiguity:**
- Issue: Both `package-lock.json` and `pnpm-lock.yaml` are committed, while `node_modules` was installed with npm (package-lock currently modified in `git status`). No `engines` or `.nvmrc`. No `lint`, `test`, or `typecheck` scripts.
- Files: `package.json`, `package-lock.json`, `pnpm-lock.yaml`
- Impact: Two dependency graphs that can drift; contributors may install different versions; no static quality gate.
- Fix approach: Pick one package manager, delete the other lockfile, add `engines`, commit `.nvmrc`, and add lint/typecheck scripts.

**Inline scripts and DOM manipulation in React:**
- Issue: `components/site-chrome.jsx` injects a 90-line native JS drawer controller via `dangerouslySetInnerHTML` and also controls the same drawer with React state; `components/store-context.jsx` uses `window.event`, `innerHTML`, and DOM `querySelector`; `components/storefront.jsx` uses inline `<script type="application/ld+json">`.
- Files: `components/site-chrome.jsx` lines ~430-520, `components/store-context.jsx` lines ~20-140, `components/storefront.jsx` line ~1240
- Impact: Two controllers mutate the same classes; React can reset the DOM state and leave the drawer stuck open/closed; hard to test.
- Fix approach: Remove the injected script, drive the drawer from React state only, and keep JSON-LD (safe static objects) or move it to `generateMetadata`.

**Unvalidated client state persisted to `localStorage`:**
- Issue: `readStorage` in `components/store-context.jsx` JSON-parses cart/wishlist/coupon without shape validation. `JSON.parse("null")` returns `null`, after which `Object.entries(null)` in the items calculation or `wishlist.includes(...)` will throw and crash the client tree.
- Files: `components/store-context.jsx` lines ~9-18, 234-240, 286-305
- Impact: Corrupted or manually edited storage produces a white screen with no recovery.
- Fix approach: Validate with a schema (zod or hand-rolled guards), reset defaults on failure, and wrap the provider in an error boundary.

**Business data duplicated in code and committed:**
- Issue: Bank/wallet details are hardcoded in `lib/server/payments.js` (`SETTING_DEFAULTS`, `getBankDetails`), `database/schema.sql` seed rows, `.env.example` comments, and frontend fallbacks in `components/storefront.jsx`. Values differ between copies (the sync `getBankDetails()` defaults are not the same as the DB seed consumed by `getBankDetailsAsync()`).
- Files: `lib/server/payments.js` lines 6-21, 43-56; `database/schema.sql` `store_settings` seed; `.env.example`; `components/storefront.jsx` (checkout confirmation fallbacks)
- Impact: Customers can be shown or emailed an account different from the admin-configured one; changing the account requires code edits and redeploy.
- Fix approach: Store payment details only in `store_settings`, read them from one async accessor everywhere (including email), and remove all hardcoded fallbacks.

---

## Known Bugs

**Stripe charges the PKR price as USD (approx. 280× overcharge):**
- Symptoms: A `Rs. 120` product is sent to Stripe as `unit_amount: 12000` with `currency: "usd"`, i.e. `$120.00` (about `Rs. 33,000`). Local orders insert the same number as `pkr`.
- Files: `app/api/checkout/route.js` lines 120-150 (`currency: "usd"`), `database/schema.sql` (`currency ... DEFAULT 'usd'`), `lib/server/stripe.js`
- Trigger: Any card checkout from `components/storefront.jsx` (`paymentMethod === "stripe"`).
- Workaround: Disable card checkout until currency conversion/configuration is fixed.
- Fix: Add an explicit store currency (`PKR`), send PKR minor units to Stripe, and store it consistently.

**Bank transfer is marked `paid` at order creation with no verification:**
- Symptoms: Choosing "Direct Bank Transfer (IBFT)" creates an order with `payment_status = 'paid'` regardless of the client-supplied (optional) reference. It is counted as recognized revenue and the confirmation email says payment confirmed.
- Files: `app/api/checkout/route.js` lines ~222-232, `app/api/admin/route.js` `REVENUE_STATUS_SQL`, `lib/server/email.js`
- Trigger: Checkout with `paymentMethod: "bank_transfer"`.
- Workaround: Manually audit every bank-transfer order.
- Fix: Create as `pending`/`submitted`; mark paid only from `type: "order-payment-status"`/`order-remittance` after admin verification.

**Wallet payments always "succeed" in simulation, including production:**
- Symptoms: `processJazzCashPayment` and `processEasyPaisaPayment` return `{ success: true, status: "paid" }` with a generated `JC-…`/`EP-…` reference whenever credentials are absent. A thrown network error also falls through to the simulator. The UI then renders "Payment Approved" and the email renders "PAID & VERIFIED".
- Files: `lib/server/payments.js` lines 78-150 and 151-205, `app/api/checkout/route.js` lines ~232-252, `components/storefront.jsx` (JazzCash/EasyPaisa confirmation)
- Trigger: Checkout with `jazzcash`/`easypaisa` without full live credentials, or any provider error.
- Fix: Fail closed when not configured, distinguish sandbox from production, verify via provider callback/webhook, and never emit "paid" from simulator mode in production.

**Email bank details disagree with checkout bank details:**
- Symptoms: `sendOrderConfirmationEmail` uses sync `getBankDetails()` (env/defaults), while `GET /api/checkout` and the checkout UI use `getBankDetailsAsync()` (DB settings). Admin changes in "Payment details" never reach the email template.
- Files: `lib/server/email.js` (import and `const bank = getBankDetails()`), `lib/server/payments.js` lines 43-77, `app/api/checkout/route.js` `GET`
- Impact: Customers may transfer to a stale/different account than the one shown at checkout.
- Fix: Have the email call `getBankDetailsAsync()`; delete the sync duplicate.

**Admin image deletion guard checks the wrong URL path:**
- Symptoms: New uploads return `/api/uploads/<file>` and are saved to products/sections that way. `DELETE /api/admin/images` checks references only for `/assets/uploads/<file>`, so an in-use image can be deleted with a 200 response.
- Files: `app/api/admin/images/route.js` lines 96-123 (`const url = \`/assets/uploads/${fileName}\``), lines 34-57 (`getImageReferences`), `components/admin-panel.jsx` `deleteLibraryImage`
- Trigger: Delete an image that was assigned after upload (client-side `usedBy` check is bypassed by direct API call).
- Fix: Check both `/api/uploads/` and `/assets/uploads/` prefixes server-side (as `GET` already does) and centralize reference matching.

**Order status transitions are not enforced; repeated statuses crash with 503:**
- Symptoms: `ORDER_STATUS_TRANSITIONS` is declared in `app/api/admin/route.js` but never used. `PATCH { type: "order" }` accepts any status. `order_status_history` has `UNIQUE (order_id, status)`, so moving an order back to a previous status (e.g. shipped → packed) causes `ER_DUP_ENTRY`, rolls back, and returns the generic 503.
- Files: `app/api/admin/route.js` line 13, lines ~325-370; `database/schema.sql` `order_status_history` unique key
- Impact: Admin cannot correct mistakes; stock/refunds are also not reconciled on status changes.
- Fix: Validate transitions against the map, insert history only for new states (or allow repeated events by dropping the unique key), and return 409 on invalid transitions.

**Stripe refunds do not update `payment_status`; revenue stays counted:**
- Symptoms: `charge.refunded` sets `status = 'refunded'` only. The revenue SQL treats `payment_status = 'paid'` as revenue, so refunded card orders remain in recognized revenue. Inventory is never restocked.
- Files: `app/api/webhooks/stripe/route.js` lines 164-178, `app/api/admin/route.js` `REVENUE_STATUS_SQL`, `database/schema.sql` (`orders.payment_status`)
- Fix: Set `payment_status = 'refunded'` and restock in the same transaction; define one canonical revenue predicate.

**Public remittance submission can downgrade a paid order:**
- Symptoms: `POST /api/courier/remittance` unconditionally sets `payment_status = 'submitted'`, so anyone who knows an order ID can overwrite an admin-verified `paid` state and courier/remittance fields; it also accepts arbitrary (including negative/oversized) amounts and 8 MB uploads without authentication.
- Files: `app/api/courier/remittance/route.js` lines ~90-190, `app/courier/page.jsx`
- Fix: Require an authenticated courier account or signed per-order token, restrict state changes to `pending → submitted`, and validate amount ranges.

**Static metadata/sitemap ignores DB changes:**
- Symptoms: `app/product/page.jsx` reads `productById` from the static catalog; new admin products 404-ish metadata and never enter `app/sitemap.js`. Canonicals are hardcoded to `https://maisonihsaanali.com` while email/contact references use `ehsaanali.com`.
- Files: `app/product/page.jsx`, `app/sitemap.js`, `app/layout.jsx`, `lib/server/email.js`
- Fix: Generate metadata and sitemap from MySQL; source the canonical host from `APP_URL`/one constant.

**Currency is stored inconsistently:**
- Symptoms: Local checkout writes `'pkr'`; Stripe webhook inserts `fullSession.currency` (`'usd'`); schema defaults to `'usd'`; admin UI always renders `Rs.` while ignoring `orders.currency`. Any Stripe order will display wildly wrong amounts in admin/email.
- Files: `app/api/checkout/route.js`, `app/api/webhooks/stripe/route.js`, `database/schema.sql`, `components/admin-panel.jsx`
- Fix: Store ISO currency from one configured source and format using `Intl.NumberFormat` from the row's currency.

**Tracking "email verification" is bypassed:**
- Symptoms: When `orderId` and email are both supplied, a mismatch falls back to returning the order by ID alone (`app/api/orders/track/route.js` lines ~68-80). The UI explicitly advertises lookup by email alone. See Security below.
- Files: `app/api/orders/track/route.js`, `components/storefront.jsx` `TrackPage`
- Fix: Remove the fallback; require order ID + matching email, or authenticated ownership.

**Guest checkout contradicts documentation:**
- Symptoms: README states "Checkout requires a signed-in customer account", but `app/api/checkout/route.js` supports guest checkout and populates `customer_id = null`; the UI offers "continue as guest".
- Files: `README.md`, `app/api/checkout/route.js` lines ~58-108, `components/storefront.jsx` `CheckoutPage`
- Impact: Operational/reporting assumptions based on README are wrong (guest orders are not visible in `/account`).
- Fix: Decide the policy and align code, docs, and account flows.

**Remittance proof naming/serving mismatch:**
- Symptoms: `MIME_TO_EXT` allows `image/heic`, but `/api/uploads/[filename]` accepts only jpg/png/webp/avif and has no HEIC content type; remittance files are written to `public/assets/uploads` and linked as `/assets/uploads/...`, bypassing the validated `/api/uploads` route (and its `nosniff`/content-type handling).
- Files: `app/api/courier/remittance/route.js` lines 12-19, 55-90; `app/api/uploads/[filename]/route.js`
- Fix: Use one shared upload whitelist, store proofs outside `public/`, and serve them through an authenticated route.

---

## Security Considerations

**Unauthenticated PII disclosure through order tracking:**
- Risk: `POST /api/orders/track` returns full order details — customer name, email, address, city, items, payment reference, status history — for (a) an order ID alone, (b) an email address alone (up to 25 orders), or (c) an order ID with a non-matching email. Anyone with a customer's email can enumerate their purchase history and shipping address. The UI actively encourages email-only lookup.
- Files: `app/api/orders/track/route.js` lines 40-105, 110-150; `components/storefront.jsx` `TrackPage`; `app/track/page.jsx`
- Current mitigation: None; `public_id` is 40 bits of randomness, but email lookup removes that barrier.
- Recommendations: Require authenticated ownership (`orders.customer_id = getCurrentUser().id`) and return only status/tracking fields; if guest tracking is required, use order ID + email both matching, rate-limit, and redact address/phone/email.

**Unauthenticated courier remittance portal:**
- Risk: `/courier` and both `/api/courier/remittance` methods are public. `GET` leaks order amount, city, customer initial, courier/remittance data for any order ID **or courier CN**. `POST` writes to the orders table and, as noted, can downgrade `paid` → `submitted`, overwrite courier fields, set arbitrary remittance amounts, and write unlimited 8 MB files to disk. `robots.js` disallows crawling but does not protect the route.
- Files: `app/courier/page.jsx`, `app/api/courier/remittance/route.js`, `app/robots.js`
- Current mitigation: UUID-suffixed proof filenames are hard to guess; `public_id` regex is narrow.
- Recommendations: Authenticate couriers (accounts or per-order signed tokens), authorize state changes server-side, rate-limit uploads, cap totals/quota, store proofs privately, and stop returning financial details on GET.

**Payments can be forged free of charge:**
- Risk: Bank transfer creates `paid` orders with no proof; JazzCash/EasyPaisa return simulated success whenever credentials are missing and on network failure; client-provided `paymentReference` is trusted. Anyone can obtain goods marked paid (COD/fulfilment staff may ship based on `payment_status = 'paid'`).
- Files: `app/api/checkout/route.js`, `lib/server/payments.js`, `lib/server/email.js` (renders "PAID & VERIFIED")
- Recommendations: Fail closed in production, require webhook/callback verification for all gateways, treat bank transfer as pending until admin verification, add signed transaction verification.

**Google OAuth open redirect and account-linking weakness:**
- Risk: `/api/auth/google` stores the raw `return_to` query value in a cookie; the callback builds `new URL(returnTo, appUrl)`, which accepts absolute external URLs, enabling post-login redirect to an attacker site. The callback also does not check `googleUser.email_verified` and auto-links any Google identity to an existing local account by email — including an admin account if its email is a Google address.
- Files: `app/api/auth/google/route.js` lines 9-39, `app/api/auth/google/callback/route.js` lines 19-115
- Current mitigation: Random `state` cookie (plain equality compare); HttpOnly/SameSite=Lax cookies.
- Recommendations: Allow only same-origin relative `return_to` paths (as `components/account-panel.jsx` `getReturnPath` already does), check `email_verified`, and require an explicit link step for existing accounts (especially admins).

**No rate limiting anywhere:**
- Risk: Login/signup/password reset (`app/api/auth/route.js`), contact (`app/api/contact/route.js`), newsletter (`app/api/newsletter/route.js`), reviews (`app/api/reviews/route.js`), tracking (`app/api/orders/track/route.js`), and remittance uploads have no throttling or lockout. This enables credential stuffing, SMTP abuse/email bombing, order/PII scraping, and disk exhaustion via unauthenticated uploads.
- Files: all routes under `app/api/`
- Current mitigation: Input length checks only.
- Recommendations: Add IP+account rate limiting (e.g. `@upstash/ratelimit` or a MySQL-backed bucket), CAPTCHA on public forms, per-IP upload quotas, and admin lockout/alerting.

**HTML injection in outbound email:**
- Risk: `sendContactEmail` interpolates `name`, `email`, and `message` into HTML without escaping; order confirmation interpolates customer name, address, and client-supplied `paymentReference` into the email template. This enables phishing links/fake bank instructions in emails sent to the admin or customer.
- Files: `lib/server/email.js` (`sendContactEmail` and `sendOrderConfirmationEmail`), `app/api/contact/route.js`
- Recommendations: Escape all interpolated values with a shared HTML-escape helper (or a templating engine with auto-escaping) and validate `paymentReference` as an alphanumeric/limited charset.

**Uploaded files are public and tracked by git:**
- Risk: Uploads go to `public/assets/uploads` (`app/api/admin/images/route.js`, `app/api/courier/remittance/route.js`), which is served statically and is **not gitignored**. Payment slips, customer proof images, and admin media can be committed/deployed publicly; remittance proofs are never deleted. Admin upload validation trusts the browser-supplied `file.type` (no magic-byte check), though the extension is whitelisted.
- Files: `public/assets/uploads/` (tracked files include `product image.png`), `.gitignore`, `app/api/admin/images/route.js`, `app/api/courier/remittance/route.js`
- Current mitigation: `/api/uploads/[filename]` validates a strict UUID filename pattern and sets `nosniff`; `UPLOAD_NAME` blocks traversal.
- Recommendations: Move uploads to a private/object-storage directory, gitignore the folder, serve through an authenticated route with `Content-Disposition`, validate magic bytes, add retention/cleanup, and remove already-tracked uploads.

**Missing HTTP security headers / no CSP:**
- Risk: `next.config.mjs` sets only `poweredByHeader: false` and a cache header for `/assets/uploads`. There is no `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`, `Strict-Transport-Security`, `Referrer-Policy`, or `Permissions-Policy`. Admin pages can be iframed (clickjacking) and there is no defense-in-depth against XSS.
- Files: `next.config.mjs` `headers()`
- Recommendations: Add a nonce-based CSP compatible with the inline scripts/JSON-LD, HSTS in production, frame-ancestors 'none', and a restrictive Referrer-Policy.

**Session handling gaps:**
- Risk: Sessions live 14 days and are never cleaned up; password reset (and password change) does not revoke other sessions; the cookie is not `__Host-` prefixed and is only `Secure` when `NODE_ENV=production`; there is no rotation on privilege change. Login exists only as timing-distinguishable user enumeration (scrypt runs only if the user exists) and signup returns 409 for existing emails.
- Files: `lib/server/session.js` lines 1-63, `app/api/auth/route.js` (login/signup/reset)
- Current mitigation: 256-bit random tokens stored SHA-256 hashed, `HttpOnly`, `SameSite=Lax`, scrypt password hashes with `timingSafeEqual`.
- Recommendations: Delete sessions on password reset/change, rotate on login, purge expired sessions, use `__Host-` cookies, always run a dummy scrypt for unknown emails, and add optional 2FA for admins.

**Client-only admin page gate:**
- Risk: `app/admin/page.jsx` renders `components/admin-panel.jsx` with no server-side redirect; the page shell and JS are public and authorization relies on each API route (`authorizeAdmin`). One forgotten check in a future route exposes admin data.
- Files: `app/admin/page.jsx`, `lib/server/session.js` `authorizeAdmin`
- Current mitigation: Every current `/api/admin/*` handler calls `authorizeAdmin`.
- Recommendations: Add `middleware.ts` or a server layout that redirects non-admin users before rendering, and centralize route authorization.

**Database user has DDL privileges:**
- Risk: `scripts/setup-local-mysql.mjs` grants `CREATE, ALTER, INDEX, REFERENCES` to the runtime `ihsaan_app` user, and the app connects with it. A SQL-injection flaw or compromised dependency could alter/drop schema objects. Root credentials are prompted for setup (good) and `.env.local` is written `0600` (good).
- Files: `scripts/setup-local-mysql.mjs` lines ~75-85, `lib/server/db.js`
- Recommendations: Split migration credentials from runtime credentials; grant only DML at runtime.

**Client-trusted `paymentReference`/proof URLs:**
- Risk: `paymentReference` and `remittanceProof` are stored from client input; `proofImage` accepts any string starting with `/` or `http`, so arbitrary URLs/local paths can be stored and later rendered in admin `<img>`/download links. No ownership or content validation.
- Files: `app/api/checkout/route.js`, `app/api/courier/remittance/route.js`, `components/admin-panel.jsx` proof modal
- Recommendations: Allow only URLs produced by the upload endpoint, verify ownership, and disallow arbitrary external URLs.

---

## Performance Bottlenecks

**Storefront polling every 15 seconds per tab:**
- Problem: `components/store-context.jsx` calls `/api/storefront` on mount, every 15 s while visible, on `visibilitychange`, on `storage` events, and via `BroadcastChannel`. The endpoint runs three full `SELECT *` queries (`store_products`, `inventory`, `storefront_content`) with `no-store`.
- Files: `components/store-context.jsx` lines ~184-232, `app/api/storefront/route.js`
- Cause: Live-edit propagation was implemented as polling rather than revalidation/websocket.
- Improvement: Use `revalidateTag`/`unstable_cache` with on-demand revalidation after admin saves, or at least raise the interval and only poll on admin-editing sessions.

**Full-table scans in order lookups:**
- Problem: `/api/orders/track` uses `LOWER(o.email) = ?`, which cannot use the `orders_email_created_idx (email, created_at)` index. The courier lookup uses `WHERE o.public_id = ? OR o.courier_cn = ?` with no index on `courier_cn`. Account orders and admin lists are fine on customer index but tracked by email degrade linearly.
- Files: `app/api/orders/track/route.js` lines 88-96, `app/api/courier/remittance/route.js` lines 33-40, `database/schema.sql`
- Cause: Mixed-case storage plus functional predicates and missing indexes.
- Improvement: Store/compare lowercase email without `LOWER()`, add `(courier_cn)` index, and split the OR into a UNION.

**Large CSS and JS payloads on every page:**
- Problem: 11,235-line `app/globals.css` (plus imported legacy sheet) and a 2,578-line client storefront bundle are loaded on every route. All routes import the same component, so there is little route-level splitting. `unoptimized` is set on seven `next/image` usages and 13 MB + 7 MB MP4s autoplay on the homepage (`public/assets/videos/hero_bg.mp4`, `woman_used.mp4`), with duplicated `<video>` elements for fill/foreground.
- Files: `app/globals.css`, `css/style.css`, `components/storefront.jsx`, `components/site-chrome.jsx`, `public/assets/videos/`
- Cause: Single-bundle architecture and uncompressed media.
- Improvement: Split pages, purge CSS, use the Next image optimizer (remove `unoptimized`), compress/transcode videos (target <2 MB), serve one video element, and lazy-load below-the-fold media.

**Admin endpoint returns duplicated review sets and unbounded-ish lists:**
- Problem: `GET /api/admin` returns `pendingReviews`, `approvedReviews`, and the full `allReviews` (LIMIT 200), all orders (LIMIT 100) plus items/history, product sales, and counts in one response. The admin UI re-fetches all of it after every save via `refreshSavedViews`.
- Files: `app/api/admin/route.js` lines 60-235, `components/admin-panel.jsx` `refreshSavedViews`
- Improvement: Paginate/filter server-side, return only the requested tab, and apply optimistic updates instead of full reloads.

**Email sending is fire-and-forget and unqueued:**
- Problem: Checkout calls `sendOrderConfirmationEmail(...).catch(...)` without awaiting. On serverless/short-lived runtimes the promise may be dropped after the response, and SMTP has no pooling or retry. Failures are only logged.
- Files: `app/api/checkout/route.js` lines ~325-350, `lib/server/email.js` lines 12-68
- Improvement: Persist an outbox row and process it with a background worker/queue; add retries, delivery status, and alerting.

---

## Fragile Areas

**Checkout (`components/storefront.jsx` `CheckoutPage` + `app/api/checkout/route.js`):**
- Files: `components/storefront.jsx` lines 1441-1875, `app/api/checkout/route.js`
- Why fragile: Server recomputes prices/stock correctly in a transaction, but guest/account branches, three wallet paths, optional Stripe, coupon, WhatsApp toggles, and trust in client `paymentMethod`/`paymentReference` all interact. Payment gateway calls happen inside the DB transaction (JazzCash/EasyPaisa), holding row locks for the duration of an external HTTP call.
- Safe modification: Add characterization tests for each payment method before changing; move gateway calls outside the transaction; validate every payment state transition.
- Test coverage: None.

**Mobile navigation drawer (`components/site-chrome.jsx`):**
- Files: `components/site-chrome.jsx` lines 300-520
- Why fragile: React `menuOpen` state and the injected native controller both add/remove `.active`, `is-open`, and `modal-open`. The injected listeners include `touchend` with `preventDefault`, which can swallow link activation, and `bindDrawer` is retried at 50 ms and 300 ms. Any re-render can desync classes from state.
- Safe modification: Remove the inline script and rely on one React implementation; test on iOS Safari and Android Chrome with the drawer open/closed and navigation.
- Test coverage: None.

**Cart/wishlist state (`components/store-context.jsx`):**
- Files: `components/store-context.jsx`
- Why fragile: Depends on `localStorage`, unvalidated JSON shapes, `window.event` fallback in `animateFlyToCart`, and DOM ids (`cartBtn`, `.cartbtn`). Cart quantities are clamped to stock at add time but stale stock can remain in storage; price/coupon logic is duplicated between client and server.
- Safe modification: Validate persisted state, version the storage key, and centralize pricing math in a shared module used by both client and server.
- Test coverage: None.

**Order lifecycle (`app/api/admin/route.js`, `app/api/webhooks/stripe/route.js`, `database/schema.sql`):**
- Files: `app/api/admin/route.js`, `app/api/webhooks/stripe/route.js`, `database/schema.sql` (`orders`, `order_status_history`)
- Why fragile: Status and payment status are separate enums updated by different code paths; refunds, inventory restoration, and duplicate history are not coordinated. `ORDER_STATUS_TRANSITIONS` is unused. Any new status must be added in several places (schema enum, admin sets, UI labels, tracking stages, revenue SQL).
- Safe modification: Introduce a single state-machine module and transactional service functions; migrate enum changes with versioned migrations.
- Test coverage: None.

**Upload storage and serving:**
- Files: `app/api/admin/images/route.js`, `app/api/courier/remittance/route.js`, `app/api/uploads/[filename]/route.js`, `public/assets/uploads/`
- Why fragile: Three naming/validation conventions coexist (admin UUID names, remittance `remit-*` names, legacy `product image.png` with a space). The delete/reference logic already mismatches. Local disk writes do not work on read-only/serverless hosting.
- Safe modification: One upload service/module with shared whitelist and storage abstraction; migrate legacy files.
- Test coverage: None.

**Local MySQL setup and deployment story:**
- Files: `scripts/setup-local-mysql.mjs`, `lib/server/db.js`, `README.md`
- Why fragile: The app assumes MySQL on `127.0.0.1`, a writable project directory, and a `.env.local` file. `getDatabasePool()` caches a module-level pool; config changes require a restart. The README describes development-only behavior ("local database for development") while `next start` is production-shaped.
- Safe modification: Add environment validation at boot, use a connection URL, document deployment requirements, and test against a clean database.
- Test coverage: None.

**Polling/admin cache invalidation:**
- Files: `components/store-context.jsx`, `components/admin-panel.jsx` (`refreshSavedViews`), `app/api/storefront/route.js`
- Why fragile: Correctness of storefront refresh relies on `localStorage` revision keys, `BroadcastChannel`, and 15 s polling. Multiple admin tabs/devices can show stale data for a while and an interrupted poll silently keeps old content.
- Safe modification: Server-driven revalidation (tags) and explicit invalidation after writes.

---

## Scaling Limits

**Database capacity and pooling:**
- Current capacity: One local MySQL instance, `connectionLimit: 10`, `queueLimit: 0`, single process.
- Limit: Each Next process has at most 10 DB connections; external calls inside transactions (wallet gateways) hold connections; the 15 s polling multiplies by open tabs.
- Scaling path: Use a managed MySQL with connection proxy, reduce per-request queries, cache storefront reads, and move gateway calls out of transactions.

**Local filesystem uploads:**
- Current capacity: Whatever disk is available under `public/assets/uploads` (proof files up to 8 MB each, no quota, no cleanup).
- Limit: Disk exhaustion and inability to run on serverless/read-only filesystems; no multi-instance sharing.
- Scaling path: Object storage (S3/R2) with signed URLs, quotas, and lifecycle rules.

**Unbounded tables:**
- Current capacity: `user_sessions` and `password_resets` grow forever; expired rows are filtered but never deleted. Uploaded proof files likewise accumulate.
- Limit: Query/storage bloat over time, especially with repeated login/reset spam.
- Scaling path: Scheduled cleanup jobs and indexes (expiry indexes already exist) plus retention policies.

**Admin data loading:**
- Current capacity: Fixed `LIMIT 100` orders, `LIMIT 200` reviews, `LIMIT 250` account order rows; everything returned in one payload.
- Limit: Silent truncation gives incomplete reporting; larger stores cannot page or search server-side.
- Scaling path: Server-side pagination/filtering, aggregate queries, and summary endpoints.

**Search and tracking:**
- Current capacity: In-memory product filtering in the client (`components/site-chrome.jsx`, `components/storefront.jsx`); email/courier lookups scan tables.
- Limit: Doesn't scale beyond the three seeded products; unindexed lookups degrade with order volume.
- Scaling path: Server-side search, proper indexes, and a read replica for tracking endpoints.

---

## Dependencies at Risk

**Dual package managers / lockfile drift:**
- Risk: `package-lock.json` and `pnpm-lock.yaml` both present; only one is current. Reproducible builds are not guaranteed.
- Impact: Different transitive dependency versions across environments; supply-chain surface doubled.
- Migration plan: Choose npm (matches `node_modules`), delete `pnpm-lock.yaml`, add `packageManager` and `engines` fields.

**No Node/Next runtime pinning:**
- Risk: `next ^16.4.5`, `react ^19.2.0`, `nodemailer ^10.5.0`, `mysql2 ^3.24.6`, `stripe ^23.1.0` with caret ranges, no `engines`, no `.nvmrc`, no CI. Next 16 requires a modern Node LTS; older hosts fail at build/runtime.
- Impact: Builds can break on a fresh install or host upgrade without a code change.
- Migration plan: Pin exact versions, commit `.nvmrc`, run `npm ci` in CI, and enable Dependabot/Renovate with `npm audit`.

**Hand-rolled payment integrations:**
- Risk: JazzCash/EasyPaisa clients are bespoke `fetch` calls with unverified payload/hash conventions, inside DB transactions, and silently simulate success. No official SDK, no webhook signature verification, no sandbox/production switch enforced.
- Impact: Real payments may fail or be falsely recorded as paid; provider API changes break checkout silently.
- Migration plan: Use official gateway SDKs/hosted checkout, verify callbacks, add contract tests against sandbox.

**Orphaned Supabase artifacts:**
- Risk: SQL migrations target Postgres `auth.users`, RLS, and a `record_paid_order` function that no code calls. They may be applied accidentally by a future Supabase setup and conflict with the MySQL model.
- Impact: Confusing data model, false security assumptions (RLS is not active in MySQL).
- Migration plan: Delete `supabase/` and document MySQL as the only datastore.

**No error monitoring / logging dependency:**
- Risk: Failures are only `console.error` (e.g., webhook persistence, email failures, upload errors). There is no Sentry/structured logger/metrics, so production payment/order failures are invisible.
- Impact: Silent order loss, failed refunds, and email non-delivery.
- Migration plan: Add structured logging and an error tracker, plus alerting on webhook 5xx and checkout failures.

---

## Missing Critical Features

**Automated payment verification:**
- Problem: Bank/wallet payments are trusted from client input or simulation; only Stripe is verified.
- Blocks: Safe launch of non-card payment methods; accurate revenue reporting; fraud prevention.

**Refund/cancellation/restock workflow:**
- Problem: Refunds update order status inconsistently (no `payment_status`, no inventory restore); no customer-initiated cancel; no RMA/return flow.
- Blocks: Correct stock counts and revenue after refunds; customer trust.

**Rate limiting and bot protection:**
- Problem: No throttling on auth, tracking, contact, newsletter, reviews, or uploads.
- Blocks: Public launch without abuse; PII scraping prevention.

**Email verification and account recovery hardening:**
- Problem: Signup does not verify email; password reset tokens are not invalidated on password change; reset links are single-use only via a `used` flag without transactional locking.
- Blocks: Account trust and abuse prevention (fake reviews, spam accounts).

**Admin 2FA and server-side admin gate:**
- Problem: Admin access is password-only (or Google-linked) and the `/admin` route renders client-side before authorization.
- Blocks: Compliance and defense-in-depth for a store handling PII and payments.

**Privacy/data lifecycle controls:**
- Problem: No account deletion/export, no PII retention policy, no redaction in tracking, no consent/cookie handling, proofs never deleted.
- Blocks: GDPR-style requests and safe handling of customer data.

**Observability and operations:**
- Problem: No structured logs, metrics, health checks, backups, or deployment/CI configuration; setup is a manual root-password script.
- Blocks: Reliable production operation and incident response.

**Inventory reservation/expiry:**
- Problem: Checkout locks stock only for the transaction duration; abandoned Stripe sessions do not reserve inventory, and refunds/status changes do not reconcile it.
- Blocks: Overselling/underselling accuracy at scale.

---

## Test Coverage Gaps

**No tests exist.** `package.json` has no `test` script, and no `*.test.*`/`*.spec.*` files or test configs (`jest`, `vitest`, `playwright`) are present. There is also no ESLint/Prettier config or CI workflow.

**Untested critical areas:**

**Authentication and sessions:**
- What's not tested: signup/login/logout, password reset token expiry/reuse, session expiry, OAuth state/redirect handling, admin authorization.
- Files: `app/api/auth/route.js`, `app/api/auth/google/*`, `lib/server/session.js`, `lib/server/passwords.js`
- Risk: Auth regressions or privilege escalation go unnoticed.
- Priority: High.

**Checkout, payments, and inventory:**
- What's not tested: price/stock recalculation, coupon math, COD/bank/wallet/Stripe branches, transaction rollback, simulated success paths, webhook idempotency, refunds/restock.
- Files: `app/api/checkout/route.js`, `app/api/webhooks/stripe/route.js`, `lib/server/payments.js`, `lib/server/stripe.js`
- Risk: Financial loss, overselling, incorrect revenue.
- Priority: High.

**Order tracking and courier remittance:**
- What's not tested: authorization/PII exposure, lookup semantics, remittance state transitions, upload limits.
- Files: `app/api/orders/track/route.js`, `app/api/courier/remittance/route.js`, `app/courier/page.jsx`
- Risk: Data leaks and tampering.
- Priority: High.

**Admin operations:**
- What's not tested: product create/update/delete guards, image upload/delete/reference checks, order status transitions, review moderation, settings persistence.
- Files: `app/api/admin/route.js`, `app/api/admin/images/route.js`, `app/api/admin/settings/route.js`, `components/admin-panel.jsx`
- Risk: Destructive actions with no regression safety.
- Priority: High.

**UI flows:**
- What's not tested: mobile drawer behavior, cart persistence/corruption recovery, checkout form validation, tracking page states, responsive layout.
- Files: `components/site-chrome.jsx`, `components/store-context.jsx`, `components/storefront.jsx`
- Risk: Customer-facing breakage, especially on mobile.
- Priority: Medium.

**Email templates and deliverability:**
- What's not tested: contact/order/reset rendering, escaping, bank-detail consistency, SMTP failure handling.
- Files: `lib/server/email.js`, `scripts/test-smtp.mjs` (manual only)
- Risk: Phishing-style injection and wrong payment instructions.
- Priority: Medium.

**Database setup/migrations:**
- What's not tested: idempotent re-runs, schema drift, privilege assumptions.
- Files: `scripts/setup-local-mysql.mjs`, `database/schema.sql`
- Risk: Broken environments and unreproducible deployments.
- Priority: Medium.

---

*Concerns audit: 2026-12-10*
