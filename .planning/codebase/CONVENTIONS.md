# Coding Conventions

**Analysis Date:** 2026-12-10

## Scope and Baseline

- JavaScript-only codebase: `.js`, `.jsx`, and `.mjs` files. No TypeScript, `tsconfig.json`, or JSDoc typing layer.
- Active stack: Next.js App Router (`app/`), React 19 client components (`components/`), Node server helpers (`lib/server/`), MySQL schema (`database/schema.sql`).
- **No ESLint, Prettier, Biome, or EditorConfig configuration exists.** Conventions below are observed patterns and must be matched manually.
- `AGENTS.md` requires reading the bundled Next.js docs under `node_modules/next/dist/docs/` before writing code; this Next.js version has breaking changes versus common training data.
- Two code generations coexist:
  - Active Next.js code: `app/`, `components/`, `lib/server/`, `scripts/`.
  - Legacy static-store code: `js/main.js` (compressed single-line vanilla JS), `js/products.js`, `css/style.css` (imported by `app/globals.css`). The `js/*` files are not imported by the Next.js app. Do not extend legacy JS for app features.

## Naming Patterns

**Files and directories:**
- Route files use App Router reserved names: `app/*/page.jsx`, `app/layout.jsx`, `app/not-found.jsx`, `app/api/**/route.js`, dynamic segment `app/api/uploads/[filename]/route.js`.
- Component files are kebab-case and export PascalCase components: `components/site-chrome.jsx` → `SiteChrome`, `components/admin-panel.jsx` → `AdminPanel`, `components/account-panel.jsx` → `AccountPanel`, `components/storefront.jsx` → `Storefront`.
- Server modules are lowercase domain names under `lib/server/`: `db.js`, `session.js`, `passwords.js`, `email.js`, `payments.js`, `stripe.js`, `admin.js`.
- Scripts are kebab-case `.mjs`: `scripts/setup-local-mysql.mjs`, `scripts/test-smtp.mjs`.
- Database tables/columns are snake_case plural: `store_products`, `order_items`, `order_status_history`, `newsletter_subscribers`, `storefront_content`, `password_resets`.

**Functions:**
- camelCase, verb-first: `getDatabasePool`, `pingDatabase`, `getCurrentUser`, `createSession`, `clearSession`, `authorizeAdmin`, `sendOrderConfirmationEmail`, `sendPasswordResetEmail`, `getBankDetailsAsync`, `getWalletMerchant`, `storefrontImageUrl`, `mapProduct`, `responseForAuthorization`.
- React components are PascalCase: `StoreProvider`, `SiteChrome`, `ProductCard`, `ProductGrid`, `AdminOrderCard`, `GoogleButton`, `Logo`.
- Internal page components in `components/storefront.jsx` use a `Page` suffix: `HomePage`, `ShopPage`, `ProductPage`, `CartPage`, `CheckoutPage`, `WishlistPage`, `OrderPage`, `TrackPage`, `ContactPage`, `StoryPage`, `PoliciesPage`, `NotFoundPage`.
- Boolean helpers use `is`/`has` prefixes: `isValidProductId`, `isValidImageReference`, `isValidProduct`, `hasWhatsapp`, `isCustomer`, `isWish`, `isBank`, `isCod`.
- Event handlers use `submitX`, `handleX`, `saveX`, `verifyX`, or bare verbs: `submitAuth`, `submitForgotPassword`, `saveProfile`, `signIn`, `signOut`, `loadOrders`, `handleLookup`, `handleSubmitRemittance`, `subscribe`, `send`, `add`, `setQuantity`, `toggleWish`, `applyCoupon`.
- Inline JSX handlers are arrow functions with a named `event`/`e` parameter; `e` is used only in tight UI handlers.

