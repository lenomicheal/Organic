import { createHash, randomUUID } from "node:crypto";
import { Router } from "express";
import { UniqueConstraintError } from "sequelize";
import { sequelize } from "../config/database";
import { Product } from "../models/product";
import {
  Order,
  OrderItem,
  OrderStatusHistory,
} from "../models/order";
import { emitNewOrderPlaced, emitProductUpdated } from "../realtime";

const router = Router();

const includedOrderData = [
  { model: OrderItem, as: "items" },
  { model: OrderStatusHistory, as: "statusHistory" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function serializeOrder(order: Order) {
  const payload = { ...order.toJSON() };
  Reflect.deleteProperty(payload, "idempotencyKey");
  Reflect.deleteProperty(payload, "idempotencyFingerprint");
  return payload;
}

async function findOrderByIdempotencyKey(idempotencyKey: string) {
  return Order.findOne({
    where: { idempotencyKey },
    include: includedOrderData,
  });
}

// Create an order
router.post("/", async (req, res, next) => {
  let idempotencyKey: string | undefined;
  let requestFingerprint: string | undefined;

  try {
    idempotencyKey = req.get("Idempotency-Key")?.trim();
    if (!idempotencyKey || idempotencyKey.length > 100) {
      return res.status(400).json({
        message: "A unique Idempotency-Key header (1-100 characters) is required",
      });
    }

    const body = req.body;
    if (!isRecord(body)) {
      return res.status(400).json({ message: "Invalid order details" });
    }

    const customerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";
    const customerPhone =
      typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
    const customerAddress =
      typeof body.customerAddress === "string"
        ? body.customerAddress.trim()
        : "";
    const paymentMode = body.paymentMode;
    const items = body.items;

    if (/[<>]/.test(customerName)) {
      return res.status(400).json({
        message: "Name must be plain text without HTML tags",
      });
    }

    if (!/^[0-9]{10}$/.test(customerPhone)) {
      return res.status(400).json({
        message: "Phone number must contain exactly 10 digits",
      });
    }

    if (
      customerAddress.length > 500 ||
      /[<>]/.test(customerAddress)
    ) {
      return res.status(400).json({
        message: "Delivery address must be plain text without HTML tags",
      });
    }

    if (
      !customerName ||
      customerName.length > 120 ||
      !customerPhone ||
      !customerAddress ||
      (paymentMode !== "COD" && paymentMode !== "ONLINE_DUMMY" && paymentMode !== "UPI") ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return res.status(400).json({ message: "Invalid order details" });
    }

    const requestedItems: Array<{ productId: number; quantity: number }> = [];
    for (const item of items) {
      if (!isRecord(item)) {
        return res.status(400).json({ message: "Invalid order item" });
      }

      const productId = Number(item.productId);
      const quantity = Number(item.quantity);
      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity",
        });
      }
      requestedItems.push({ productId, quantity });
    }

    requestFingerprint = createHash("sha256")
      .update(
        JSON.stringify({
          customerName,
          customerPhone,
          customerAddress,
          paymentMode,
          items: requestedItems,
        })
      )
      .digest("hex");

    const existingOrder = await findOrderByIdempotencyKey(idempotencyKey);
    if (existingOrder) {
      if (existingOrder.idempotencyFingerprint !== requestFingerprint) {
        return res.status(409).json({
          message: "Idempotency-Key was already used for a different order",
        });
      }
      return res.status(200).json({
        message: "Order already placed",
        orderNumber: existingOrder.orderNumber,
        fullOrder: serializeOrder(existingOrder),
      });
    }

    const createdOrder = await sequelize.transaction(async (transaction) => {
      const preparedItems: Array<{
        productId: number;
        productName: string;
        productImageUrl: string | null;
        unitPrice: string;
        quantity: number;
        lineTotal: string;
      }> = [];

      let totalCents = 0;

      for (const { productId, quantity } of requestedItems) {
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
          productImageUrl: product.imageUrl,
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
          estimatedDeliveryAt: new Date(Date.now() + 45 * 60 * 1000),
          idempotencyKey,
          idempotencyFingerprint: requestFingerprint,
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

    const updatedProducts = await Product.findAll({
      where: { id: [...new Set(requestedItems.map((item) => item.productId))] },
    });
    for (const product of updatedProducts) {
      emitProductUpdated(product);
    }

    emitNewOrderPlaced(fullOrder);
    return res.status(201).json({
      message: "Order placed successfully",
      orderNumber: fullOrder.orderNumber,
      fullOrder: serializeOrder(fullOrder),
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError && idempotencyKey) {
      const existingOrder = await findOrderByIdempotencyKey(idempotencyKey);
      if (existingOrder) {
        if (existingOrder.idempotencyFingerprint !== requestFingerprint) {
          return res.status(409).json({
            message: "Idempotency-Key was already used for a different order",
          });
        }
        return res.status(200).json({
          message: "Order already placed",
          orderNumber: existingOrder.orderNumber,
          fullOrder: serializeOrder(existingOrder),
        });
      }
    }

    const statusCode = (error as { statusCode?: number }).statusCode;

    if (statusCode) {
      return res.status(statusCode).json({
        message: (error as Error).message,
      });
    }

    next(error);
  }
});


// Retrieve an order by order number
router.get("/track/:orderNumber", async (req, res, next) => {
  try {
    const { orderNumber } = req.params;

    const order = await Order.findOne({
      attributes: [
        "orderNumber",
        "status",
        "total",
        "paymentMode",
        "estimatedDeliveryAt",
        "createdAt",
      ],
      where: { orderNumber },
      include: [
        {
          model: OrderItem,
          as: "items",
        },
        {
          model: OrderStatusHistory,
          as: "statusHistory",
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

export default router;