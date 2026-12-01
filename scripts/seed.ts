import mongoose from "mongoose";
import type { Category } from "@/lib/categories";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { DEMO_ADMIN_EMAIL, DEMO_VIEWER_EMAIL } from "@/lib/site";
import { Product } from "@/models/product";
import { User } from "@/models/user";
import type { ProduceUnit } from "@/types";

const IMG = "/images/placeholder.svg";

type Seed = {
  name: string;
  slug: string;
  description: string;
  category: Category;
  /** Price per one unit, in integer cents. */
  priceCents: number;
  unit: ProduceUnit;
  unitLabel: string;
  origin: string;
  /** Harvested this many days before the seed runs (0 to 9). */
  harvestedDaysAgo: number;
  organic?: boolean;
  inSeason?: boolean;
  minOrderQty?: number;
  stock: number;
  rating: number;
  featured?: boolean;
  specs: { label: string; value: string }[];
};

const products: Seed[] = [
  // Grains & Beans
  { name: "Brown Rice", slug: "brown-rice", category: "Grains & Beans", priceCents: 2400, unit: "bag", unitLabel: "5 kg bag",
    origin: "Kebbi State", harvestedDaysAgo: 8, stock: 60, rating: 4.6, featured: true,
    description: "Whole-grain rice milled gently so the bran stays on. Nutty, filling and good for batch cooking.",
    specs: [{ label: "Storage", value: "Cool, dry cupboard" }, { label: "Cook time", value: "35 minutes" }] },
  { name: "Black-Eyed Beans", slug: "black-eyed-beans", category: "Grains & Beans", priceCents: 1300, unit: "bag", unitLabel: "2 kg bag",
    origin: "Benue", harvestedDaysAgo: 6, organic: true, stock: 80, rating: 4.4,
    description: "Dried black-eyed beans with a creamy centre and a short soak. Good for stews, fritters and salads.",
    specs: [{ label: "Storage", value: "Airtight container" }, { label: "Soak", value: "4 hours" }] },
  { name: "Yellow Maize", slug: "yellow-maize", category: "Grains & Beans", priceCents: 5500, unit: "bag", unitLabel: "50 kg bag",
    origin: "Kaduna", harvestedDaysAgo: 9, minOrderQty: 2, stock: 40, rating: 4.2,
    description: "Dry yellow maize in bulk sacks, sold to caterers and mills. A minimum order of two bags applies.",
    specs: [{ label: "Moisture", value: "Under 13%" }, { label: "Use", value: "Milling, feed, pap" }] },
  // Vegetables
  { name: "Roma Tomatoes", slug: "roma-tomatoes", category: "Vegetables", priceCents: 1800, unit: "crate", unitLabel: "6 kg crate",
    origin: "Jos Plateau", harvestedDaysAgo: 1, stock: 30, rating: 4.5, featured: true,
    description: "Firm, meaty tomatoes picked ripe. Ideal for sauces, roasting and slicing.",
    specs: [{ label: "Grade", value: "A" }, { label: "Storage", value: "Cool, out of direct sun" }] },
  { name: "Spinach", slug: "spinach", category: "Vegetables", priceCents: 250, unit: "bunch", unitLabel: "1 bunch",
    origin: "Kuru", harvestedDaysAgo: 0, organic: true, minOrderQty: 3, stock: 70, rating: 4.3,
    description: "Tender spinach leaves cut the same morning. Wash well and use within a few days.",
    specs: [{ label: "Bunch", value: "About 350 g" }] },
  { name: "Red Bell Peppers", slug: "red-bell-peppers", category: "Vegetables", priceCents: 780, unit: "kg", unitLabel: "1 kg",
    origin: "Kano", harvestedDaysAgo: 2, minOrderQty: 2, stock: 4, rating: 4.4,
    description: "Sweet, thick-walled red peppers. Great raw, grilled or stuffed. Sold per kilogram.",
    specs: [{ label: "Size", value: "Medium to large" }] },
  { name: "Okra", slug: "okra", category: "Vegetables", priceCents: 520, unit: "kg", unitLabel: "1 kg",
    origin: "Ogun", harvestedDaysAgo: 1, organic: true, stock: 45, rating: 4.1,
    description: "Young, tender okra pods picked small so they cook without turning tough.",
    specs: [{ label: "Pod length", value: "6 to 9 cm" }] },
  // Fruits
  { name: "Sweet Mangoes", slug: "sweet-mangoes", category: "Fruits", priceCents: 700, unit: "kg", unitLabel: "1 kg",
    origin: "Benue", harvestedDaysAgo: 3, minOrderQty: 2, stock: 90, rating: 4.8, featured: true,
    description: "Juicy, low-fibre mangoes ripened on the tree. Eat fresh or blend.",
    specs: [{ label: "Variety", value: "Kent" }, { label: "Ripeness", value: "Ready in 1 to 2 days" }] },
  { name: "Pineapple", slug: "pineapple", category: "Fruits", priceCents: 400, unit: "piece", unitLabel: "1 piece",
    origin: "Edo", harvestedDaysAgo: 7, inSeason: false, stock: 0, rating: 4.5,
    description: "A whole sweet pineapple. Out of season and sold out, so check back after the next harvest.",
    specs: [{ label: "Weight", value: "About 1.5 kg" }] },
  { name: "Ripe Plantains", slug: "ripe-plantains", category: "Fruits", priceCents: 600, unit: "bunch", unitLabel: "1 bunch (6 to 8)",
    origin: "Oyo", harvestedDaysAgo: 4, stock: 40, rating: 4.4,
    description: "A bunch of ripe plantains, soft and sweet for frying or baking.",
    specs: [{ label: "Ripeness", value: "Yellow with black spots" }] },
  // Tubers & Roots
  { name: "White Yam", slug: "white-yam", category: "Tubers & Roots", priceCents: 450, unit: "kg", unitLabel: "1 kg",
    origin: "Taraba", harvestedDaysAgo: 5, minOrderQty: 5, stock: 200, rating: 4.5,
    description: "Firm white yam with dry, starchy flesh. Boil, roast or pound. Sold per kilogram, five minimum.",
    specs: [{ label: "Storage", value: "Cool, ventilated" }] },
  { name: "Sweet Potatoes", slug: "sweet-potatoes", category: "Tubers & Roots", priceCents: 2200, unit: "crate", unitLabel: "20 kg crate",
    origin: "Plateau", harvestedDaysAgo: 6, organic: true, stock: 25, rating: 4.6,
    description: "Orange-fleshed sweet potatoes with a deep, honeyed flavour. Sold by the crate.",
    specs: [{ label: "Flesh", value: "Orange" }, { label: "Storage", value: "Cool, dark place" }] },
  // Spices & Herbs
  { name: "Dried Ginger", slug: "dried-ginger", category: "Spices & Herbs", priceCents: 650, unit: "bag", unitLabel: "250 g bag",
    origin: "Kaduna", harvestedDaysAgo: 9, organic: true, stock: 55, rating: 4.7,
    description: "Sun-dried ginger slices with a sharp, warming heat. Grind or steep.",
    specs: [{ label: "Form", value: "Whole slices" }, { label: "Shelf life", value: "12 months" }] },
  { name: "Fresh Basil", slug: "fresh-basil", category: "Spices & Herbs", priceCents: 300, unit: "bunch", unitLabel: "1 bunch",
    origin: "Kuru", harvestedDaysAgo: 0, stock: 3, rating: 4.4,
    description: "Fragrant basil cut to order. Best used within two days.",
    specs: [{ label: "Bunch", value: "About 40 g" }] },
];

