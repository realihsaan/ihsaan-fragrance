# Technology Stack

**Analysis Date:** 2026-12-10

## Languages

**Primary:**
- JavaScript (ES modules) - all server and client code under `app/`, `components/`, `lib/`, and `scripts/`; the package is ESM (`package.json:4`).
- JSX - React UI in `app/layout.jsx`, `app/**/page.jsx`, and `components/*.jsx`.
- CSS - global styling in `app/globals.css`, which imports `css/style.css` (`app/globals.css:1`).

**Secondary:**
- SQL (MySQL 8 dialect) - schema and seed data in `database/schema.sql`; idempotent migrations in `scripts/setup-local-mysql.mjs`.
- Node.js CLI scripts - `scripts/setup-local-mysql.mjs`, `scripts/test-smtp.mjs`.

**Not present:**
- TypeScript - no `tsconfig.json`/`jsconfig.json` and no `.ts`/`.tsx` files.
- Tailwind, CSS-in-JS, or component libraries.

## Runtime

**Environment:**
- Node.js >= 20.9.0, required by `next@16.4.5` (`node_modules/next/package.json` engines). Local environment used for analysis: Node v24.0.1.
- Every API route runs on the Node.js runtime: all 17 route files under `app/api/` declare `export const runtime = "nodejs"`. No Edge runtime usage.

**Package Manager:**
- npm 11.9.0, which is what `README.md` documents.
- Lockfiles: `package-lock.json` (npm, 36 KB) and `pnpm-lock.yaml` (pnpm 9 lockfile format, 21 KB). Both resolve the same direct versions: next 16.4.5, react/react-dom 19.3.1, stripe 23.1.0, nodemailer 10.5.0, mysql2 3.24.6.
- pnpm 11.21.0 is installed locally, but all project scripts assume npm. Treat `package-lock.json` as canonical unless the team standardizes on pnpm.

## Frameworks

**Core:**
- Next.js 16.4.5 - App Router (`app/`), Server Components, route handlers, Metadata API, `next/image`, redirects, and custom headers.
- React 19.3.1 + React DOM 19.3.1 - client storefront and admin UI.

**Testing:**
- Not detected. There is no Jest, Vitest, Playwright, or Cypress config and no `*.test.*` or `*.spec.*` files.
- `npm run test:smtp` runs `scripts/test-smtp.mjs`, an SMTP connectivity check, not a test suite.

**Build/Dev:**
- Next CLI scripts in `package.json:7-11`:
  - `npm run dev` -> `next dev -p 3001`
  - `npm run build` -> `next build`
  - `npm run start` -> `next start -p 3001`
  - `npm run db:setup` -> `node scripts/setup-local-mysql.mjs`
  - `npm run test:smtp` -> `node scripts/test-smtp.mjs`
- `.next/turbopack` exists, confirming the Next 16 Turbopack build pipeline.
- No ESLint, Prettier, Biome, PostCSS, or Tailwind configuration files exist.

## Key Dependencies

**Critical:**

| Package | Declared | Installed | Role |
|---------|----------|-----------|------|
| `next` | `^16.4.5` | 16.4.5 | App Router framework, API route handlers, image optimizer, redirects (`package.json:15`) |
| `react` | `^19.2.0` | 19.3.1 | UI runtime (`package.json:17`) |
| `react-dom` | `^19.2.0` | 19.3.1 | DOM renderer (`package.json:18`) |
| `mysql2` | `^3.24.6` | 3.24.6 | Raw SQL connection pool; no ORM (`lib/server/db.js:5`) |
| `stripe` | `^23.1.0` | 23.1.0 | Server-side Stripe Checkout, webhooks, and refunds (`lib/server/stripe.js:5`) |
| `nodemailer` | `^10.5.0` | 10.5.0 | SMTP transactional email (`lib/server/email.js:8`) |

**Infrastructure (transitive, not declared in `package.json`):**
- `sharp` 0.35.5 - optional dependency of Next used by the image optimizer.
- `styled-jsx` 5.1.6 - Next runtime dependency.
- `postcss` 8.5.23 - Next dependency; no project PostCSS config.

**Deliberately absent:**
- ORM/query builder (Prisma, Drizzle, Knex), validation library (Zod), auth framework (NextAuth/Auth.js), state manager (Redux/Zustand), UI kit, analytics SDK, and test framework.

## Configuration

