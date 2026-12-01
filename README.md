# Plinth

A produce marketplace. The admin posts fresh produce listings (grains and beans, vegetables, fruit, tubers and roots, spices and herbs) and customers browse, fill a cart and check out. It is a portfolio project built to show a real full-stack setup: catalogue, cart, accounts, Stripe Checkout, an order pipeline and an admin dashboard.

> **Demo store.** Stripe runs in **test mode only**. No real payments, no real orders.

**Live demo:** `https://<your-domain>` _(placeholder: add the Vercel URL after deploying, see [DEPLOY.md](DEPLOY.md))_

## Screenshots

_Placeholders: add images to `docs/screenshots/` and link them here._

| Screen | Image |
| --- | --- |
| Home | `docs/screenshots/home.png` |
| Shop with filters | `docs/screenshots/shop.png` |
| Product page | `docs/screenshots/product.png` |
| Cart drawer with free-shipping bar | `docs/screenshots/cart.png` |
| Stripe Checkout (test mode) | `docs/screenshots/checkout.png` |
| Order history | `docs/screenshots/orders.png` |
| Admin dashboard | `docs/screenshots/admin.png` |
| Admin products | `docs/screenshots/admin-products.png` |

## Features

- **Produce listings:** each listing has a unit (kg, bag, crate, bunch or piece) and a unit label such as "50 kg bag", an origin, a harvest date, an organic flag, an in-season flag and a minimum order quantity. Prices are per unit and stock counts units.
- **Catalogue:** server-rendered shop with search, category chips, sorting, Organic and In season filters, pagination (all in the URL) and loading skeletons. Product pages with gallery, specs, stock state, related products, SEO metadata and structured data.
- **Cart:** a Zustand cart that stores product IDs and quantities only. A drawer shows quantity controls and a free-shipping progress bar, and renders only values returned by the server.
- **Accounts:** Auth.js v5 with email and password (bcrypt), JWT sessions carrying user id and role, a session-aware menu.
- **Checkout:** Stripe Checkout in test mode, priced from the database, with a pending order created first and marked paid by a signed webhook.
- **Orders:** confirmation page and order history with status badges (pending, paid, shipped, cancelled).
- **Admin:** a glass-style dashboard with real revenue, orders, refunds and status data, an order board where paid orders are marked shipped, and produce listing create, edit and delete, with image upload to Cloudinary (up to 4 images per listing, with previews).
- **Safety:** optional rate limiting with Upstash Redis on sign-in, registration, cart validation, checkout and upload signing, and a read-only `demo` role so the admin area can be shown publicly without anyone being able to change anything.
- **Quality:** Zod validation on every API route and server action, Vitest tests for money and the webhook, and a GitHub Actions pipeline.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages and components]
    Cart[(Zustand cart<br/>ids and qty only)]
  end

  subgraph Vercel["Next.js on Vercel"]
    MW[Middleware<br/>/account and /admin gate]
    Pages[Server components]
    API[Route handlers<br/>/api/products, /api/cart/validate,<br/>/api/checkout, /api/health]
    Actions[Server actions<br/>auth, admin]
    Hook[/api/stripe/webhook/]
  end

  DB[(MongoDB Atlas)]
  Stripe[Stripe Checkout<br/>test mode]

  UI --> MW --> Pages
  UI --> API
  UI --> Actions
  Cart -. ids and qty .-> API
  Pages --> DB
  API --> DB
  Actions --> DB
  API -- create session from DB prices --> Stripe
  UI -- redirect to pay --> Stripe
  Stripe -- signed event --> Hook
  Hook -- mark paid and decrement stock<br/>in one transaction --> DB
