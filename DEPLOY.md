# Deploying Plinth to Vercel

Plinth runs on Vercel with MongoDB Atlas for the database and Stripe in **test mode**. Replace `<domain>` below with your real domain, for example `plinth-demo.vercel.app`.

## 0. Before you start

- A MongoDB Atlas cluster (the free M0 tier works). Create a database user, and under **Network Access** allow `0.0.0.0/0`, because Vercel does not use fixed IP addresses.
- Your Atlas connection string must **include the database name**, for example `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/plinth?retryWrites=true&w=majority`. Without `/plinth` the data goes into a database called `test`.
- A Stripe account with **Test mode** switched on. Get the test secret key (`sk_test_...`) under Developers, API keys.
- Generate an auth secret: `npx auth secret`, and keep the value.

## 1. Push to GitHub

Create an empty repository on GitHub (no README), then from the project folder:

```bash
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs lint, typecheck, tests and build on every push and pull request.

## 2. Import the project in Vercel

1. Go to <https://vercel.com/new> and import the GitHub repository.
2. Leave the framework preset as **Next.js** and the build settings at their defaults.
3. Under **Settings, General, Node.js Version** choose **22.x**. The project requires Node 22.12 or newer.
4. **Do not press Deploy yet.** Add the environment variables first (next step).

## 3. Set environment variables

In **Environment Variables**, add these for **Production** (and Preview if you want preview deployments to work):

| Name | Value |
| --- | --- |
| `MONGODB_URI` | Your Atlas connection string, including the database name |
| `AUTH_SECRET` | The value from `npx auth secret` |
| `STRIPE_SECRET_KEY` | `sk_test_...` (test key only, the app refuses anything else) |
| `NEXT_PUBLIC_APP_URL` | `https://<domain>` (no trailing slash) |

Add later, in step 5:

| Name | Value |
| --- | --- |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` from the Stripe webhook endpoint (step 5) |
| `UPSTASH_REDIS_REST_URL` | Optional. Upstash Redis REST URL, for rate limiting (see below) |
| `UPSTASH_REDIS_REST_TOKEN` | Optional. Upstash Redis REST token. Server only |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name (needed for admin image uploads) |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret. Keep it server-side: it is never sent to the browser |
| `IMAGE_HOST` | Optional extra hostname for remote product images, for example `images.example.com`. `res.cloudinary.com` is always allowed |

You do not need `AUTH_TRUST_HOST` on Vercel. Do not set `SEED_ADMIN_PASSWORD` or `SEED_DEMO_PASSWORD` here: they are only used when you run the seed from your machine (step 6).

**Rate limiting is optional.** You can deploy without Upstash: leave both `UPSTASH_*` variables out and everything works, with sign-in, registration, cart validation, checkout and upload signing simply not rate limited. The server logs one warning ("Rate limiting is OFF (it is optional)...") the first time a limit would be checked, in production as well. This is not an error, and no request is ever blocked or failed because of it. To turn limiting on, create a free Redis database at [Upstash](https://upstash.com/), open its REST API section, copy the URL and token into the two variables, and redeploy. You need both: with only one set, limiting stays off and the warning names the missing one.

If you do not know the final domain yet, deploy once with the default `*.vercel.app` domain, then set `NEXT_PUBLIC_APP_URL` to it and redeploy.

## 4. Deploy

Press **Deploy**. When it finishes, check the health endpoint:

```bash
curl https://<domain>/api/health
# {"status":"ok","db":"up"}
```

A `503` with `"db":"down"` means the app cannot reach Atlas: check `MONGODB_URI` and the Network Access allow list.

Checkout will not work until you finish step 5.

## 5. Create the Stripe webhook

1. In the Stripe Dashboard, make sure **Test mode** is on, then open **Developers, Webhooks, Add endpoint**.
2. Endpoint URL: `https://<domain>/api/stripe/webhook`
3. Select these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
4. Create the endpoint, then press **Reveal** under **Signing secret** and copy the `whsec_...` value.
5. In Vercel, add it as `STRIPE_WEBHOOK_SECRET`.
6. **Redeploy** (Deployments, the latest one, Redeploy). Environment variable changes only apply to new deployments.

Each endpoint has its own secret. The secret printed by `stripe listen` is for local testing only and will not work in production.

