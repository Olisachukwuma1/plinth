// Pure decisions for `npm run seed:clear`. No database, no side effects, so it is easy to test.
import { LEGACY_SLUGS, products } from "./seed-data";

/** Every slug the seed has ever created: the current samples plus the earlier ones. */
export const SEEDED_SLUGS: ReadonlySet<string> = new Set([...products.map((p) => p.slug), ...LEGACY_SLUGS]);

/** Accounts the clear script must never touch. (It deletes no users at all; this is the second fence.) */
export const PROTECTED_ROLES = ["admin", "demo"] as const;

export const isProtectedRole = (role: string | null | undefined): boolean =>
  PROTECTED_ROLES.some((protectedRole) => protectedRole === role);

/**
 * From the slugs found in the database, picks the ones this script may delete: only slugs the seed
 * creates, matched exactly. A listing an admin created has a different slug and is never selected.
 */
export function selectSeededSlugs(existingSlugs: readonly string[]): string[] {
  return [...new Set(existingSlugs)].filter((slug) => SEEDED_SLUGS.has(slug));
}

/**
 * The database name in a MongoDB connection string, or null when there is none. Atlas strings often
 * end in ".net/?options" or ".net?options", which name no database and silently mean "test".
 * Never returns, logs or includes any other part of the string.
 */
export function databaseNameFromUri(uri: string): string | null {
  const match = uri.trim().match(/^mongodb(?:\+srv)?:\/\/[^/?#]*\/([^/?#]*)/);
  if (!match || match[1] === "") return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/** Only an exact `--confirm` deletes. Anything unknown is an error, so a typo can never delete by accident. */
export function parseArgs(argv: readonly string[]): { confirm: boolean } {
  let confirm = false;
  for (const arg of argv) {
    if (arg === "--confirm") confirm = true;
    else throw new Error(`Unknown option "${arg}". The only option is --confirm, which actually deletes.`);
  }
  return { confirm };
}
