import { type InferSchemaType, type Model, Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Hidden from queries by default; select it explicitly when verifying a login.
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ["user", "admin", "demo"], default: "user", required: true },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> =
  (models.User as Model<UserDoc> | undefined) ?? model<UserDoc>("User", userSchema);
