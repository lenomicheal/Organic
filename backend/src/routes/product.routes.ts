import { Router } from "express";
import { Product } from "../models/Product";
import { requireBasicLogin, allowRoles } from "../middleware/adminAuth";

const router = Router();

//  Create a new product
router.post("/", requireBasicLogin,
  allowRoles("admin"), async (req, res, next) => {
    try {
      const product = await Product.create({
        name: req.body.name,
        description: req.body.description,
        price: req.body.price,
        stockQuantity: req.body.stockQuantity,
        imageUrl: req.body.imageUrl,
      });

      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  });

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

//  Update a product by ID

router.patch("/:id", requireBasicLogin,
  allowRoles("admin"), async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid product ID" });
      }

      const product = await Product.findByPk(id);

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      await product.update({
        name: req.body.name ?? product.name,
        description:
          req.body.description !== undefined
            ? req.body.description
            : product.description,
        price:
          req.body.price !== undefined
            ? String(req.body.price)
            : product.price,
        stockQuantity: req.body.stockQuantity ?? product.stockQuantity,
        imageUrl:
          req.body.imageUrl !== undefined
            ? req.body.imageUrl
            : product.imageUrl,
      });

      return res.json(product);
    } catch (error) {
      next(error);
    }
  });

//  Delete a product by ID

router.delete("/:id", requireBasicLogin,
  allowRoles("admin"), async (req, res, next) => {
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

      return res.status(204).send();
    } catch (error) {
      next(error);
    }
  });





export default router;