**Variables and constants:**
- camelCase locals and props. Money is held as **integer cents** with a `Cents` suffix (`totalCents`, `subtotalCents`, `shippingCents`, `unitPriceCents`, `discountCents`, `remittanceAmountCents`). Display strings use a `Formatted` suffix (`totalFormatted`, `subtotalFormatted`, `shippingFormatted`). Divide by 100 only at the presentation boundary.
- Module constants are UPPER_SNAKE: `EMAIL`, `MAX_ORDER_QUANTITY`, `VALID_PAYMENT_METHODS`, `COOKIE_NAME`, `SESSION_DAYS`, `UPLOAD_NAME`, `SETTING_DEFAULTS`, `PAYMENT_METHODS`, `MAX_FILE_SIZE`, `MIME_EXTENSIONS`, `VALID_KEYS`, `CONTENT_KEYS`, `ORDER_STATUS_TRANSITIONS`, `SECTIONS`, `EMPTY_PRODUCTS`, `EMPTY_NEW_PRODUCT`, `NEXT_ORDER_STATUS`, `ORDER_STATUS_CONFIG`, `ORDER_STATUS_TABS`, `FORMULATION_SPECS`, `PRODUCT_THEMES`.
- Product IDs are lowercase slugs matching `/^[a-z0-9_-]{1,16}$/` (`edp`, `edt`, `ext`, generated `p<uuid-slice>`).
- Public order IDs are `IH` + 10 uppercase hex chars (`IH90D7D9FD02` style).
- Browser storage keys use the `ihsaan-` prefix (`STORAGE_PREFIX` in `components/store-context.jsx`; legacy `js/main.js` matches).
- Environment variables are UPPER_SNAKE. Only `NEXT_PUBLIC_*` values may be read from shared/client code (`NEXT_PUBLIC_STORE_CURRENCY`, `NEXT_PUBLIC_STORE_CURRENCY_SYMBOL` in `components/catalog.js`).

**Types/shapes:**
- Database rows are snake_case; API responses are camelCase. Mapping is manual in each route (`mapProduct`, `publicUser`, storefront content mapper) — do not return raw DB rows with internal fields.
- Authenticated user object intentionally mimics a Supabase-style shape: `{ id, email, role, user_metadata: { full_name, phone } }` (`lib/server/session.js`, `app/api/auth/route.js`).
- Account action strings are lowercase snake_case: `login`, `signup`, `logout`, `profile`, `forgot_password`, `reset_password`.

## Code Style

**Formatting (enforced by convention only):**
- 2-space indentation; never tabs.
- Double quotes for all strings in active code (0 single-quoted import lines across `app/`, `components/`, `lib/`).
- Semicolons at statement ends.
- Trailing commas in multiline arguments, arrays, objects, and parameter lists.
- Parentheses around single arrow parameters: `(event) => ...`.
- JSX props on separate lines when a tag has more than ~3 props; short tags may be one line.
- Long single-line JSX is common in `components/storefront.jsx` (e.g. checkout fields); follow the surrounding block rather than reformatting.
- Template literals for SQL, email HTML, and computed class names.
- Legacy `js/main.js` is deliberately compressed (single line, no semicolons); do not use it as a style reference.

**Linting:**
- Not configured. There is no lint script. Match the nearest file and keep changes minimal.

**Language choices:**
- `async`/`await` everywhere; `.then()` is reserved for fire-and-forget chains (e.g. email dispatch in `app/api/checkout/route.js`).
- No classes, no decorators, no TypeScript. Prefer function declarations for exported functions and components.
- Optional chaining and nullish coalescing are used freely (`body?.product`, `pool ||=`, `user?.user_metadata?.full_name`).
- `||` is used for defaulting; be aware this also replaces valid falsy values (e.g. `0`).

## Import Organization

Observed ordering (follow it):
1. Node builtins with the `node:` prefix: `node:crypto`, `node:fs`, `node:fs/promises`, `node:path`, `node:util`.
2. Next.js: `next/server`, `next/headers`, `next/navigation`, `next/link`, `next/image`.
3. Third-party packages: `mysql2/promise`, `nodemailer`, `stripe`.
4. React hooks: `react`.
5. Local relative imports.

Examples: `app/api/checkout/route.js`, `lib/server/email.js`, `components/site-chrome.jsx`.

**Path rules:**
- Relative paths only. There are no path aliases (`@/`) and no `jsconfig.json`.
- `.js` extensions are usually omitted, but `lib/server/email.js` imports `./payments.js` and scripts import `../lib/server/email.js` with extensions. Match the file you are editing.
- `"use client";` must be the first line, followed by a blank line, in client components (`components/store-context.jsx`, `components/storefront.jsx`, `components/site-chrome.jsx`, `components/admin-panel.jsx`, `components/account-panel.jsx`, `app/courier/page.jsx`).
- Shared business constants are imported from `components/catalog.js` into server routes (`app/api/checkout/route.js` imports `COUPONS`, `SHIPPING`, `money`). This is the single source for catalogue defaults, shipping, coupons, and currency formatting.
- Scripts that depend on env vars use dynamic `import()` after loading `.env.local` (`scripts/test-smtp.mjs`).