## 6. Run the seed once against Atlas

Run this from your own machine. It writes the 14 produce listings, the private admin account and the read-only demo user (`demo@plinth.demo`) to the database named in your connection string.

```bash
# macOS, Linux, Git Bash
MONGODB_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/plinth?retryWrites=true&w=majority" \
SEED_ADMIN_PASSWORD="choose-a-private-password" \
SEED_DEMO_PASSWORD="choose-a-shareable-password" \
npm run seed
```

```powershell
# Windows PowerShell
$env:MONGODB_URI = "mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/plinth?retryWrites=true&w=majority"
$env:SEED_ADMIN_PASSWORD = "choose-a-private-password"
$env:SEED_DEMO_PASSWORD = "choose-a-shareable-password"
npm run seed
```

Expected output: `Seeded 14 listings (removed N old samples) and the admin account. Demo user ready (demo@plinth.demo).` The seed also deletes the earlier sample listings from before the rebrand, by slug.

Notes:

- Variables set in your shell take priority over `.env.local`, so this is safe even if `.env.local` points at a different database.
- **Run it once.** Re-running resets the seeded listings (price, stock and so on) to their original values and overwrites the admin password, so it undoes any edits made to those listings in `/admin/products`.
- Keep `SEED_ADMIN_PASSWORD` private. `SEED_DEMO_PASSWORD` is the one you can share: that account is read-only. If you leave it empty, the demo user is skipped.

## 7. Test checkout

1. Open `https://<domain>/shop`, create an account at `/register`, and add a product to the cart.
2. Open the cart and press **Checkout**.
3. On the Stripe page pay with the test card:
   - Card number: `4242 4242 4242 4242`
   - Expiry: any future date, for example `12/34`
   - CVC: any 3 digits, for example `123`
   - Name, email, postal code and address: anything
4. You return to `/checkout/success`. It may say **Confirming** for a few seconds, then the order shows **Paid**. The same order appears at `/account/orders`.
5. In the Stripe Dashboard open the webhook endpoint and confirm the `checkout.session.completed` delivery shows `200`.
6. Sign in at `/login` as `demo@plinth.demo` and open `/admin`. You should see the "Read-only demo account" banner and no **Mark shipped** button, and the order appears on the order board. To try marking an order shipped, sign in with your private admin account instead.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Order stays **Pending** after paying | The webhook is not reaching the app. Check the endpoint URL, the three events, and the delivery log in Stripe |
| Webhook returns `400 Invalid signature` | `STRIPE_WEBHOOK_SECRET` is from a different endpoint (for example the CLI secret). Copy the secret of the dashboard endpoint and redeploy |
| Webhook returns `500 Webhook is not configured` | `STRIPE_WEBHOOK_SECRET` is missing, or you did not redeploy after adding it |
| Checkout sends you back to `localhost` | `NEXT_PUBLIC_APP_URL` is wrong or unset. Set it to `https://<domain>` and redeploy |
| `/api/health` returns 503 | Atlas Network Access, wrong password, or a connection string without the database name |
| Checkout fails with an `sk_test_` error | `STRIPE_SECRET_KEY` is a live key. Plinth only accepts test keys |
| Remote product image is rejected | Cloudinary images from your own account are always accepted. For any other host, set `IMAGE_HOST` to that hostname (no `https://`) and redeploy |
| Image upload says "Image uploads are not configured" | One of the three `CLOUDINARY_*` variables is missing in Vercel. Add it and redeploy |
| Image upload says "Admin access required" | You are signed in as a customer. Sign in as the admin |
| Image upload or an admin change says "read-only demo account" | You are signed in as the demo user, which can only look. Sign in as the admin |
| Login or register says "Too many attempts", or an API call returns 429 | Rate limiting is on (Upstash is configured) and a limit was hit. Wait for the `Retry-After` time. If it happens to everyone, check that the Upstash variables belong to the same database, or remove them to turn limiting off |
| Log says "Rate limiting is OFF" | Expected when the Upstash variables are not set. It is a warning, not a failure. Add both variables if you want limiting |
| Cloudinary rejects the upload ("Invalid Signature") | The API key and secret do not belong to the same cloud name, or the server clock is far off. Re-copy all three values from the Cloudinary dashboard |
