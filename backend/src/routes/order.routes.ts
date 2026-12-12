import { randomUUID } from "node:crypto";
import { Router } from "express";
import { sequelize } from "../config/database";
import { Product } from "../models/Product";
import {
  Order,
  OrderItem,
  OrderStatusHistory,
  OrderStatus,
} from "../models/order";

const router = Router();

const includedOrderData = [
  { model: OrderItem, as: "items" },
  { model: OrderStatusHistory, as: "statusHistory" },
];

// Create an order
router.post("/", async (req, res, next) => {
  try {
    const {
      customerName,
      customerPhone,
      customerAddress,
      paymentMode,
      items,
    } = req.body;

    if (
      !customerName ||
      !customerPhone ||
      !customerAddress ||
      !["COD", "ONLINE_DUMMY", "UPI"].includes(paymentMode) ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({ message: "Invalid order details" });
    }

    const createdOrder = await sequelize.transaction(async (transaction) => {
      const preparedItems: Array<{
        productId: number;
        productName: string;
        unitPrice: string;
        quantity: number;
        lineTotal: string;
      }> = [];

      let totalCents = 0;

      for (const item of items) {
        const productId = Number(item.productId);
        const quantity = Number(item.quantity);

        if (
          !Number.isInteger(productId) ||
          productId <= 0 ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          throw Object.assign(new Error("Invalid product or quantity"), {
            statusCode: 400,
          });
        }

        const product = await Product.findByPk(productId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!product) {
          throw Object.assign(new Error(`Product ${productId} not found`), {
            statusCode: 404,
          });
        }

        if (product.stockQuantity < quantity) {
          throw Object.assign(
            new Error(`Not enough stock for ${product.name}`),
            { statusCode: 400 }
          );
        }

        // Convert to cents for arithmetic, then store as a decimal string.
        const unitPriceCents = Math.round(Number(product.price) * 100);
        const lineTotalCents = unitPriceCents * quantity;
        totalCents += lineTotalCents;

        preparedItems.push({
          productId: product.id,
          productName: product.name,
          unitPrice: (unitPriceCents / 100).toFixed(2),
          quantity,
          lineTotal: (lineTotalCents / 100).toFixed(2),
        });

        await product.update(
          { stockQuantity: product.stockQuantity - quantity },
          { transaction }
        );
      }

      const order = await Order.create(
        {
          orderNumber: `ORD-${randomUUID()}`,
          customerName,
          customerPhone,
          customerAddress,
          paymentMode,
          status: "placed",
          total: (totalCents / 100).toFixed(2),
          estimatedDeliveryAt: null,
        },
        { transaction }
      );

      await OrderItem.bulkCreate(
        preparedItems.map((item) => ({
          ...item,
          orderId: order.id,
        })),
        { transaction }
      );

      await OrderStatusHistory.create(
        {
          orderId: order.id,
          status: "placed",
          changedBy: null,
        },
        { transaction }
      );

      return order;
    });

    const fullOrder = await Order.findByPk(createdOrder.id, {
      include: includedOrderData,
    });
    if (!fullOrder) {
      throw new Error("Created order could not be found");
    }
    console.log("Created order:", JSON.stringify(fullOrder));
    
    return res.status(201).json({
      message: "Order placed successfully",
      orderNumber: fullOrder.orderNumber,
      fullOrder,
    });
    // return res.status(201).json(fullOrder);
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;

    if (statusCode) {
      return res.status(statusCode).json({
        message: (error as Error).message,
      });
    }

    next(error);
  }
});

// Read all orders
router.get("/", async (_req, res, next) => {
  try {
    const orders = await Order.findAll({
      include: includedOrderData,
      order: [["createdAt", "DESC"]],
    });

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// Read one order by ID
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findByPk(id, {
      include: includedOrderData,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
});

router.get("/track/:orderNumber", async (req, res, next) => {
  try {
    const { orderNumber } = req.params;

    const order = await Order.findOne({
      where: { orderNumber },
      include: [
        {
          model: OrderItem,
          as: "items",
        },
      ],
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    return res.json(order);
  } catch (error) {
    next(error);
  }
});


// Update order status
router.patch("/:id/status", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const allowedStatuses: OrderStatus[] = [
      "placed",
      "accepted",
      "packed",
      "out_for_delivery",
      "delivered",
    ];
    const status = req.body.status as OrderStatus;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), {
          statusCode: 404,
        });
      }

      await order.update({ status }, { transaction });

      await OrderStatusHistory.create(
        {
          orderId: order.id,
          status,
          changedBy: null,
        },
        { transaction }
      );
    });

    const updatedOrder = await Order.findByPk(id, {
      include: includedOrderData,
    });

    res.json(updatedOrder);
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;

    if (statusCode) {
      return res.status(statusCode).json({
        message: (error as Error).message,
      });
    }

    next(error);
  }
});

export default router;