## API Route Conventions

- Every route declares `export const runtime = "nodejs";` (all files under `app/api/`).
- Cacheable-by-nobody endpoints also declare `export const dynamic = "force-dynamic";` and `export const revalidate = 0;` (`app/api/storefront/route.js`, `app/api/uploads/[filename]/route.js`).
- HTTP methods are named exports: `GET`, `POST`, `PATCH`, `DELETE`. Related methods for one resource live in the same `route.js` (`app/api/admin/route.js`, `app/api/reviews/route.js`).
- JSON parsing is guarded:
  ```js
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  ```
  followed by an object/array shape check and field-level validation.
- Validation is hand-written: `typeof` checks, regex, `Number.isSafeInteger`, length bounds, allowlists (`VALID_PAYMENT_METHODS`, `VALID_STATUSES`, `VALID_KEYS`). No validation library (no zod/yup).
- Error responses are always `NextResponse.json({ error: "..." }, { status })`. Success returns a domain-shaped object, often with a boolean flag (`{ created: true, product }`, `{ updated: true }`, `{ submitted: true }`).
- Status codes in use: `201` create, `202` accepted, `400` validation, `401` unauthenticated, `402` payment required, `403` forbidden, `404` missing, `409` conflict/stock, `500` unexpected, `503` database/service unavailable. DB unavailability consistently maps to `503`.
- Auth helpers:
  - Admin: `authorizeAdmin()` from `lib/server/admin.js` returns `{ user }` or `{ error, status }`; routes convert with `responseForAuthorization(auth)`.
  - Customer: `getCurrentUser()` from `lib/server/session.js`, then `user.role === "customer"` checks.
- SQL is always parameterized with `?` and `pool.execute(sql, params)`. `pool.query` is used only for constant SELECTs without user input (admin aggregate queries). `IN (...)` lists are built from generated placeholders, never interpolated values.
- Multi-step writes use a connection and transaction; every path rolls back on failure and releases in `finally`:
  ```js
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // ...
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  ```
- Side effects such as confirmation email are fired after commit and must not fail the request: `.catch((err) => console.error(...))`.
- Uploads validate MIME → extension via `MIME_EXTENSIONS`, enforce 5 MB (`MAX_FILE_SIZE`), and write with `{ flag: "wx" }` under `public/assets/uploads` (`app/api/admin/images/route.js`).

## Error Handling

**Server:**
- Wrap handlers in `try/catch`; return early for validation/auth failures.
- Empty `catch {}` is acceptable only for JSON parsing, optional settings-table reads, and localStorage reads.
- Log with context and no secrets: `console.error("Could not load admin data:", error)`.
- Translate low-level errors into friendly, actionable messages (`"Local MySQL is not ready. Run npm run db:setup."`).
- Preserve special cases: duplicate email → `409`, insufficient stock → `409`, missing product → `404`, Stripe not configured → `503`.

**Client:**
- Standard fetch flow in `components/account-panel.jsx`, `components/admin-panel.jsx`, `components/storefront.jsx`, `app/courier/page.jsx`:
  ```js
  const response = await fetch("/api/...", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Fallback message.");
  ```
  Catch sets a state message; never surface raw errors.
- Validate forms before the request (email regex, password length 8–128, phone 7–50, name lengths) and show inline messages.
- Use `role="alert"` for errors, `role="status"`/`aria-live="polite"` for progress and toast messages.
- `window.confirm` is used only for destructive admin actions (delete image/product/review) and `window.alert` only for oversized payment-slip uploads in `components/admin-panel.jsx`; prefer state-driven messages for new UI.

**Graceful degradation patterns to preserve:**
- Email transport absent → log `[Email Simulation]` and report success (`lib/server/email.js`).
- JazzCash/EasyPaisa credentials absent or API failure → simulator result (`lib/server/payments.js`).
- Missing `store_settings` table → env/default fallback (`lib/server/payments.js`).
- Storefront API failure → `DEFAULT_CONTENT`/`PRODUCTS` fallback and a toast (`components/store-context.jsx`).
- localStorage failure → toast rather than crash.

## Logging

- No logging framework. Server errors use `console.error` with a short action prefix; scripts print formatted progress lines and emoji status markers.
- Never log credentials, tokens, full request bodies, or environment values. `scripts/test-smtp.mjs` masks the SMTP password as `********`.
- Client-side `console.error` is limited to non-fatal refresh failures in `components/admin-panel.jsx`.
- Do not add `console.log` to request handlers; use `console.error` only.

