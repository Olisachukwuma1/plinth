/**
 * Public base URL of the deployment, without a trailing slash.
 * Order: explicit NEXT_PUBLIC_APP_URL, then Vercel's production domain, then the
 * current deployment URL, then localhost for local development only.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const vercel = process.env.VERCEL_URL;
  const url =
    explicit || (vercelProd && `https://${vercelProd}`) || (vercel && `https://${vercel}`) || "http://localhost:3000";
  return url.replace(/\/$/, "");
}
