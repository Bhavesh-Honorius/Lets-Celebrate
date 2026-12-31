import mongoose, { Model, Schema } from "mongoose";
import type { CakeConfig } from "@/features/cake-studio/types";

export type CelebrationParticipant = {
  participantId: string;
  displayName: string;
  role: "host" | "guest";
  status: "approved" | "pending";
  joinedAt: Date;
};

export type CelebrationWish = { id: string; participantId: string; displayName: string; message: string; createdAt: Date; selected: boolean };
export type CelebrationReaction = { id: string; participantId: string; displayName: string; emoji: string; createdAt: Date };

export type CelebrationRecord = {
  publicId: string;
  hostId: string;
  hostDisplayName: string;
  title: string;
  recipientName: string;
  occasion: string;
  scheduledAt?: Date;
  cuttingMode: "host" | "collaborative";
  privacy: "link" | "private";
  passwordHash?: string;
  hostApproval: boolean;
  locked: boolean;
  surpriseMode: boolean;
  revealedAt?: Date;
  maxParticipants: number;
  status: "waiting" | "ended";
  revision: number;
  candlesLit: boolean;
  candlesExtinguished: boolean;
  cut: boolean;
  cutAt?: Date;
  cake: CakeConfig;
  participants: CelebrationParticipant[];
  wishes: CelebrationWish[];
  reactions: CelebrationReaction[];
  memorySavedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

const participantSchema = new Schema<CelebrationParticipant>({
  participantId: { type: String, required: true },
  displayName: { type: String, required: true, trim: true, maxlength: 48 },
  role: { type: String, enum: ["host", "guest"], required: true },
  status: { type: String, enum: ["approved", "pending"], required: true, default: "approved" },
  joinedAt: { type: Date, default: Date.now },
}, { _id: false });

const wishSchema = new Schema<CelebrationWish>({
  id: { type: String, required: true }, participantId: { type: String, required: true },
  displayName: { type: String, required: true }, message: { type: String, required: true, trim: true, maxlength: 240 },
  createdAt: { type: Date, required: true, default: Date.now }, selected: { type: Boolean, default: false },
}, { _id: false });
const reactionSchema = new Schema<CelebrationReaction>({
  id: { type: String, required: true }, participantId: { type: String, required: true },
  displayName: { type: String, required: true }, emoji: { type: String, enum: ["❤️", "🎉", "🥳", "🎂", "🎊", "👏"], required: true },
  createdAt: { type: Date, required: true, default: Date.now },
}, { _id: false });

const celebrationSchema = new Schema<CelebrationRecord>({
  publicId: { type: String, required: true, unique: true, index: true, immutable: true },
  hostId: { type: String, required: true, index: true },
  hostDisplayName: { type: String, required: true, trim: true, maxlength: 48 },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  recipientName: { type: String, required: true, trim: true, maxlength: 40 },
  occasion: { type: String, required: true, trim: true, maxlength: 32 },
  scheduledAt: { type: Date },
  cuttingMode: { type: String, enum: ["host", "collaborative"], default: "host" },
  privacy: { type: String, enum: ["link", "private"], default: "link" },
  passwordHash: { type: String, select: false },
  hostApproval: { type: Boolean, default: false },
  locked: { type: Boolean, default: false },
  surpriseMode: { type: Boolean, default: false },
  revealedAt: { type: Date },
  maxParticipants: { type: Number, min: 2, max: 50, default: 30 },
  status: { type: String, enum: ["waiting", "ended"], default: "waiting", index: true },
  revision: { type: Number, default: 0 },
  candlesLit: { type: Boolean, default: false },
  candlesExtinguished: { type: Boolean, default: false },
  cut: { type: Boolean, default: false },
  cutAt: { type: Date },
  cake: { type: Schema.Types.Mixed, required: true },
  participants: { type: [participantSchema], default: [] },
  wishes: { type: [wishSchema], default: [] },
  reactions: { type: [reactionSchema], default: [] },
  memorySavedAt: { type: Date },
}, { timestamps: true, versionKey: false });
celebrationSchema.index({ "participants.participantId": 1, createdAt: -1 });

export const Celebration = (mongoose.models.Celebration as Model<CelebrationRecord> | undefined)
  ?? mongoose.model<CelebrationRecord>("Celebration", celebrationSchema);