```

Checkout flow: the cart sends IDs and quantities to `/api/checkout`, which reads prices and stock from MongoDB, creates a `pending` order and a Stripe session, and returns the Stripe URL. After payment Stripe calls the webhook, which verifies the signature and in one transaction marks the order `paid` and decrements stock.

## Stack

- Next.js 15 (App Router) with TypeScript in strict mode
- Tailwind CSS v4 and shadcn/ui
- MongoDB with Mongoose (MongoDB Atlas)
- Auth.js v5 (email and password with bcrypt)
- Stripe Checkout (test mode)
- Zod for validation, Zustand for the cart
- Vitest for tests, GitHub Actions for CI, Vercel for hosting

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. Never commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB Atlas connection string |
| `AUTH_SECRET` | yes | Signs session tokens (`npx auth secret`) |
| `AUTH_TRUST_HOST` | no | Set to `true` behind a proxy (not needed on Vercel) |
| `STRIPE_SECRET_KEY` | yes | Stripe **test** key (`sk_test_...`). Other keys are refused |
| `STRIPE_WEBHOOK_SECRET` | yes | Webhook signing secret (`whsec_...`) |
| `NEXT_PUBLIC_APP_URL` | yes | Public base URL, used for Stripe redirect URLs and metadata |
| `SEED_ADMIN_PASSWORD` | for seeding | Password for the private admin account created by the seed. Keep it secret and never publish it |
| `SEED_DEMO_PASSWORD` | no | Password for the public read-only demo user. Safe to share. If empty, the demo user is not created |
| `UPSTASH_REDIS_REST_URL` | no | Optional. Upstash Redis REST URL for rate limiting. If either Upstash variable is empty, limiting is off and the app logs one warning |
| `UPSTASH_REDIS_REST_TOKEN` | no | Optional. Upstash Redis REST token. Server only |
| `CLOUDINARY_CLOUD_NAME` | for uploads | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | for uploads | Cloudinary API key (public, sent to the browser with each upload) |
| `CLOUDINARY_API_SECRET` | for uploads | Cloudinary API secret. Server only: it signs uploads and never reaches the browser |
| `IMAGE_HOST` | no | One extra hostname allowed for remote product images. `res.cloudinary.com` is always allowed |

## Local setup

Requirements: Node 22.12 or newer, and a MongoDB Atlas cluster (the webhook uses a transaction, which needs a replica set).

```bash
npm install
cp .env.example .env.local     # fill in the values
npm run seed                   # 14 produce listings, the admin and the demo user
npm run dev                    # http://localhost:3000
```

> **Warning: `MONGODB_URI` must include a database name.**
> Put it after the host and before the `?`, for example
> `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/plinth?retryWrites=true&w=majority`.
> The string Atlas gives you often ends with `.net/?...` or `.net?...`, which has **no** database name. MongoDB then silently uses a database called `test`: the app, the seed and the seeded accounts all work, but everything lands in `test`, mixed with anything else stored there. Add `/plinth` (or any name you like) before running `npm run seed`. If you already seeded without a name, change the URI and seed again: the data in `test` is not moved.
>
> To confirm, the seed prints nothing about the database, but Atlas (Browse Collections) will show `users`, `products` and `orders` under the name you chose.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run seed` | Seed produce listings, the admin account and the demo user |
| `npm run seed:clear` | Dry run by default. With `--confirm`, delete only the seeded sample products |

### Testing payments locally

1. Put your Stripe **test** secret key in `.env.local` as `STRIPE_SECRET_KEY`.
2. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), run `stripe login`, then forward events:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

3. Copy the `whsec_...` secret it prints into `.env.local` as `STRIPE_WEBHOOK_SECRET`, then restart `npm run dev`.
4. Sign in, add products to the cart and press **Checkout**.
5. Pay with a test card below. You land on `/checkout/success`, and the order moves from **Pending** to **Paid** when the webhook arrives.

### Stripe test cards

Use any future expiry, any 3-digit CVC and any postal code.

| Card number | Result |
| --- | --- |
| `4242 4242 4242 4242` | Succeeds |
| `4000 0025 0000 3155` | Requires 3D Secure authentication |
| `4000 0000 0000 9995` | Declined (insufficient funds) |

### Re-seeding

`npm run seed` is safe to run again, but it is not a no-op. Read this before running it against a database that has real edits:

