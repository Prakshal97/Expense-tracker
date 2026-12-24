import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import workspaceRoutes from "./routes/workspaces.js";
import transactionRoutes from "./routes/transactions.js";

const app = express();
const PORT = process.env.PORT || 4000;

const allowedOrigin = process.env.CLIENT_ORIGIN;
app.use(cors(allowedOrigin ? { origin: allowedOrigin } : {}));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/workspaces/:workspaceId/transactions", transactionRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use((req, res) => res.status(404).json({ error: "Not found." }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.publicMessage || "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`Founder Ledger API running on http://localhost:${PORT}`);
  // Private server-log diagnostic only (never sent over the network) — lengths only, never the actual secret values.
  const mask = (v) => (v ? `set, length=${v.length}, has_leading_or_trailing_space=${v !== v.trim()}` : "MISSING");
  console.log("Cloudinary config check:", {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "MISSING",
    apiKey: mask(process.env.CLOUDINARY_API_KEY),
    apiSecret: mask(process.env.CLOUDINARY_API_SECRET),
  });
});
