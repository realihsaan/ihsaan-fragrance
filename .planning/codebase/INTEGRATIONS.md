# External Integrations

**Analysis Date:** 2026-12-10

## APIs & External Services

### Payments

**Stripe (card payments):**
- Purpose: Hosted Stripe Checkout for card orders. Card data never touches the application.
- SDK: `stripe@23.1.0`, server-side only (`lib/server/stripe.js:5`).
- Checkout creation: `app/api/checkout/route.js:114-162`
  - `mode: "payment"`, `payment_method_types: ["card"]`
  - Line items use `currency: "usd"` (`app/api/checkout/route.js:124`)
  - Shipping rate also uses `currency: "usd"` (`app/api/checkout/route.js:148`)
  - Shipping address collection is restricted by `STRIPE_ALLOWED_COUNTRIES`; the value must be a comma-separated list of ISO two-letter codes or checkout throws (`lib/server/stripe.js:13-24`)
  - Promotion codes, billing address, phone collection, and success/cancel URLs are configured in `app/api/checkout/route.js:138-157`
- Success-page verification: `app/api/orders/session/route.js` retrieves the Checkout Session directly from Stripe using `session_id`.
- Webhook: `app/api/webhooks/stripe/route.js` (see Webhooks section).
- Required configuration:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `APP_URL` (must be HTTPS outside `localhost`/`127.0.0.1`, `lib/server/stripe.js:26-37`)
  - `STRIPE_ALLOWED_COUNTRIES`

**JazzCash (mobile wallet):**
- Purpose: Direct JazzCash MWALLET payment from checkout.
- Client: custom HTTPS `fetch` implementation, no SDK (`lib/server/payments.js:80-148`).
- Endpoints:
  - Production: `https://payments.jazzcash.com.pk/ApplicationAPI/API/2.0/Purchase/DoMWalletTransaction`
  - Sandbox: `https://sandbox.jazzcash.com.pk/ApplicationAPI/API/2.0/Purchase/DoMWalletTransaction`
  - Selected by `JAZZCASH_ENVIRONMENT` (`lib/server/payments.js:112-114`)
- Authentication: HMAC-SHA256 `pp_SecureHash` over `salt & sorted field values`, uppercase hex (`lib/server/payments.js:71-75`).
- Configuration:
  - `JAZZCASH_MERCHANT_ID`
  - `JAZZCASH_PASSWORD`
  - `JAZZCASH_INTEGRITY_SALT`
  - `JAZZCASH_ENVIRONMENT` (`production` or anything else for sandbox)
- Amount behavior: `pp_Amount` receives `amountCents` directly (`lib/server/payments.js:96`), e.g. 12000 for a 120-unit order.
- Fallback: if credentials or mobile number are missing, or the live API throws, returns a simulated success with a generated `JC-...` reference (`lib/server/payments.js:140-147`).

**EasyPaisa (mobile wallet):**
- Purpose: Direct EasyPaisa mobile-account transaction from checkout.
- Client: custom HTTPS `fetch`, no SDK (`lib/server/payments.js:153-203`).
- Endpoints:
  - Production: `https://easypay.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction`
  - Sandbox: `https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction`
  - Selected by `EASYPAISA_ENVIRONMENT` (`lib/server/payments.js:161-163`)
- Authentication: `Credentials: <storeId>:<hashKey>` header (`lib/server/payments.js:175`).
- Amount behavior: converts cents to a decimal PKR string with `(amountCents / 100).toFixed(2)` (`lib/server/payments.js:160`).
- Configuration:
  - `EASYPAISA_STORE_ID`
  - `EASYPAISA_HASH_KEY`
  - `EASYPAISA_ENVIRONMENT`
- Fallback: missing credentials or API exceptions return a simulated success with an `EP-...` reference (`lib/server/payments.js:196-203`).

**Bank transfer (manual):**
- Purpose: Manual IBFT/deposit instructions shown at checkout and in confirmation email.
- No external API. Details are read in this order: environment variable, then `store_settings` table, then hardcoded defaults.
  - `BANK_NAME`, `BANK_ACCOUNT_TITLE`, `BANK_ACCOUNT_NUMBER`, `BANK_IBAN`, `BANK_BRANCH` (`lib/server/payments.js:42-59`)
  - Database-backed settings: `store_settings` rows seeded in `database/schema.sql:35-49`
