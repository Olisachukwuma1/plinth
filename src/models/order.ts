import { type InferSchemaType, type Model, Schema, model, models } from "mongoose";
import { ORDER_CANCEL_REASONS, ORDER_STATUSES, PRODUCE_UNITS } from "@/types";

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    priceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    qty: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // Snapshot of how the item was sold (optional: older orders do not have it).
    unit: { type: String, enum: PRODUCE_UNITS },
    unitLabel: String,
  },
  { _id: false },
);

const addressSchema = new Schema(
  {
    name: { type: String, required: true },
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: String,
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    shippingCents: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", required: true },
    stripeSessionId: { type: String, unique: true, sparse: true },
    // Set when the webhook claims the payment. Needed to refund if stock ran out.
    paymentIntentId: String,
    cancelReason: { type: String, enum: ORDER_CANCEL_REASONS },
    // Stripe refund id and time, set once the refund exists. Absent means not refunded (yet).
    stripeRefundId: String,
    refundedAt: Date,
    shippingAddress: { type: addressSchema },
  },
  { timestamps: true },
);

export type OrderDoc = InferSchemaType<typeof orderSchema>;

export const Order: Model<OrderDoc> =
  (models.Order as Model<OrderDoc> | undefined) ?? model<OrderDoc>("Order", orderSchema);
