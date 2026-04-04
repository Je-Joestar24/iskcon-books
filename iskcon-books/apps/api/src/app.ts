import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { env, connectDatabase } from "./config";
import { errorHandler } from "./middleware";

import authRoutes from "./modules/auth/auth.routes";
import resetPasswordRoutes from "./modules/resetpassword/resetpassword.routes";
import usersRoutes from "./modules/users/users.routes";
import booksRoutes from "./modules/books/books.routes";
import distributionsRoutes from "./modules/distributions/distributions.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import ledgerRoutes from "./modules/ledger/ledger.routes";
import allocationsRoutes from "./modules/allocations/allocations.routes";
import purchasesRoutes from "./modules/purchases/purchases.routes";
import reportsRoutes from "./modules/reports/reports.routes";
import auditRoutes from "./modules/audit/audit.routes";

const app = express();

// Global middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("combined"));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/reset-password", resetPasswordRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/books", booksRoutes);
app.use("/api/distributions", distributionsRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/ledger", ledgerRoutes);
app.use("/api/allocations", allocationsRoutes);
app.use("/api/purchase-orders", purchasesRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/audit-events", auditRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Books API',
    version: '1.0.0',
    status: 'running',
  });
});
// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// Error handler
app.use(errorHandler);

// Start server
async function start() {
  await connectDatabase();
  app.listen(env.PORT, () => {
    console.log(
      `API server running on port ${env.PORT} in ${env.NODE_ENV} mode`
    );
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export default app;
