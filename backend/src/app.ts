import express from "express";
import cors from "cors";
import productRoutes from "./routes/product.routes";
import orderRoutes from "./routes/order.routes";
import adminAuthRoutes from "./routes/adminAuth.routes";
import adminOrderRoutes from "./routes/adminAuth.routes";
import {
  allowRoles,
  requireBasicLogin,
} from "./middleware/adminAuth";

const app = express();

app.use(cors());
app.use(express.json());

// API routes 

// Product routes
app.use("/api/products", productRoutes);

// Order routes
app.use("/api/orders", orderRoutes);

//admin authentication routes
app.use("/api/admin/auth", adminAuthRoutes);

app.use(
  "/api/admin/orders",
  requireBasicLogin,
  allowRoles("admin", "staff"),
  adminOrderRoutes
);


export default app; 


