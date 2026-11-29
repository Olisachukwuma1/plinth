import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { Category } from "@/lib/categories";
import { Product } from "@/models/product";
import { User } from "@/models/user";

const IMG = "/images/placeholder.svg";

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  category: Category;
  stock: number;
  rating: number;
  featured?: boolean;
  specs: { label: string; value: string }[];
};

const products: SeedProduct[] = [
  { name: "Brown Rice, 5 kg", slug: "brown-rice-5kg", category: "Grains & Beans", priceCents: 1800, stock: 60, rating: 4.6, featured: true,
    description: "Whole-grain brown rice, milled gently so the bran stays on. Nutty, filling and good for batch cooking.", specs: [{ label: "Pack", value: "5 kg bag" }] },
  { name: "Black-Eyed Beans, 2 kg", slug: "black-eyed-beans-2kg", category: "Grains & Beans", priceCents: 1100, stock: 80, rating: 4.4,
    description: "Dried black-eyed beans with a creamy centre and quick soak time. Good for stews and salads.", specs: [{ label: "Pack", value: "2 kg bag" }] },
  { name: "Roma Tomatoes, 1 kg", slug: "roma-tomatoes-1kg", category: "Vegetables", priceCents: 450, stock: 120, rating: 4.5, featured: true,
    description: "Firm, meaty tomatoes picked ripe. Ideal for sauces, roasting and slicing.", specs: [{ label: "Pack", value: "1 kg" }] },
  { name: "Spinach, bunch", slug: "spinach-bunch", category: "Vegetables", priceCents: 250, stock: 70, rating: 4.3,
    description: "Tender spinach leaves cut the same morning. Wash well and use within a few days.", specs: [{ label: "Pack", value: "1 bunch" }] },
  { name: "Red Bell Peppers, 500 g", slug: "red-bell-peppers-500g", category: "Vegetables", priceCents: 520, stock: 4, rating: 4.4,
    description: "Sweet, thick-walled red peppers. Great raw, grilled or stuffed.", specs: [{ label: "Pack", value: "500 g" }] },
  { name: "Sweet Mangoes, 1 kg", slug: "sweet-mangoes-1kg", category: "Fruits", priceCents: 700, stock: 90, rating: 4.8, featured: true,
    description: "Juicy, fibre-free mangoes ripened on the tree. Eat fresh or blend.", specs: [{ label: "Pack", value: "1 kg" }] },
  { name: "Pineapple, each", slug: "pineapple-each", category: "Fruits", priceCents: 400, stock: 0, rating: 4.5,
    description: "A whole sweet pineapple. Currently sold out, check back after the next harvest.", specs: [{ label: "Pack", value: "1 piece" }] },
  { name: "Ripe Plantains, bunch", slug: "ripe-plantains-bunch", category: "Fruits", priceCents: 600, stock: 40, rating: 4.4,
    description: "A bunch of ripe plantains, soft and sweet for frying or baking.", specs: [{ label: "Pack", value: "1 bunch" }] },
  { name: "White Yam, 2 kg", slug: "white-yam-2kg", category: "Tubers & Roots", priceCents: 900, stock: 50, rating: 4.5,
    description: "Firm white yam with dry, starchy flesh. Boil, roast or pound.", specs: [{ label: "Pack", value: "2 kg" }] },
  { name: "Sweet Potatoes, 2 kg", slug: "sweet-potatoes-2kg", category: "Tubers & Roots", priceCents: 800, stock: 65, rating: 4.6,
    description: "Orange-fleshed sweet potatoes with a deep, honeyed flavour.", specs: [{ label: "Pack", value: "2 kg" }] },
  { name: "Dried Ginger, 250 g", slug: "dried-ginger-250g", category: "Spices & Herbs", priceCents: 650, stock: 55, rating: 4.7,
    description: "Sun-dried ginger slices with a sharp, warming heat. Grind or steep.", specs: [{ label: "Pack", value: "250 g" }] },
  { name: "Fresh Basil, bunch", slug: "fresh-basil-bunch", category: "Spices & Herbs", priceCents: 300, stock: 3, rating: 4.4,
    description: "Fragrant basil cut to order. Best used within two days.", specs: [{ label: "Pack", value: "1 bunch" }] },
];

// Slugs of earlier sample listings, removed so old demo data does not linger.
const LEGACY_SLUGS = [
  "walnut-monitor-riser", "oak-pen-tray", "brass-desk-lamp", "felt-desk-mat", "ceramic-plant-pot", "steel-pencil-sharpener",
  "linen-cable-organiser", "cork-notebook-cover", "aluminium-laptop-stand", "marble-paperweight", "leather-desk-organiser", "beech-headphone-stand",
];

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Set SEED_ADMIN_PASSWORD (at least 8 characters) before seeding.");
  }

  await connectDB();

  const removed = await Product.deleteMany({ slug: { $in: LEGACY_SLUGS } });

  // Upsert by slug / email so the script is safe to run repeatedly.
  await Product.bulkWrite(
    products.map((p) => ({
      updateOne: { filter: { slug: p.slug }, update: { $set: { ...p, images: [IMG] } }, upsert: true },
    })),
  );

  await User.updateOne(
    { email: "admin@plinth.demo" },
    { $set: { name: "Demo Admin", role: "admin", passwordHash: await hashPassword(password) } },
    { upsert: true },
  );

  console.log(`Seeded ${products.length} listings (removed ${removed.deletedCount} old samples) and the demo admin (admin@plinth.demo).`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