- Admins edit these values through `app/api/admin/settings/route.js` and the admin panel.

**Mobile-wallet merchant display:**
- `WALLET_MERCHANT_NAME`, `WALLET_MERCHANT_MOBILE`, with database fallbacks from `store_settings` (`lib/server/payments.js:61-66`).

**Cash on Delivery (COD):**
- No external provider. `cash_on_delivery` is the default method (`app/api/checkout/route.js:58`); order and payment remain `pending` until fulfilment.

### Email

**SMTP (any provider):**
- Library: `nodemailer@10.5.0` (`lib/server/email.js:8`).
- Configuration: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, `SMTP_FROM` (`lib/server/email.js:11-47`).
- Connection behavior:
  - Transport is created only when host, user, and password are all present.
  - Port defaults to 587; `SMTP_SECURE` defaults to `true` only when port is 465 (`lib/server/email.js:12-24`).
  - Timeouts: 10s connection/greeting, 15s socket.
- Simulation fallback: when SMTP is not configured, `sendEmail` logs `[Email Simulation] To: ...` and returns `{ simulated: true, success: true }` without sending (`lib/server/email.js:49-53`).
- Messages sent:
  - Order confirmation/invoice with embedded logo and product images (`lib/server/email.js:72-435`)
  - Password reset link, valid for 1 hour (`lib/server/email.js:437-465`; token created in `app/api/auth/route.js:70-87`)
  - Contact-form inquiry to `LOCAL_ADMIN_EMAIL`, fallback `admin@ihsaan.local` (`lib/server/email.js:467-484`)
- Attachments are read from the local filesystem (`public/assets/images/logo-ring.png`, product images under `public/`) and embedded with CID.
- Verification script: `scripts/test-smtp.mjs`, exposed as `npm run test:smtp`. It parses `.env.local` manually and can send a test order email.
- No SendGrid, Resend, Postmark, Mailgun, or other email API integration exists.

### Identity

**Google OAuth 2.0 / OpenID Connect:**
- Optional social sign-in; button rendered in `components/account-panel.jsx:24-27` pointing to `/api/auth/google`.
- Authorization request: `app/api/auth/google/route.js:42-49`
  - Endpoint: `https://accounts.google.com/o/oauth2/v2/auth`
  - Scopes: `openid email profile`
  - `access_type=online`, `prompt=select_account`
  - CSRF state stored in HttpOnly cookie `google_oauth_state` for 10 minutes; return path stored in `google_oauth_return_to`
- Callback: `app/api/auth/google/callback/route.js`
  - Token exchange: `https://oauth2.googleapis.com/token` (`app/api/auth/google/callback/route.js:43`)
  - Profile: `https://www.googleapis.com/oauth2/v3/userinfo` (`app/api/auth/google/callback/route.js:64`)
  - Finds an existing MySQL user by email or creates a customer with a random scrypt password, then creates a local session (`app/api/auth/google/callback/route.js:79-103`)
  - No Google access/refresh token is stored
- Configuration:
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - Redirect URI must be exactly `${APP_URL}/api/auth/google/callback`
- Missing/placeholder `GOOGLE_CLIENT_ID` redirects to `/account?google_error=not_configured` (`app/api/auth/google/route.js:16-21`).

### Messaging

**WhatsApp (click-to-chat only):**
- The admin panel builds `https://wa.me/<digits>?text=<message>` links for customer orders (`components/admin-panel.jsx:87`).
- No WhatsApp Business API, Meta Graph API, or message-sending integration exists.
- Checkout stores `has_whatsapp` and `whatsapp_number` on orders (`app/api/checkout/route.js:70-72,271-281`).

### Shipping & Courier

- No courier or shipping-carrier API integration (no TCS, Leopards, M&P, DHL, etc.).
- Orders store `courier_name` and `courier_cn` manually.
- The courier portal (`app/courier/page.jsx`) calls internal `GET/POST /api/courier/remittance` (`app/api/courier/remittance/route.js`), which reads/writes MySQL and stores remittance proof images on local disk. It is not a live carrier tracking feed.
- Customer tracking (`app/api/orders/track/route.js`) is database status history only.

### SEO & Discovery

