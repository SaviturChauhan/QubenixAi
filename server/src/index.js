import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5001;

if (process.env.NODE_ENV === "production") {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes("replace_with")) {
    console.error("FATAL: JWT_SECRET environment variable must be set to a strong secret in production.");
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error("FATAL: MONGO_URI environment variable is required in production.");
    process.exit(1);
  }
}

const startServer = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(
      `Qubenix AI IMS server running on port ${PORT} (${process.env.NODE_ENV || "development"})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, closing server gracefully...`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

startServer();
