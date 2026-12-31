import mongoose, { Model, Schema } from "mongoose";

export type RateLimitRecord = { _id: string; count: number; expiresAt: Date };
const schema = new Schema<RateLimitRecord>({
  _id: { type: String, required: true },
  count: { type: Number, required: true, min: 0, default: 0 },
  expiresAt: { type: Date, required: true },
}, { versionKey: false });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit = (mongoose.models.RateLimit as Model<RateLimitRecord> | undefined)
  ?? mongoose.model<RateLimitRecord>("RateLimit", schema);
