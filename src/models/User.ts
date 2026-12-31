import mongoose, { InferSchemaType, Model, Schema } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 48 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  createdAt: { type: Date, default: Date.now, immutable: true },
});
userSchema.index({ email: 1 }, { unique: true });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = (mongoose.models.User as Model<UserRecord> | undefined)
  ?? mongoose.model<UserRecord>("User", userSchema);
