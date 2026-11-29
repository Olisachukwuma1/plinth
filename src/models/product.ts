import { type InferSchemaType, type Model, Schema, model, models } from "mongoose";

const specSchema = new Schema(
  { label: { type: String, required: true, trim: true }, value: { type: String, required: true, trim: true } },
  { _id: false },
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    // All money is integer cents.
    priceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    category: { type: String, required: true, trim: true, index: true },
    images: { type: [String], default: [] },
    stock: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    featured: { type: Boolean, default: false },
    specs: { type: [specSchema], default: [] },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text" });

export type ProductDoc = InferSchemaType<typeof productSchema>;

export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc> | undefined) ?? model<ProductDoc>("Product", productSchema);
