import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { isCloudinaryUrl } from "@/lib/cloudinary";
import { PRODUCE_UNITS } from "@/types";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Images must already live in /public: uploads are never written to disk.
const LOCAL_IMAGE = /^\/[A-Za-z0-9_\-./]+$/;

/** A /public path, a Cloudinary URL from this account, or an https URL on the configured IMAGE_HOST. */
export function isAllowedImage(value: string): boolean {
  if (value.includes("..")) return false;
  if (LOCAL_IMAGE.test(value)) return true;
  if (isCloudinaryUrl(value)) return true;
  const host = process.env.IMAGE_HOST?.trim();
  if (!host) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === host;
  } catch {
    return false;
  }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

/** "24.99" -> 2499, using string maths so there is no floating point drift. */
function dollarsToCents(value: string): number {
  const [whole, frac = ""] = value.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

const lines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120, "Name is too long"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, "Slug is too long")
    .refine((v) => v === "" || SLUG.test(v), "Use lowercase letters, numbers and hyphens"),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000, "Description is too long"),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter a price like 24.99")
    .transform(dollarsToCents),
  category: z.enum(CATEGORIES, "Choose a category"),
  stock: z.coerce.number("Enter a whole number").int("Enter a whole number").min(0, "Stock cannot be negative").max(100_000),
  rating: z.coerce.number("Enter a rating from 0 to 5").min(0, "Rating is 0 to 5").max(5, "Rating is 0 to 5"),
  featured: z.boolean(),
  unit: z.enum(PRODUCE_UNITS, "Choose how it is sold"),
  unitLabel: z.string().trim().min(1, "Describe the unit, for example 50 kg bag").max(60, "Unit label is too long"),
  origin: z.string().trim().min(2, "Enter the farm or region").max(80, "Origin is too long"),
  harvestDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a harvest date")
    .transform((v, ctx) => {
      const date = new Date(`${v}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== v) {
        ctx.issues.push({ code: "custom", message: "Pick a valid date", input: v });
        return z.NEVER;
      }
      if (date.getTime() > Date.now()) {
        ctx.issues.push({ code: "custom", message: "Harvest date cannot be in the future", input: v });
        return z.NEVER;
      }
      return date;
    }),
  organic: z.boolean(),
  inSeason: z.boolean(),
  minOrderQty: z.coerce.number("Enter a whole number").int("Enter a whole number").min(1, "Minimum is 1").max(10_000),
  images: z
    .string()
    .transform(lines)
    .pipe(z.array(z.string().refine(isAllowedImage, "Use a /public path, an uploaded Cloudinary image, or an https URL on the configured IMAGE_HOST")).max(4, "At most 4 images")),
  specs: z.string().transform((value, ctx) => {
    const out: { label: string; value: string }[] = [];
    for (const line of lines(value)) {
      const i = line.indexOf(":");
      const label = line.slice(0, i).trim();
      const val = line.slice(i + 1).trim();
      if (i < 1 || !val || label.length > 60 || val.length > 120) {
        ctx.issues.push({ code: "custom", message: `Use "Label: Value" on each line (check: ${line.slice(0, 30)})`, input: value });
        return z.NEVER;
      }
      out.push({ label, value: val });
    }
    if (out.length > 20) {
      ctx.issues.push({ code: "custom", message: "At most 20 specs", input: value });
      return z.NEVER;
    }
    return out;
  }),
});

export const productIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid product id");

export type ProductFormValues = z.infer<typeof productFormSchema>;
