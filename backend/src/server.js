import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import verifyRoutes from "./routes/verify.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const { PORT = 5000, MONGODB_URI, JWT_SECRET, CLIENT_URL } = process.env;

if (!MONGODB_URI || !JWT_SECRET) {
  console.error("❌ Mungon MONGODB_URI ose JWT_SECRET te skedari .env");
  process.exit(1);
}

const app = express();
app.use(cors({ origin: CLIENT_URL ? CLIENT_URL.split(",") : true }));
app.use(express.json({ limit: "100kb" }));

// Kontroll i shpejtë: http://localhost:5000/api/health
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "e lidhur" : "e shkëputur" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/verify", verifyRoutes);

app.use(notFound);
app.use(errorHandler);

connectDB(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`🚀 API po punon në http://localhost:${PORT}/api`));
  })
  .catch((err) => {
    console.error("❌ Nuk u lidh me MongoDB:", err.message);
    process.exit(1);
  });