import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { DEMO_ADMIN_EMAIL, DEMO_VIEWER_EMAIL } from "@/lib/site";
import { Product } from "@/models/product";
import { User } from "@/models/user";
import { LEGACY_SLUGS, products } from "./seed-data";

const IMG = "/images/placeholder.svg";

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
