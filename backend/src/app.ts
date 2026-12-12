import express from "express";
import cors from "cors";
import productRoutes from "./routes/product.routes";
import orderRoutes from "./routes/order.routes";
import adminAuthRoutes from "./routes/adminAuth.routes";
import adminRoutes from "./routes/admin.routes";
import { requireBasicLogin, allowRoles } from "./middleware/adminAuth";
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Public product reads and customer order creation
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

// Public login
app.use("/api/admin/auth", adminAuthRoutes);

// Protected admin APIs
app.use(
  "/api/admin",
  requireBasicLogin,
  allowRoles("admin", "staff"),
  adminRoutes
);

export default app;