## Comments

- Comments explain non-obvious intent or fallbacks, not restatable code.
- JSX section markers are common: `{/* Toolbar: Advance Fulfillment & Status Switchers */}`, `{/* Remittance Settlement Card */}`.
- SQL gets inline rationale for business rules (e.g. `REVENUE_STATUS_SQL` explanation in `app/api/admin/route.js`).
- `/** ... */` blocks document payment hash and simulator helpers in `lib/server/payments.js`; this is the closest thing to API docs in `lib/`.
- First-line file comments exist in legacy `js/products.js` only.

## Function Design

- Prefer many small named helpers over deep inline logic (`isValidProduct`, `mapProduct`, `responseForAuthorization`, `storefrontImageUrl`, `formatAdminMoney`, `getWhatsAppLink`, `initialSections`).
- Guard clauses at the top; avoid nested conditionals where an early return works.
- Default parameters for optional values (`quantity = 1`, `attachments = []`, `fallback`).
- Return plain objects, not tuples. Transactions and multi-value fetches use `Promise.all` with destructuring.
- Keep currency math in integer cents until formatting; `money()` in `components/catalog.js` handles PKR vs other currencies.
- Large components (2,000+ lines) are a known pattern: `components/storefront.jsx` (2,578 lines), `components/admin-panel.jsx` (2,272 lines). Add new UI as local subcomponents in the same file and keep the `kind` map/current section style, or extract a new module under `components/`.

## Module Design

- **Default exports:** route pages (`app/*/page.jsx`), panel components (`AdminPanel`, `AccountPanel`), and `Storefront` (`components/storefront.jsx`).
- **Named exports:** shared helpers/constants/context (`components/catalog.js`, `components/store-context.jsx`, `components/site-chrome.jsx`), all `lib/server/*` functions, and API methods.
- `lib/server/admin.js` is a one-line re-export: `export { authorizeAdmin } from "./session";` — import admin auth from here to keep the module boundary.
- No barrel files beyond that. Import from the concrete file.
- Server helpers are singletons with lazy init: `pool ||=` in `lib/server/db.js`, `stripe ||=` in `lib/server/stripe.js`, `transporter` cache in `lib/server/email.js`.
- Client shared state lives in `StoreProvider`/`useStore` (`components/store-context.jsx`). Do not introduce a second global store; extend the provider value and memo deps instead.
- Context exports duplicate a few helpers at the bottom (`export { money, PRODUCTS, productById };`) so consumers can import from either `catalog` or `store-context`; prefer `components/catalog.js` in new code.

## React Component Conventions

- Server components by default in `app/`; nearly every page is a thin metadata wrapper around a client panel:
  ```jsx
  import Storefront from "../../components/storefront";
  export const metadata = { title: "...", description: "..." };
  export default function Shop() { return <Storefront kind="shop" />; }
  ```
- `Storefront` selects pages through a `kind` → component map (`home`, `shop`, `product`, `cart`, `checkout`, `wishlist`, `order`, `track`, `contact`, `story`, `policies`, `notFound`).
- Client effects that fetch use a `cancelled` flag and clean up intervals/listeners:
  ```js
  let cancelled = false;
  fetch(...).then((result) => { if (!cancelled) setState(result); });
  return () => { cancelled = true; };
  ```
- `useCallback` for functions placed in context/memo dependencies; `useMemo` for derived lists and the context value.
- Storefront refresh uses a 15-second poll, `visibilitychange`, a `storefront-changed` custom event, `storage` events, and `BroadcastChannel` (`components/store-context.jsx`).
- Prefer derived state over duplicated state (subtotal/discount/total computed from cart/coupon).
- Accessibility is part of the convention: `aria-label`, `aria-pressed`, `aria-expanded`, `aria-controls`, `aria-hidden`, `role="status"`, `role="alert"`, `htmlFor`, `autoComplete`, `minLength`/`maxLength`, `:focus-visible` styles, and `prefers-reduced-motion` blocks.

## UI and CSS Conventions

**Stylesheet layout:**
- One root stylesheet: `app/globals.css` (11,235 lines) which imports `css/style.css` (101 lines, legacy base). No Tailwind, CSS Modules, styled-components, or Sass.
- Design tokens are CSS custom properties on `:root` in `app/globals.css`: `--surface-primary`, `--surface-highlight`, `--bg-shadow`, `--gold-primary`, `--gold-highlight`, `--gold-shadow`, `--ink`, `--gold`, `--gold2`, `--cream`, `--card`, `--dk`, `--line`, `--serif`.
- Theme is a dark/charcoal + gold luxury palette. Legacy `css/style.css` defines a partly overlapping token set; prefer `app/globals.css` tokens for new work.

