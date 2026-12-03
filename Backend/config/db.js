import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export const dbConnect = async () => {
  try {
    const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
    if (!mongoUrl) {
      throw new Error("Set MONGODB_URL or MONGODB_URI to connect to MongoDB.");
    }

    await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 5000,
      family: 4,
    });
    console.log("✅ Connected to MongoDB");
  } catch (error) {
    console.error("❌ Connection Failed");
    console.error(error);
  }
};