- JSON-LD `PerfumeStore` and `WebSite` schemas are emitted in `app/layout.jsx:74-114`.
- `app/sitemap.js` and `app/robots.js` serve `/sitemap.xml` and `/robots.txt`; the canonical domain `https://maisonihsaanali.com` is hardcoded in both.
- No external SEO, search, or indexing service is integrated.

### Analytics & Error Tracking

- None detected. No Google Analytics/GTM, Meta Pixel, Hotjar, Sentry, PostHog, Mixpanel, or OpenTelemetry dependencies or snippets exist.
- No outbound webhook/event pipeline for analytics.

## Data Storage

### Databases

**MySQL 8 (`ihsaan_fragrance`):**
- Client: `mysql2/promise` pool (`lib/server/db.js:5-23`)
  - Host/port/database/user/password from `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
  - Pool: 10 connections, unlimited queue, `decimalNumbers: true`, `timezone: "Z"`
  - Pool is a module-level singleton; throws if any required variable is missing.
- Schema: `database/schema.sql` (198 lines, 12 tables)

| Table | Purpose | Defined at |
|-------|---------|------------|
| `store_products` | Product catalogue, copy, image path, position | `database/schema.sql:1` |
| `inventory` | Per-product stock with FK to products | `database/schema.sql:15` |
| `storefront_content` | Editable hero/lifestyle/note media and copy | `database/schema.sql:22` |
| `store_settings` | Bank and wallet merchant details | `database/schema.sql:35` |
| `users` | Customers and admins, scrypt password hashes, role | `database/schema.sql:51` |
| `user_sessions` | SHA-256 hashed session tokens with expiry | `database/schema.sql:62` |
| `password_resets` | SHA-256 hashed reset tokens, one-hour expiry, used flag | `database/schema.sql:72` |
| `orders` | Order totals, payment/courier/remittance fields, Stripe IDs | `database/schema.sql:84` |
| `order_items` | Line items with unit/subtotal/total cents | `database/schema.sql:126` |
| `order_status_history` | Status transitions with actor and timestamp | `database/schema.sql:139` |
| `product_reviews` | Moderated reviews, verified-purchase flag | `database/schema.sql:151` |
| `newsletter_subscribers` | Newsletter email list | `database/schema.sql:170` |

- Migration approach: no migration framework. `scripts/setup-local-mysql.mjs` applies `database/schema.sql` plus idempotent `ALTER TABLE` checks for evolving columns (`scripts/setup-local-mysql.mjs:90-226`).
- Setup creates `ihsaan_app@127.0.0.1` with grants `SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES` on the database (`scripts/setup-local-mysql.mjs:81-87`). The app user can only connect from localhost.
- The database is local/self-managed. There is no managed database provider, connection pooler, read replica, or backup configuration in the repo.
- Legacy PostgreSQL migrations in `supabase/migrations/` are not used at runtime and have no corresponding dependency.

### File Storage

**Local filesystem only:**
- Admin media uploads: `public/assets/uploads/`
  - 5 MB max, JPEG/PNG/WebP/AVIF (`app/api/admin/images/route.js:10-21`)
  - Random UUID filenames; writes with exclusive flag (`app/api/admin/images/route.js:88-91`)
  - Served through `app/api/uploads/[filename]/route.js` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`
- Courier remittance proof images: same directory, 8 MB max, data-URL upload (`app/api/courier/remittance/route.js:89-110`)
- No S3, R2, GCS, Cloudinary, or other object storage.

### Caching & Client State

- No Redis, Memcached, or external cache.
- In-process singletons: MySQL pool (`lib/server/db.js:3-4`), Stripe client (`lib/server/stripe.js:3-4`), Nodemailer transport (`lib/server/email.js:5-6`).
- Browser state: cart, coupon, and wishlist stored in `localStorage` with prefix `ihsaan-` (`components/store-context.jsx:7-17`), keys include `ihsaan-cart`, `ihsaan-coupon`, and `ihsaan-wish`.
- Session state: HttpOnly cookie `ihsaan_session` (`lib/server/session.js:5`).
- Storefront API responses are explicitly dynamic/no-store (`app/api/storefront/route.js:5-7`); uploads are also no-store.

## Authentication & Identity

**Auth Provider:**
- Custom MySQL authentication. No Supabase Auth, NextAuth/Auth.js, Clerk, Auth0, or Firebase.

