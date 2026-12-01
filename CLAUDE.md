# Plinth

Portfolio ecommerce store: a produce marketplace where the admin posts produce listings and customers browse and buy them, built to show a real full-stack setup to employers. Deployed on Vercel, database on MongoDB Atlas, payments in Stripe test mode only.

## Stack

- Next.js 15 (App Router) with TypeScript in strict mode
- Tailwind CSS and shadcn/ui
- MongoDB with Mongoose
- Auth.js (email and password credentials)
- Stripe (test mode)
- Zod for validation
- Zustand for client state (cart)

## Rules

### Validation and API
- Validate every API route and server action input with Zod: body, query params and route params. Reject invalid input with a 400 and a clear message.
- Re-check authentication and role (`user` or `admin`) on the server for every protected route and mutation. Never rely on middleware or UI hiding alone.
- Return consistent JSON errors: `{ error: string, details?: unknown }`.

### Money and cart
- Never trust prices, totals or stock from the client. The client sends product IDs and quantities only; the server reads prices from MongoDB.
- Store all money as integer cents. Format for display only at the UI layer.
- The Zustand cart persists IDs and quantities, never prices.
- Stripe webhooks must verify the signature using the raw body (`await req.text()`) and be idempotent.

### Secrets and config
- No secrets in the repo. Use environment variables only.
- Keep `.env.example` current: add every new variable with a short comment and an empty value.
- Never log secrets, tokens, passwords or full payment objects.

### Code style
- TypeScript strict. No `any` unless commented with a reason.
- Small components and small functions. Split a component once it does more than one job or passes about 150 lines.
  - Approved exception: `src/components/ui/glassy-dashboard.tsx` (about 800 lines) is the 21st.dev admin dashboard template, kept intact on purpose along with its own `--gd-*` palette and Manrope font. Its CSS lives in `glassy-dashboard-styles.ts`. Do not split or restyle it unless asked, and do not copy this exception to other files.
- Server components by default. Add `"use client"` only where state, effects or browser APIs are needed.
- Put shared types in `src/types`, Zod schemas next to the code that uses them or in `src/lib/validators`.
- Cache the Mongoose connection on `globalThis` (serverless safe).
- Prefer shadcn/ui primitives and the design tokens in `globals.css` over one-off styles.

### Git
- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, with an imperative subject under 72 characters.
- Commit using the repo-local git identity (personal account, Olisachukwuma1). Never change `user.name` or `user.email`, and never pass `--author`.
- No `Co-Authored-By` lines and no Claude or AI attribution in commit messages or PR descriptions.
- After each completed step (lint, typecheck and build passing), commit with one conventional commit message. Never push unless asked.

## Structure

```
src/
  app/          routes, layouts, route handlers
  components/   ui/ (shadcn), plus feature components
  lib/          db.ts, auth, stripe, validators, utils
  models/       Mongoose models
  store/        Zustand stores
  types/        shared types
scripts/        seed.ts
```

## Commands

- `npm run dev`: start the dev server
- `npm run build`: production build
- `npm run lint`: ESLint
- `npm run typecheck`: `tsc --noEmit`
- `npm test`: run the Vitest suite once (`vitest run`). Mongoose models and Stripe are mocked, so no database or keys are needed
- `npm run seed`: seed produce listings, the admin and the read-only demo user (needs `MONGODB_URI` and `SEED_ADMIN_PASSWORD` in `.env.local`; `SEED_DEMO_PASSWORD` is optional)
- `npm run seed:clear`: dry run that lists the seeded sample products; add `-- --confirm` to delete only those. Never deletes users or orders, and refuses to run without a database name in `MONGODB_URI`. Do not run `npm run seed` afterwards: it recreates the samples and resets the admin password

## Deployment

- Vercel for the app, MongoDB Atlas for the database.
- Stripe stays in test mode. The site must say it is a demo.
- Product images come from `/public` or an allowed remote host. Never write uploads to local disk.