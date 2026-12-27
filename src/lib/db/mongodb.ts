import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI не заданий у .env");
}

// Кешуємо з'єднання, щоб уникнути повторних підключень при hot reload у dev-режимі
let cached = global.mongooseConnection;

if (!cached) {
  cached = global.mongooseConnection = { conn: null, promise: null };
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  cached.promise ??= mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
  });

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Невдалу спробу не запам'ятовуємо, інакше сайт не оживе навіть після відновлення бази
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