**Class naming:**
- kebab-case, area-prefixed: `admin-*`, `checkout-*`, `luxury-*`, `track-*`, `footer-*`, `cart-*`, `status-*`, `google-auth-*`.
- Shared layout/typography utilities: `.wrap` (max width 1280 + 4% padding), `.cap` (uppercase, letter-spaced), `.btn` (+ `.line` variant), `.mini`, `.empty`, `.row`, `.ph`, `.lead`, `.notice`.
- Variants are modifier classes (`className="btn line cap"`, `cards one/two`); state is `.on`, `.active`, `.is-active`, `.is-open`, or attribute selectors (`[aria-pressed=true]`).
- Avoid new naming systems; extend the area prefix that matches the screen.

**Responsive and cascade:**
- Breakpoints in use: 1100, 1024, 960, 900, 760, 747, 700, 640, 600, 560 px. The dominant set is 1100/700/560. Add responsive rules next to the block they affect.
- `!important` is used heavily (593 occurrences) in appended overrides. Prefer matching the nearest block's specificity; do not add broad global overrides.
- `@media (prefers-reduced-motion: reduce)` appears in multiple blocks; keep motion features guarded.
- Section headers are comment banners (`/* ============================================================ */`); place new CSS under a similar header near related styles.

**Inline styles:**
- Only for runtime-calculated values: product theme colors/gradients in `components/storefront.jsx`, fly-to-cart geometry in `components/store-context.jsx`, and small layout tweaks in admin. Static styling belongs in `app/globals.css`.

**Images:**
- Use `next/image` with explicit dimensions or `fill` + `sizes`; local/uploaded images set `unoptimized` (`components/site-chrome.jsx`, `components/storefront.jsx`).
- Alt text is required and descriptive; decorative SVGs use `aria-hidden="true"`.
- Uploaded image URLs are served through `/api/uploads/[filename]`, never by exposing `public/assets/uploads` paths for new uploads (legacy `/assets/uploads/...` URLs are rewritten in `app/api/storefront/route.js`).

## Data and Configuration Conventions

- API JSON is camelCase; DB columns are snake_case. Do not leak DB-only columns (`password_hash`, `token_hash`, internal UUIDs where a public ID exists).
- Cookie sessions: `ihsaan_session`, HttpOnly, `sameSite: "lax"`, `secure` in production, 14-day expiry (`lib/server/session.js`). Tokens are 64-char hex and stored SHA-256-hashed.
- Passwords use Node `scrypt` with the serialized format `scrypt:<salt-hex>:<hash-hex>` and `timingSafeEqual` verification (`lib/server/passwords.js`).
- Guest cart shape is `{ [productId]: quantity }`; wishlist is an ID array; coupon is a code string (`components/store-context.jsx`).
- Currency comes from `CURRENCY` in `components/catalog.js`; PKR formatting uses `en-PK` with `Rs.` prefix, other currencies use two-decimal rounding.
- Database setup is idempotent: `database/schema.sql` uses `CREATE TABLE IF NOT EXISTS`, `INSERT ... ON DUPLICATE KEY UPDATE`, and the setup script applies safe migrations (`scripts/setup-local-mysql.mjs`).
- `supabase/migrations/*.sql` exists but is not referenced by `package.json`, scripts, or app code; the runtime schema is `database/schema.sql`.
- Never commit `.env.local`; `.gitignore` covers `.env`, `.env.local`, `.env*.local`. `.env.example` contains placeholders only.
- Both `package-lock.json` (npm) and `pnpm-lock.yaml` are present; README instructions use npm, so use npm for consistency.

## Commit and Repo Conventions

- Git history mixes Conventional Commit prefixes (`feat:`, `fix:`, `style:`) with plain messages. Prefer `feat:`, `fix:`, `style:`, `refactor:` prefixes for new work.
- Next.js dev server rewrites the managed block in `AGENTS.md`; do not remove it. Keep it committed with related work.
- Production metadata/canonical URLs are hard-coded to `https://maisonihsaanali.com` in `app/layout.jsx`, `app/robots.js`, `app/sitemap.js`, and page metadata. Use that host for canonical/SEO fields.

---

*Convention analysis: 2026-12-10*
