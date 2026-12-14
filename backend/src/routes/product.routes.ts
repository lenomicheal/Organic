import { Router } from "express";
import { Product } from "../models/product";
import { requireBasicLogin, allowRoles } from "../middleware/adminAuth";
import {
  emitProductCreated,
  emitProductDeleted,
  emitProductUpdated,
} from "../realtime";

const router = Router();

type ProductFields = {
  name: string;
  description: string | null;
  price: string;
  stockQuantity: number;
  imageUrl: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNumber(value: unknown) {
  if (
    typeof value === "number" ||
    (typeof value === "string" && value.trim() !== "")
  ) {
    return Number(value);
  }
  return Number.NaN;
}

function validateProductBody(
  body: unknown,
  partial: boolean
): { values?: Partial<ProductFields>; message?: string } {
  if (!isRecord(body)) {
    return { message: "A JSON product object is required" };
  }

  const values: Partial<ProductFields> = {};

  if (!partial || "name" in body) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return { message: "Name is required" };
    }
    values.name = body.name.trim();
  }

  if (!partial || "price" in body) {
    const price = parseNumber(body.price);
    if (!Number.isFinite(price) || price <= 0) {
      return { message: "Price must be greater than zero" };
    }
    values.price = price.toFixed(2);
  }

  if (!partial || "stockQuantity" in body) {
    const stockQuantity =
      !partial && body.stockQuantity === undefined
        ? 0
        : parseNumber(body.stockQuantity);
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return { message: "Stock quantity must be a non-negative integer" };
    }
    values.stockQuantity = stockQuantity;
  }

  for (const field of ["description", "imageUrl"] as const) {
    if (field in body) {
      const value = body[field];
      if (value !== null && typeof value !== "string") {
        return { message: `${field} must be a string or null` };
      }
      values[field] = value;
    }
  }

  if (partial && Object.keys(values).length === 0) {
    return { message: "At least one product field must be provided" };
  }

  return { values };
}

// Create a new product
router.post(
  "/",
  requireBasicLogin,
  allowRoles("admin"),
  async (req, res, next) => {
    try {
      const result = validateProductBody(req.body, false);
      if (!result.values) {
        return res.status(400).json({ message: result.message });
      }

      const { name, price } = result.values;
      if (!name || !price) {
        return res.status(400).json({
          message: "Name and price are required",
        });
      }

      const product = await Product.create({
        name,
        price,
        description: result.values.description ?? null,
        stockQuantity: result.values.stockQuantity ?? 0,
        imageUrl: result.values.imageUrl ?? null,
      });
      emitProductCreated(product);
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  }
);

// Retrieve all products
router.get("/", async (_req, res, next) => {
  try {
    const products = await Product.findAll({
      order: [["id", "ASC"]],
    });

    res.json(products);
  } catch (error) {
    next(error);
  }
});

// Retrieve a product by ID
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json(product);
  } catch (error) {
    next(error);
  }
});

// Update a product by ID
router.patch(
  "/:id",
  requireBasicLogin,
  allowRoles("admin"),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid product ID" });
      }

      const result = validateProductBody(req.body, true);
      if (!result.values) {
        return res.status(400).json({ message: result.message });
      }

      const product = await Product.findByPk(id);

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      await product.update(result.values);
      emitProductUpdated(product);

      return res.json(product);
    } catch (error) {
      next(error);
    }
  }
);


// Delete a product by ID
router.delete(
  "/:id",
  requireBasicLogin,
  allowRoles("admin"),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid product ID" });
      }

      const product = await Product.findByPk(id);

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      await product.destroy();
      emitProductDeleted(product.id);

      return res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;