**Implementation:**
- Passwords: Node `crypto.scrypt` with a 16-byte random salt and 64-byte derived key, stored as `scrypt:<saltHex>:<hashHex>`; verification uses `timingSafeEqual` (`lib/server/passwords.js:6-18`).
- Sessions: 32 random bytes (64 hex chars) generated per login, SHA-256 hash stored in `user_sessions`, 14-day expiry (`lib/server/session.js:5-6,33-48`). Cookie is HttpOnly, SameSite=Lax, `Secure` in production.
- Roles: `customer` and `admin` columns on `users`; admin APIs call `authorizeAdmin()` and return 401/403 (`lib/server/session.js:58-63`).
- Registration/login/password reset are handled by `app/api/auth/route.js` (actions: `signup`, `login`, `logout`, `profile`, `forgot_password`, `reset_password`).
- Password reset emails link to `${APP_URL}/account?reset_token=...`; tokens are single-use and expire after one hour (`app/api/auth/route.js:70-115`).
- Google OAuth is the only federated identity option and maps into the same local `users`/`user_sessions` tables.

**Admin access:**
- `/admin` UI is gated through `app/api/admin/route.js`, `app/api/admin/images/route.js`, and `app/api/admin/settings/route.js`, all using the same session cookie and role check.

## Monitoring & Observability

**Error Tracking:**
- None. No Sentry, Bugsnag, Rollbar, or equivalent.

**Logs:**
- `console.error` and `console.log` to stdout/stderr, for example in `app/api/checkout/route.js`, `lib/server/payments.js`, `lib/server/email.js`, and all route handlers.
- Email simulation and failed SMTP sends are logged.
- No structured logging, request IDs, metrics, or tracing.

**Health checks:**
- `GET /api/auth` pings MySQL with `SELECT 1` and returns `configured` plus the current user (`app/api/auth/route.js:21-28`, `lib/server/db.js:25-28`). This is the only built-in health endpoint.

## CI/CD & Deployment

**Hosting:**
- Not encoded in the repository. The app expects a self-hosted Node.js process and a reachable MySQL server.

**CI Pipeline:**
- None. No `.github/workflows/`, GitLab CI, CircleCI, Jenkins, or other pipeline config.
- Git remote is GitHub (`https://github.com/realihsaan/ihsaan-fragrance.git`), but deployment is manual.

**Runtime/deploy shape:**
- Build: `npm run build` (Next/Turbopack).
- Start: `npm run start` -> `next start -p 3001` (port 3001 is hardcoded in `package.json:9`).
- No `Dockerfile`, `docker-compose.yml`, `vercel.json`, `netlify.toml`, or standalone output config.
- Uploads and courier proofs require a persistent writable filesystem, which rules out immutable/serverless hosts without refactoring storage.
- Database schema changes are applied by `npm run db:setup`, not automatically on deploy.

## Environment Configuration

**Required for core operation:**
- `MYSQL_HOST`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
- `MYSQL_PORT` (optional; defaults to 3306)
- `APP_URL` (required for Stripe, Google OAuth, and email links; must be HTTPS outside localhost)
- `LOCAL_ADMIN_EMAIL` (contact-form recipient; fallback `admin@ihsaan.local`)
- `NEXT_PUBLIC_STORE_CURRENCY` (default `PKR`)
- `NEXT_PUBLIC_STORE_CURRENCY_SYMBOL` (default `Rs. `)