**Environment:**
- `.env.example` is present as the configuration template (1,505 bytes).
- `.env.local` is present with mode `0600` and is gitignored; its contents were intentionally not read.
- Next loads `.env.local` automatically. `scripts/test-smtp.mjs:5-25` parses the same file manually for CLI use.
- Public, build-time-inlined variables (`components/catalog.js:75-79`):
  - `NEXT_PUBLIC_STORE_CURRENCY` (default `PKR`)
  - `NEXT_PUBLIC_STORE_CURRENCY_SYMBOL` (default `Rs. `)
  - Changing either requires a rebuild because Next inlines `NEXT_PUBLIC_*` at build time.
- Core server variables:
  - `MYSQL_HOST`, `MYSQL_PORT` (default 3306), `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` (`lib/server/db.js:5-23`)
  - `APP_URL` (required by Stripe checkout, OAuth redirects, and email links; validated as HTTPS outside localhost in `lib/server/stripe.js:26-37`)
  - `LOCAL_ADMIN_EMAIL` (contact-form recipient, fallback `admin@ihsaan.local`, `lib/server/email.js:468`)
- Integration-specific variables are enumerated in `.planning/codebase/INTEGRATIONS.md`.
- `scripts/setup-local-mysql.mjs` creates the `ihsaan_fragrance` database and `ihsaan_app@127.0.0.1` user, then writes generated DB and admin credentials to `.env.local` (`scripts/setup-local-mysql.mjs:6-7,59-87,248-259`). Root access is read from `MYSQL_ROOT_PASSWORD` or an interactive prompt.

**Build:**
- `next.config.mjs` (42 lines):
  - `poweredByHeader: false` (`next.config.mjs:3`)
  - `outputFileTracingRoot: process.cwd()` (`next.config.mjs:4`)
  - `allowedDevOrigins` allows localhost and LAN origins, including `192.168.0.109:3001` (`next.config.mjs:5-13`)
  - `Cache-Control: no-cache, no-store, must-revalidate` for `/assets/uploads/:path*` (`next.config.mjs:14-22`)
  - Permanent `.html` -> App Router redirects for 12 legacy URLs (`next.config.mjs:24-40`)
- No `images.remotePatterns`/`domains` block. Most components pass `unoptimized` for remote URLs, but `components/storefront.jsx:1419` renders cart images without it, so externally hosted product image URLs can fail Next image validation.
- Styling: `app/globals.css` is 11,235 lines and imports the 101-line `css/style.css`. Typography uses system serif stacks (Iowan Old Style/Baskerville/Georgia/Arial); `Cinzel` is referenced via `var(--font-cinzel, ...)` at `app/globals.css:6745` but no `@font-face` or Google Fonts load exists.

## Platform Requirements

**Development:**
- Node.js >= 20.9.0.
- MySQL 8.0+ accepting TCP connections on `127.0.0.1:3306`. The schema requires MySQL 8 collation `utf8mb4_0900_ai_ci` (`database/schema.sql:1`), and setup creates the database with that collation (`scripts/setup-local-mysql.mjs:71`).
- Writable `public/assets/uploads/` directory for admin media and courier remittance proofs.
- Optional credentials for SMTP, Stripe, Google OAuth, JazzCash, and EasyPaisa. Missing email credentials switch to a console simulation; missing wallet credentials switch to a payment simulator.

**Production:**
- Self-hosted Node.js process (`npm run build` then `npm run start`) listening on port 3001, plus a reachable MySQL server.
- HTTPS `APP_URL` and a public Stripe webhook endpoint at `${APP_URL}/api/webhooks/stripe`.
- Persistent writable local disk for uploads. There is no S3/GCS/Cloudinary integration, so serverless/read-only filesystem hosts are incompatible without code changes.
- No `Dockerfile`, `docker-compose.yml`, `vercel.json`, `.github/` workflows, or other deployment configuration exists in the repo.
- Git remote: `https://github.com/realihsaan/ihsaan-fragrance.git`.

## Versioning Notes

- `package.json` uses caret ranges; `package-lock.json` pins resolved versions.
- React is declared as `^19.2.0` but 19.3.1 is installed and locked.
- No `.nvmrc`, `.node-version`, or `engines` field in `package.json`; the Node requirement currently lives only inside Next's package metadata and the README prose.

## Inactive / Legacy Code

- `supabase/migrations/*.sql` - four PostgreSQL migrations targeting Supabase (`auth.users`, PostgreSQL functions). No Supabase dependency, client, or import exists in `app/`, `lib/`, `components/`, or `scripts/`; the runtime is MySQL-only.
- `js/main.js` and `js/products.js` - scripts from the prior static HTML storefront. No App Router page imports them; product data is now `components/catalog.js` plus MySQL.
- `README.md` documents the current Next.js + MySQL architecture; the `supabase/` directory is not referenced by it.

---

*Stack analysis: 2026-12-10*
