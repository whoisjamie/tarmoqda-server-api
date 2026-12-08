import "bun";
import mongoose from "mongoose";
import config from "./config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { putlimit, refreshToken } from "./middlewares";
// user routers
import clientAuthRoutes from "./routes/client.auth";
import me from "./routes/client";
//business routers
import staffAuthRoutes from "./routes/biz.auth";
import biz from "./routes/business";

import adminAuthRoutes from "./routes/admin.auth";
import adminRoutes from "./routes/admin.ts";

// public router
import openroutes from "./routes/public";
import uploader from "./routes/upload";
import { logger } from "./utils";
const app = express();

app.use(express.static("public"));
app
  .use(cors({ origin: config.origin, credentials: true }))
  .use(cookieParser())
  .use(morgan("dev"))
  .use(express.json({ limit: "10mb" }))
  .use(express.urlencoded({ extended: true, limit: "10mb" }))
  .use(putlimit({ time: 60, max: 60 })); // Global rate limiter (basic DDoS protection)

// Client auth (mobile + web)
app.use("/v1/client/auth", clientAuthRoutes);
app.use("/v1/client", me);

// Staff auth (web only)
app.use("/v1/staff/auth", staffAuthRoutes);
app.use("/v1/staff", biz);

// Admin auth (web only)
app.use("/v1/admin/auth", adminAuthRoutes);
app.use("/v1/admin", adminRoutes);

// Refresh token endpoint (all user types)
app.post("/v1/refresh", refreshToken);

// this is for uplaoding img/files
app.use("/v1/upload", uploader);

// open routes for getting job posts and profiles
app.use("/v1/open", openroutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ ok: true, timestamp: Date.now() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
    path: req.path,
  });
});

mongoose
  .connect(config.db)
  .then(() => logger.info("MongoDB connected"))
  .catch((err) => {
    logger.error("MongoDB connection failed:", err);
    process.exit(0); // Exit if DB connection fails
  });

app.listen(process.env.PORT || 3000, () => logger.info("Server is running"));

process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  mongoose.connection.close();
  process.exit(0); // Graceful shutdown
});