// Slugs of earlier sample listings, removed so old demo data does not linger.
const LEGACY_SLUGS = [
  "walnut-monitor-riser", "oak-pen-tray", "brass-desk-lamp", "felt-desk-mat", "ceramic-plant-pot", "steel-pencil-sharpener",
  "linen-cable-organiser", "cork-notebook-cover", "aluminium-laptop-stand", "marble-paperweight", "leather-desk-organiser", "beech-headphone-stand",
  "brown-rice-5kg", "black-eyed-beans-2kg", "roma-tomatoes-1kg", "spinach-bunch", "red-bell-peppers-500g", "sweet-mangoes-1kg",
  "pineapple-each", "ripe-plantains-bunch", "white-yam-2kg", "sweet-potatoes-2kg", "dried-ginger-250g", "fresh-basil-bunch",
];

const daysAgo = (days: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days));
};

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  // 8 to 72 characters: the login form rejects anything longer (bcrypt ignores bytes past 72).
  if (!password || password.length < 8 || password.length > 72) {
    throw new Error("Set SEED_ADMIN_PASSWORD (8 to 72 characters) before seeding.");
  }

  await connectDB();

  const removed = await Product.deleteMany({ slug: { $in: LEGACY_SLUGS } });

  // Upsert by slug / email so the script is safe to run repeatedly.
  await Product.bulkWrite(
    products.map(({ harvestedDaysAgo, organic = false, inSeason = true, minOrderQty = 1, featured = false, ...p }) => ({
      updateOne: {
        filter: { slug: p.slug },
        update: {
          $set: { ...p, organic, inSeason, minOrderQty, featured, images: [IMG], harvestDate: daysAgo(harvestedDaysAgo) },
        },
        upsert: true,
      },
    })),
  );

  await User.updateOne(
    { email: DEMO_ADMIN_EMAIL },
    { $set: { name: "Store Admin", role: "admin", passwordHash: await hashPassword(password) } },
    { upsert: true },
  );

  // Public read-only account. Optional: skipped (not an error) when no password is set.
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  let demoMessage = "SEED_DEMO_PASSWORD is not set, so the demo user was skipped.";
  if (demoPassword) {
    if (demoPassword.length < 8 || demoPassword.length > 72) {
      throw new Error("SEED_DEMO_PASSWORD must be 8 to 72 characters.");
    }
    await User.updateOne(
      { email: DEMO_VIEWER_EMAIL },
      { $set: { name: "Demo Viewer", role: "demo", passwordHash: await hashPassword(demoPassword) } },
      { upsert: true },
    );
    demoMessage = `Demo user ready (${DEMO_VIEWER_EMAIL}).`;
  }

  console.log(`Seeded ${products.length} listings (removed ${removed.deletedCount} old samples) and the admin account. ${demoMessage}`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
