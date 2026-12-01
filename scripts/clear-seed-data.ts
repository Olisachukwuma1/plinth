// Removes the sample products that `npm run seed` created. Dry run by default.
//
//   npm run seed:clear                 show what would be deleted, delete nothing
//   npm run seed:clear -- --confirm    delete the seeded products
//
// Deletes only products whose slug the seed creates (current and legacy). Never deletes a listing an
// admin created, any user, or any order. Never prints the connection string.
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/order";
import { Product } from "@/models/product";
import { User } from "@/models/user";
import { databaseNameFromUri, parseArgs, PROTECTED_ROLES, selectSeededSlugs } from "./clear-seed-logic";

/** A problem we describe ourselves. Anything else is reported by name only, never by message. */
class UsageError extends Error {}

async function main() {
  const { confirm } = parseArgs(process.argv.slice(2));

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new UsageError("MONGODB_URI is not set. Put it in .env.local, then try again.");
  const dbName = databaseNameFromUri(uri);
  if (!dbName) {
    throw new UsageError(
      "MONGODB_URI has no database name, so MongoDB would silently use a database called \"test\". " +
        "Refusing to run. Add the name after the host, for example .../plinth?retryWrites=true, then try again.",
    );
  }

  await connectDB();
  if (mongoose.connection.name !== dbName) {
    throw new UsageError("The connected database does not match the name in MONGODB_URI. Refusing to run.");
  }

  const [productSlugs, userTotal, protectedUsers, orderTotal] = await Promise.all([
    Product.find().select("slug").lean<{ slug: string }[]>(),
    User.countDocuments(),
    User.countDocuments({ role: { $in: [...PROTECTED_ROLES] } }),
    Order.countDocuments(),
  ]);
  const toDelete = selectSeededSlugs(productSlugs.map((p) => p.slug));

  console.log(`Database: ${dbName}`);
  console.log(`Products: ${productSlugs.length} total, ${toDelete.length} seeded (to delete), ${productSlugs.length - toDelete.length} not seeded (kept)`);
  console.log(`Users:    ${userTotal} total, ${protectedUsers} admin or demo (kept). Would delete 0`);
  console.log(`Orders:   ${orderTotal} total. Would delete 0`);

  if (!confirm) {
    console.log(`\nDry run: nothing was deleted. Run "npm run seed:clear -- --confirm" to delete the ${toDelete.length} seeded products.`);
    return;
  }
  if (toDelete.length === 0) {
    console.log("\nNothing to delete.");
    return;
  }

  const result = await Product.deleteMany({ slug: { $in: toDelete } });
  console.log(`\nDeleted ${result.deletedCount} seeded products. Users and orders were not touched.`);
  console.log('Do not run "npm run seed" again unless you want the sample products back: it recreates them and resets the admin password.');
}

main()
  .catch((err: unknown) => {
    // Our own messages are safe to show. For anything else print only the error name: driver
    // messages can contain host names or parts of the connection string.
    console.error(err instanceof UsageError || (err instanceof Error && /^Unknown option/.test(err.message)) ? err.message : `Failed: ${err instanceof Error ? err.name : "unknown error"}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
