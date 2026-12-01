/** Single source of truth for the brand. Rename the site by editing this file. */
export const SITE_NAME = "Plinth";

export const TAGLINE = "Fresh produce, straight from the farm.";

export const DESCRIPTION =
  "A demo produce marketplace: browse fresh produce listed by our team and check out in Stripe test mode. Nothing is charged or shipped.";

/**
 * Stable machine identifier derived from the brand. Unlike SITE_NAME it is part of
 * existing data (saved carts in browsers, the Cloudinary folder, the seeded admin
 * account), so do NOT change it just to rename the site. Changing it means:
 * visitors lose their saved cart, new uploads go to a new folder (old image URLs
 * keep working), and the next seed creates a new admin email (the old admin stays).
 */
export const SITE_SLUG = "plinth";

/** localStorage key for the persisted cart (product IDs and quantities only). */
export const CART_STORAGE_KEY = `${SITE_SLUG}-cart`;

/** Cloudinary folder for product uploads. */
export const UPLOAD_FOLDER = `${SITE_SLUG}/products`;

/** Email of the private admin created by `npm run seed`. Not published in the docs. */
export const DEMO_ADMIN_EMAIL = `admin@${SITE_SLUG}.demo`;

/** Email of the public read-only demo user created by `npm run seed`. */
export const DEMO_VIEWER_EMAIL = `demo@${SITE_SLUG}.demo`;