- It **upserts the 14 seeded listings by slug**, so any change you made to those listings in `/admin/products` (price, stock, harvest date and so on) is reset. Listings you created yourself, with other slugs, are never touched.
- It re-dates the harvest of each seeded listing to 0 to 9 days before the day you run it, so the demo always looks fresh.
- It **deletes the earlier sample listings** from before the produce rebrand, by slug, and nothing else.
- It resets the passwords of the seeded admin and demo accounts to the current `SEED_ADMIN_PASSWORD` and `SEED_DEMO_PASSWORD`.
- It never touches orders or other users.

### Clearing the sample data

To remove the sample produce before adding your own listings:

```bash
npm run seed:clear               # dry run: shows what would be deleted, deletes nothing
npm run seed:clear -- --confirm  # actually deletes
```

The dry run prints the database name (never the connection string) and how many products, users and orders exist and how many would be deleted. Only `--confirm` deletes, and any other option is rejected.

- It deletes **only the products the seed creates**, matched by exact slug against the lists in `scripts/seed-data.ts` (the current samples and the earlier ones). A listing you created in the admin has a different slug and is never touched.
- It **never deletes users** (and treats `admin` and `demo` accounts as protected in any case) and **never touches orders**. Past orders keep their own copy of each item's name and price.
- It **refuses to run** if `MONGODB_URI` is missing or has no database name. If your data is in the default `test` database, put `/test` in the connection string explicitly to clear it.

> **After clearing, do not run `npm run seed` again.** The seed recreates the 14 sample products and also resets the admin and demo passwords to the current environment values. Create your own listings in `/admin/products` instead.

### Demo login (read-only)

After `npm run seed` with `SEED_DEMO_PASSWORD` set:

- Email: `demo@plinth.demo`
- Password: the value you chose for `SEED_DEMO_PASSWORD`

This account can sign in and look around `/admin` and `/admin/products`, under a "Read-only demo account" banner. It cannot change anything: creating, editing and deleting listings, marking orders shipped and signing image uploads are all refused by the server with an error, not just hidden in the interface. That is why this password is safe to put in a portfolio.

The store also has a private admin account that can make changes. Its password is `SEED_ADMIN_PASSWORD`, which you keep to yourself, so it is intentionally not documented here.

### Image uploads (Cloudinary)

Uploading images is optional: without Cloudinary the form still accepts `/public` paths in its URL field.

