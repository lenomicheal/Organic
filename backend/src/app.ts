import express, { type ErrorRequestHandler } from "express";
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

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  const status =
    typeof error?.status === "number" && error.status >= 400 && error.status < 500
      ? error.status
      : 500;
  const message =
    status < 500 && typeof error?.message === "string"
      ? error.message
      : "Internal server error";

  res.status(status).json({ message });
};

app.use(errorHandler);

export default app;