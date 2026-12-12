import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { Order } from "./models/order";
import { verifyAdminCredentials } from "./middleware/adminAuth";

let socketServer: Server | undefined;

function serializeOrder(order: Order) {
  const payload = { ...order.toJSON() };
  Reflect.deleteProperty(payload, "idempotencyKey");
  Reflect.deleteProperty(payload, "idempotencyFingerprint");
  return payload;
}

export function initializeRealtime(server: HttpServer) {
  if (socketServer) {
    throw new Error("Socket.IO has already been initialized");
  }

  socketServer = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_ORIGIN?.split(",") ?? "*",
    },
  });

  socketServer.use(async (socket, next) => {
    const { username, password } = socket.handshake.auth;

    if (username === undefined && password === undefined) {
      return next();
    }

    if (typeof username !== "string" || typeof password !== "string") {
      return next(new Error("Invalid admin credentials"));
    }

    try {
      const admin = await verifyAdminCredentials(username, password);
      if (!admin) {
        return next(new Error("Invalid admin credentials"));
      }

      socket.data.admin = admin;
      return next();
    } catch (error) {
      return next(
        error instanceof Error ? error : new Error("Admin authentication failed")
      );
    }
  });

  socketServer.on("connection", (socket) => {
    if (socket.data.admin) {
      socket.join("admin:orders");
    }

    socket.on("joinOrder", (orderNumber: unknown) => {
      void (async () => {
        if (typeof orderNumber !== "string" || !orderNumber.trim()) {
          socket.emit("orderTrackingError", {
            message: "A valid order number is required",
          });
          return;
        }

        const order = await Order.findOne({
          attributes: ["id"],
          where: { orderNumber: orderNumber.trim() },
        });

        if (!order) {
          socket.emit("orderTrackingError", { message: "Order not found" });
          return;
        }

        await socket.join(`order:${order.id}`);
      })().catch((error: unknown) => {
        console.error("Could not join order tracking room:", error);
        socket.emit("orderTrackingError", {
          message: "Unable to start order tracking",
        });
      });
    });
  });

  return socketServer;
}

function getSocketServer() {
  if (!socketServer) {
    throw new Error("Socket.IO has not been initialized");
  }
  return socketServer;
}

export function emitNewOrderPlaced(order: Order) {
  getSocketServer()
    .to("admin:orders")
    .emit("newOrderPlaced", serializeOrder(order));
}

export function emitOrderStatusUpdated(order: Order) {
  const io = getSocketServer();

  io.to(`order:${order.id}`).emit("orderStatusUpdated", {
    orderNumber: order.orderNumber,
    status: order.status,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    updatedAt: order.updatedAt,
    statusHistory: order.get("statusHistory"),
  });
  io.to("admin:orders").emit("orderStatusUpdated", serializeOrder(order));
}
