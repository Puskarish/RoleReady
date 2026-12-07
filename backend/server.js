import "dotenv/config";
import cors from "cors";
import express from "express";
import multer from "multer";
import connectDB from "./config/db.js";
import sessionRoutes from "./routes/sessionRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "RoleReady API",
    status: "healthy",
  });
});

app.use("/api/sessions", sessionRoutes);

// Centralized error handler for Multer, validation, and unexpected errors
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Resume PDF exceeds the 5MB size limit."
        : err.message;
    return res.status(400).json({ success: false, message });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`RoleReady backend running on http://localhost:${PORT}`);
  });
};

startServer();
