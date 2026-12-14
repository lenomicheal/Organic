import { Router } from "express";
import { sequelize } from "../config/database";
import {
  Order,
  OrderItem,
  ORDER_STATUSES,
  OrderStatusHistory,
  type OrderStatus,
} from "../models/order";
import { emitOrderStatusUpdated } from "../realtime";

const router = Router();

const orderIncludes = [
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

function isOrderStatus(value: unknown): value is OrderStatus {
  return ORDER_STATUSES.some((status) => status === value);
}

// Both admin and staff can view orders
router.get("/orders", async (_req, res, next) => {
  try {
    const orders = await Order.findAll({
      include: orderIncludes,
      order: [["createdAt", "DESC"]],
    });
    res.json(orders.map(serializeOrder));
  } catch (error) {
    next(error);
  }
});

// Retrieve an order by ID
router.get("/orders/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findByPk(id, {
      include: orderIncludes,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(serializeOrder(order));
  } catch (error) {
    next(error);
  }
});

// Both roles may update status. Admin ID is recorded in history.
router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const body = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    if (!isRecord(body) || !isOrderStatus(body.status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }
    const status = body.status;
    let statusChanged = false;

    await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { statusCode: 404 });
      }

      if (order.status === status) {
        return;
      }

      statusChanged = true;
      await order.update({ status }, { transaction });

      await OrderStatusHistory.create(
        {
          orderId: order.id,
          status,
          changedBy: res.locals.admin.id,
        },
        { transaction }
      );
    });

    const updatedOrder = await Order.findByPk(id, { include: orderIncludes });
    if (!updatedOrder) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (statusChanged) {
      emitOrderStatusUpdated(updatedOrder);
    }
    res.json(serializeOrder(updatedOrder));
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode) {
      return res.status(statusCode).json({ message: (error as Error).message });
    }
    next(error);
  }
});

export default router;