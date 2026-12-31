import mongoose from "mongoose";
import { getServerEnv } from "@/lib/env";

const cached = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
};

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose;

  const uri = getServerEnv().MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required to connect to MongoDB.");

  cached.mongooseConnection ??= mongoose.connect(uri, { bufferCommands: false });
  try {
    return await cached.mongooseConnection;
  } catch (error) {
    cached.mongooseConnection = undefined;
    throw error;
  }
}
