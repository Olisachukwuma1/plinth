import { describe, expect, it } from "vitest";
import {
  databaseNameFromUri,
  isProtectedRole,
  parseArgs,
  PROTECTED_ROLES,
  SEEDED_SLUGS,
  selectSeededSlugs,
} from "./clear-seed-logic";
import { LEGACY_SLUGS, products } from "./seed-data";

describe("which products are selected for deletion", () => {
  it("selects every slug the seed creates, current and legacy", () => {
    const all = [...products.map((p) => p.slug), ...LEGACY_SLUGS];
    expect(selectSeededSlugs(all).sort()).toEqual([...new Set(all)].sort());
    expect(products.length).toBe(14);
  });

  it("never selects a listing an admin created", () => {
    const existing = ["brown-rice", "kale-bunch-from-admin", "my-own-listing", "white-yam", "brass-desk-lamp"];
    expect(selectSeededSlugs(existing).sort()).toEqual(["brass-desk-lamp", "brown-rice", "white-yam"]);
  });

  it("matches slugs exactly: near-misses and other casing are kept", () => {
    expect(selectSeededSlugs(["brown-rice-2", "Brown-Rice", "brown-rice ", "brown", ""])).toEqual([]);
  });

  it("selects nothing from an empty or fully admin-made catalogue", () => {
    expect(selectSeededSlugs([])).toEqual([]);
    expect(selectSeededSlugs(["a", "b", "c"])).toEqual([]);
  });

  it("ignores duplicates in the input", () => {
    expect(selectSeededSlugs(["white-yam", "white-yam"])).toEqual(["white-yam"]);
  });

  it("the seed data itself is consistent: unique slugs, none shared with the legacy list", () => {
    const slugs = products.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((s) => LEGACY_SLUGS.includes(s))).toEqual([]);
    expect(SEEDED_SLUGS.size).toBe(slugs.length + new Set(LEGACY_SLUGS).size);
  });
});

describe("protected accounts", () => {
  it("admin and demo are protected, customers and unknown roles are not", () => {
    expect(PROTECTED_ROLES).toEqual(["admin", "demo"]);
    expect(isProtectedRole("admin")).toBe(true);
    expect(isProtectedRole("demo")).toBe(true);
    expect(isProtectedRole("user")).toBe(false);
    expect(isProtectedRole(undefined)).toBe(false);
    expect(isProtectedRole(null)).toBe(false);
  });
});

describe("databaseNameFromUri", () => {
  it("returns the database name from standard and srv strings", () => {
    expect(databaseNameFromUri("mongodb+srv://u:p@cluster0.abc.mongodb.net/plinth?retryWrites=true&w=majority")).toBe("plinth");
    expect(databaseNameFromUri("mongodb://u:p@h1:27017,h2:27017,h3:27017/shop?ssl=true&replicaSet=rs0")).toBe("shop");
    expect(databaseNameFromUri("mongodb://localhost:27017/plinth")).toBe("plinth");
  });

  it("returns null when the string names no database", () => {
    expect(databaseNameFromUri("mongodb+srv://u:p@cluster0.abc.mongodb.net/?retryWrites=true")).toBeNull();
    expect(databaseNameFromUri("mongodb+srv://u:p@cluster0.abc.mongodb.net?retryWrites=true")).toBeNull();
    expect(databaseNameFromUri("mongodb://u:p@h1:27017,h2:27017/?ssl=true&replicaSet=rs0&authSource=admin")).toBeNull();
    expect(databaseNameFromUri("mongodb://localhost:27017")).toBeNull();
    expect(databaseNameFromUri("mongodb://localhost:27017/")).toBeNull();
  });

  it("returns null for strings that are not MongoDB URIs", () => {
    expect(databaseNameFromUri("")).toBeNull();
    expect(databaseNameFromUri("postgres://u:p@host/db")).toBeNull();
    expect(databaseNameFromUri("not a uri")).toBeNull();
  });

  it("only ever returns the database name, never credentials", () => {
    const name = databaseNameFromUri("mongodb+srv://someuser:s3cret@cluster0.abc.mongodb.net/plinth?x=1");
    expect(name).toBe("plinth");
    expect(String(name)).not.toContain("s3cret");
  });
});

describe("parseArgs", () => {
  it("is a dry run unless --confirm is given", () => {
    expect(parseArgs([])).toEqual({ confirm: false });
    expect(parseArgs(["--confirm"])).toEqual({ confirm: true });
  });

  it("rejects anything else so a typo can never delete by accident", () => {
    expect(() => parseArgs(["--confirmed"])).toThrow(/Unknown option/);
    expect(() => parseArgs(["-y"])).toThrow(/Unknown option/);
    expect(() => parseArgs(["--confirm", "--force"])).toThrow(/Unknown option/);
  });
});
