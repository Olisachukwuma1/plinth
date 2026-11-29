import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { Product } from "@/models/product";
import { User } from "@/models/user";

const IMG = "/images/placeholder.svg";

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  category: string;
  stock: number;
  rating: number;
  featured?: boolean;
  specs: { label: string; value: string }[];
};

const products: SeedProduct[] = [
  { name: "Walnut Monitor Riser", slug: "walnut-monitor-riser", category: "Desk furniture", priceCents: 8900, stock: 24, rating: 4.7, featured: true,
    description: "Solid walnut riser that lifts your screen to eye level and hides a keyboard underneath. Hand finished with hard wax oil.",
    specs: [{ label: "Material", value: "American walnut" }, { label: "Width", value: "60 cm" }, { label: "Height", value: "10 cm" }] },
  { name: "Oak Pen Tray", slug: "oak-pen-tray", category: "Organisers", priceCents: 2800, stock: 60, rating: 4.5,
    description: "A shallow oak tray with a rounded groove that keeps pens, pencils and a stray eraser from rolling away.",
    specs: [{ label: "Material", value: "White oak" }, { label: "Length", value: "22 cm" }] },
  { name: "Brass Desk Lamp", slug: "brass-desk-lamp", category: "Lighting", priceCents: 12900, stock: 15, rating: 4.8, featured: true,
    description: "A weighted brass lamp with a dimmable warm LED. The arm holds position without drifting.",
    specs: [{ label: "Colour temperature", value: "2700 K" }, { label: "Finish", value: "Brushed brass" }, { label: "Power", value: "USB-C" }] },
  { name: "Felt Desk Mat", slug: "felt-desk-mat", category: "Desk furniture", priceCents: 4500, stock: 80, rating: 4.4,
    description: "A 4 mm wool felt mat that quiets typing and protects the surface. Sized to fit a keyboard and mouse.",
    specs: [{ label: "Size", value: "80 x 40 cm" }, { label: "Thickness", value: "4 mm" }, { label: "Material", value: "Wool felt" }] },
  { name: "Ceramic Plant Pot", slug: "ceramic-plant-pot", category: "Decor", priceCents: 2400, stock: 45, rating: 4.3,
    description: "A small glazed pot with a drainage saucer, sized for a succulent or a cutting in water.",
    specs: [{ label: "Diameter", value: "9 cm" }, { label: "Finish", value: "Matte glaze" }] },
  { name: "Steel Pencil Sharpener", slug: "steel-pencil-sharpener", category: "Stationery", priceCents: 1800, stock: 120, rating: 4.6,
    description: "A machined steel sharpener with a replaceable blade. It leaves a long, clean point.",
    specs: [{ label: "Material", value: "Stainless steel" }, { label: "Blade", value: "Replaceable" }] },
  { name: "Linen Cable Organiser", slug: "linen-cable-organiser", category: "Organisers", priceCents: 1900, stock: 70, rating: 4.1,
    description: "A fold-over linen pouch with elastic loops that keeps chargers and cables untangled in a drawer or bag.",
    specs: [{ label: "Material", value: "Washed linen" }, { label: "Size", value: "20 x 12 cm" }] },
  { name: "Cork Notebook Cover", slug: "cork-notebook-cover", category: "Stationery", priceCents: 3200, stock: 50, rating: 4.2,
    description: "A cork cover that fits an A5 notebook, with a pen loop and an elastic closure.",
    specs: [{ label: "Fits", value: "A5 notebook" }, { label: "Material", value: "Natural cork" }] },
  { name: "Aluminium Laptop Stand", slug: "aluminium-laptop-stand", category: "Desk furniture", priceCents: 6900, stock: 33, rating: 4.6, featured: true,
    description: "A fold-flat laptop stand in anodised aluminium with three height settings and non-slip pads.",
    specs: [{ label: "Material", value: "Anodised aluminium" }, { label: "Weight", value: "480 g" }, { label: "Heights", value: "3 settings" }] },
  { name: "Marble Paperweight", slug: "marble-paperweight", category: "Decor", priceCents: 3400, stock: 28, rating: 4.5,
    description: "A polished marble sphere that keeps loose paper in place and looks good doing it. Each one is slightly different.",
    specs: [{ label: "Material", value: "Carrara marble" }, { label: "Diameter", value: "6 cm" }] },
  { name: "Leather Desk Organiser", slug: "leather-desk-organiser", category: "Organisers", priceCents: 7400, stock: 18, rating: 4.7,
    description: "Vegetable-tanned leather organiser with three compartments for phone, cards and keys.",
    specs: [{ label: "Material", value: "Vegetable-tanned leather" }, { label: "Compartments", value: "3" }] },
  { name: "Beech Headphone Stand", slug: "beech-headphone-stand", category: "Desk furniture", priceCents: 5400, stock: 0, rating: 4.4,
    description: "A curved beech stand that cradles over-ear headphones without squashing the pads. Currently sold out.",
    specs: [{ label: "Material", value: "Beech" }, { label: "Height", value: "24 cm" }] },
];

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Set SEED_ADMIN_PASSWORD (at least 8 characters) before seeding.");
  }

  await connectDB();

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

  console.log(`Seeded ${products.length} products and the demo admin (admin@plinth.demo).`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