**Payment configuration:**
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_ALLOWED_COUNTRIES`
- JazzCash: `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_INTEGRITY_SALT`, `JAZZCASH_ENVIRONMENT`
- EasyPaisa: `EASYPAISA_STORE_ID`, `EASYPAISA_HASH_KEY`, `EASYPAISA_ENVIRONMENT`
- Bank display overrides: `BANK_NAME`, `BANK_ACCOUNT_TITLE`, `BANK_ACCOUNT_NUMBER`, `BANK_IBAN`, `BANK_BRANCH`
- Wallet display overrides: `WALLET_MERCHANT_NAME`, `WALLET_MERCHANT_MOBILE`

**Email configuration:**
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, `SMTP_FROM`

**Google OAuth configuration:**
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

**Setup-only variables (read by `scripts/setup-local-mysql.mjs`):**
- `MYSQL_ROOT_PASSWORD`, `MYSQL_SETUP_HOST`, `MYSQL_SETUP_PORT`, `MYSQL_SETUP_USER`, `LOCAL_ADMIN_PASSWORD`

**Secrets location:**
- `.env.local` exists in the project root with mode `0600`; it is gitignored (`.gitignore:8-10`) and is written/updated by `npm run db:setup` with generated MySQL app credentials and local admin credentials.
- `.env.example` exists as a placeholder template.
- No secret manager, vault, or encrypted env store is used.
- Never commit `.env.local`; rotate Stripe, Google, SMTP, JazzCash, and EasyPaisa credentials if they are exposed.

## Webhooks & Callbacks

**Incoming:**
- `POST /api/webhooks/stripe` (`app/api/webhooks/stripe/route.js`)
  - Verifies the `stripe-signature` header with `STRIPE_WEBHOOK_SECRET`; rejects unsigned/invalid requests with 400 (`app/api/webhooks/stripe/route.js:137-150`).
  - Handles:
    - `checkout.session.completed` (when `payment_status === "paid"`)
    - `checkout.session.async_payment_succeeded` (when paid)
    - `charge.refunded`
  - Event branches: `app/api/webhooks/stripe/route.js:152-177`.
  - On a paid session: re-fetches the session and line items, inserts the order and items in a MySQL transaction, decrements stock, and records status history. If stock is insufficient, the order is saved as `inventory_issue` and Stripe is refunded automatically with idempotency key `inventory-refund-<sessionId>` (`app/api/webhooks/stripe/route.js:8-135`).
  - On `charge.refunded`: updates matching order status to `refunded` by payment intent ID.
  - Configure the endpoint at `${APP_URL}/api/webhooks/stripe`.
- Google OAuth redirect: `GET /api/auth/google/callback` is the registered OAuth redirect URI, not a data webhook.
- No inbound callbacks exist for JazzCash, EasyPaisa, couriers, or email providers; wallet results are synchronous API responses only.

**Outgoing:**
- Stripe API via SDK: Checkout Session create/retrieve, line-item listing, refunds.
- JazzCash: HTTPS POST to production or sandbox MWALLET endpoint.
- EasyPaisa: HTTPS POST to production or sandbox MA-transaction endpoint.
- Google: token exchange and userinfo requests during OAuth callback.
- SMTP: outbound mail via Nodemailer.
- No generic outbound webhook dispatcher.

## Integration Caveats

- **Currency split:** Stripe Checkout and its shipping rate are hardcoded to `usd` (`app/api/checkout/route.js:124,148`), while the storefront defaults to `PKR`/`Rs.` (`components/catalog.js:75-79`) and local orders insert currency `'pkr'` (`app/api/checkout/route.js:276`). Card totals can therefore differ from displayed storefront prices until currency handling is unified.
- **Wallet simulator:** With missing JazzCash/EasyPaisa credentials, `processJazzCashPayment` and `processEasyPaisaPayment` return `success: true` with synthetic references, and checkout marks the order `payment_status = "paid"` (`app/api/checkout/route.js:242-270`). Treat any wallet payment as unverified unless live credentials and response validation are confirmed.
- **Bank transfer auto-marked paid:** Bank-transfer orders are created with `payment_status = "paid"` at checkout even though funds have not been verified (`app/api/checkout/route.js:238-242`). Admin verification fields exist in the schema but are not enforced before this status is set.
- **SMTP simulation:** Order confirmation and password-reset functions return success when SMTP is absent, so missing email configuration fails silently from the caller's perspective.
- **Local disk dependency:** Admin images and courier proofs are written to `public/assets/uploads/` and served by an application route. Any multi-instance or ephemeral deployment will lose or split uploads without shared storage.
- **No courier tracking API:** Tracking and courier remittance data are entirely database-backed; "live tracking" reflects manual status updates.
- **Hardcoded domains:** Canonical URLs in metadata, sitemap, robots, and JSON-LD use `https://maisonihsaanali.com`, independent of `APP_URL`.
- **Legacy Supabase migrations:** `supabase/migrations/*.sql` describe a prior PostgreSQL/Supabase design and are not executed by any script or runtime code.

---

*Integration audit: 2026-12-10*
