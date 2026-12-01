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
| `SEED_ADMIN_PASSWORD` | for seeding | Password for the demo admin user |
| `CLOUDINARY_CLOUD_NAME` | for uploads | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | for uploads | Cloudinary API key (public, sent to the browser with each upload) |
| `CLOUDINARY_API_SECRET` | for uploads | Cloudinary API secret. Server only: it signs uploads and never reaches the browser |
| `IMAGE_HOST` | no | One extra hostname allowed for remote product images. `res.cloudinary.com` is always allowed |

## Local setup

Requirements: Node 22.12 or newer, and a MongoDB Atlas cluster (the webhook uses a transaction, which needs a replica set).

```bash
npm install
cp .env.example .env.local     # fill in the values
npm run seed                   # 14 produce listings and the demo admin
npm run dev                    # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run seed` | Seed produce listings and the demo admin |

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
- It resets the demo admin's password to the current `SEED_ADMIN_PASSWORD`.
- It never touches orders or other users.

### Demo admin login

After `npm run seed`:

- Email: `admin@plinth.demo`
- Password: the value you set in `SEED_ADMIN_PASSWORD`

The admin lives at `/admin` and `/admin/products`. For a public demo, set a password you are happy to share, since anyone who has it can use the admin.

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

**Roles are checked on the server.** Middleware gates `/account` and `/admin`, but it only runs a quick token check. Every protected page, route and server action re-checks authentication itself. Admin actions re-read the role from the database rather than trusting the JWT, so a demoted admin loses access immediately, and hiding a button is never treated as security.

**Uploads are signed on the server and go straight to Cloudinary.** The browser asks `POST /api/admin/uploads/sign` for a signature. That route re-checks in the database that the caller is an admin, validates the declared file type (JPEG, PNG, WebP) and size (5 MB) with Zod, and signs a fixed set of parameters (folder and allowed formats), so they cannot be changed client-side. The API secret never leaves the server, and files never touch the app's disk. The format limit is enforced by Cloudinary through the signed `allowed_formats`; the size is checked in the browser and in the signature request, but Cloudinary has no per-request size parameter, so the hard ceiling is your Cloudinary plan's own limit. Saving a listing only accepts image URLs from your own Cloudinary account.\n\n**Minimum order quantities are enforced on the server.** Some listings (wholesale bags, bulk roots) have a minimum order. The cart UI starts at the minimum, but the UI is only a convenience: `/api/cart/validate` flags any line below its minimum and turns `canCheckout` off, and `/api/checkout` rejects the request with a 422 before an order or Stripe session is created.

**Flat demo shipping.** Shipping is $8.00 below $120 and free at or above it. It is defined in one place (`src/lib/shipping.ts`) and used by the server and the cart UI.

**Cancelled orders count as refunds.** The dashboard has no separate refund records, so cancelled orders are reported as refunds, and revenue counts paid and shipped orders by creation date.

## Deployment

See [DEPLOY.md](DEPLOY.md) for the exact Vercel and Stripe steps.