1. Create a free [Cloudinary](https://cloudinary.com/) account and copy the cloud name, API key and API secret from the dashboard.
2. Put them in `.env.local` as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`, then restart `npm run dev`.
3. Open `/admin/products`, press **New listing** and use **Add** under *Upload images*. Pick up to 4 JPEG, PNG or WebP files of 5 MB or less. Previews appear straight away, and each image becomes an https URL saved on the listing.

## Tests and CI

`npm test` runs Vitest. The suite covers:

- **Total calculation:** integer-cent maths and the free-shipping boundary.
- **Cart validation:** client-supplied prices are stripped, prices come from the database, quantities are clamped to stock.
- **Webhook idempotency:** a replayed event does not change the order or decrement stock again, and bad signatures are rejected.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, test and build on every push to `main` and every pull request.

## Decisions

**Money is stored as integer cents.** Floating point cannot represent most decimal prices exactly, so `0.1 + 0.2` style drift would leak into totals. Every price, total and shipping fee is an integer number of cents. Values are formatted as dollars only in the UI layer.

**Prices are validated on the server.** The client sends product IDs and quantities and nothing else. `/api/cart/validate` and `/api/checkout` read prices and stock from MongoDB, and the Stripe session is built from those database values. The cart drawer displays only what the server returned, and Zod strips any extra fields the client adds. A tampered request cannot change what a customer is charged.

**Webhooks are idempotent.** Stripe delivers events at least once, so the same event can arrive more than once. The handler verifies the signature against the raw body, then updates the order only if it is still `pending`, in the same transaction that decrements stock. A replay matches nothing and changes nothing. It also checks that the charged amount equals the order total. Failures return a 5xx so Stripe retries safely.

**We never sell stock we do not have.** Checking stock when the cart is validated is not enough, because nothing is reserved: two buyers can both pay for the last unit. So the webhook decides at payment time. In one transaction it claims the order as paid and takes each item's stock with a conditional decrement (`stock >= qty`). If any item is short, the whole transaction rolls back, so no stock moves and the order never becomes paid. The order is then cancelled with the reason `out_of_stock`, and the payment is refunded in full through Stripe (test mode). Two orders racing for the last unit therefore end with exactly one fulfilled and one refunded, and stock never goes below zero. The refund uses a fixed Stripe idempotency key per order, and the order only moves from `pending` once, so a replayed event changes nothing. If the Stripe call fails the webhook returns an error, and Stripe's retry finishes the refund without creating a second one. Customers see "Cancelled, refunded" in their order history, and the admin dashboard shows the same state on the order board and activity table.

**The public demo is read-only, enforced on the server.** A `demo` role can view `/admin` and `/admin/products` but not change anything. Every mutation goes through one guard that re-reads the role from the database and refuses `demo`: server actions return a read-only error, and the upload-signing route returns 403. The interface hides the buttons and shows a banner, but that is only for clarity: the guard is what protects the data, and the tests call every action as `demo` to prove it. A stale token cannot help either, because the role is read from the database, not the JWT.

**Abuse is rate limited, and fails open.** Sign-in and registration are limited per IP and per email (the email is hashed, so no personal data becomes a Redis key), and cart validation, checkout and upload signing are limited per IP or user. Over the limit, API routes answer 429 with a `Retry-After` header. Server actions cannot set HTTP headers, so the login and register forms get an error message with the wait instead. Upstash is optional. Without both credentials, in development and in production alike, limiting is simply off: every request is allowed, nothing returns 429, the app logs a single warning and carries on. The same happens if the Upstash settings are unusable or Redis is unreachable, so a missing or broken limiter can never lock customers out or turn a request into an error. The trade-off is that without it nothing slows down someone hammering the login or checkout, so add Upstash before a real launch.

**Roles are checked on the server.** Middleware gates `/account` and `/admin`, but it only runs a quick token check. Every protected page, route and server action re-checks authentication itself. Admin actions re-read the role from the database rather than trusting the JWT, so a demoted admin loses access immediately, and hiding a button is never treated as security.

**Uploads are signed on the server and go straight to Cloudinary.** The browser asks `POST /api/admin/uploads/sign` for a signature. That route re-checks in the database that the caller is an admin, validates the declared file type (JPEG, PNG, WebP) and size (5 MB) with Zod, and signs a fixed set of parameters (folder and allowed formats), so they cannot be changed client-side. The API secret never leaves the server, and files never touch the app's disk. The format limit is enforced by Cloudinary through the signed `allowed_formats`; the size is checked in the browser and in the signature request, but Cloudinary has no per-request size parameter, so the hard ceiling is your Cloudinary plan's own limit. Saving a listing only accepts image URLs from your own Cloudinary account.\n\n**Minimum order quantities are enforced on the server.** Some listings (wholesale bags, bulk roots) have a minimum order. The cart UI starts at the minimum, but the UI is only a convenience: `/api/cart/validate` flags any line below its minimum and turns `canCheckout` off, and `/api/checkout` rejects the request with a 422 before an order or Stripe session is created.

**Flat demo shipping.** Shipping is $8.00 below $120 and free at or above it. It is defined in one place (`src/lib/shipping.ts`) and used by the server and the cart UI.

**Cancelled orders count as refunds.** Cancelled orders are reported as refunds on the dashboard, and revenue counts paid and shipped orders by creation date. Orders that expired before payment are also cancelled, but they never charged anything and are not refunded.

## Deployment

See [DEPLOY.md](DEPLOY.md) for the exact Vercel and Stripe steps.
