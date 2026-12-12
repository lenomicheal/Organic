import { Router } from "express";
import { sequelize } from "../config/database";
import {
  Order,
  OrderItem,
  OrderStatusHistory,
  type OrderStatus,
} from "../models/order";

const router = Router();

const orderIncludes = [
  { model: OrderItem, as: "items" },
  { model: OrderStatusHistory, as: "statusHistory" },
];

// Both admin and staff can view orders
router.get("/orders", async (_req, res, next) => {
  try {
    const orders = await Order.findAll({
      include: orderIncludes,
      order: [["createdAt", "DESC"]],
    });
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

router.get("/orders/:id", async (req, res, next) => {
  try {
    const order = await Order.findByPk(Number(req.params.id), {
      include: orderIncludes,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
});

// Both roles may update status. Admin ID is recorded in history.
router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const statuses: OrderStatus[] = [
      "placed",
      "accepted",
      "packed",
      "out_for_delivery",
      "delivered",
    ];
    const status = req.body.status as OrderStatus;

    if (!Number.isInteger(id) || id <= 0 || !statuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order ID or status" });
    }

    await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(id, { transaction });

      if (!order) {
        throw Object.assign(new Error("Order not found"), { statusCode: 404 });
      }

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
    res.json(updatedOrder);
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode) {
      return res.status(statusCode).json({ message: (error as Error).message });
    }
    next(error);
  }
});

export default router;