import { apiRequest } from "./client";
import type {
  CreateOrderInput,
  CreateOrderResponse,
  Order,
  OrderStatus,
  TrackedOrder,
} from "../types/order";

export function createOrder(
  order: CreateOrderInput,
  idempotencyKey: string
) {
  return apiRequest<CreateOrderResponse>("/api/orders", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(order),
  });
}

export function getTrackedOrder(orderNumber: string) {
  return apiRequest<TrackedOrder>(
    `/api/orders/track/${encodeURIComponent(orderNumber)}`
  );
}

export function getAdminOrders(authorization: string) {
  return apiRequest<Order[]>("/api/admin/orders", {}, authorization);
}

export function getAdminOrder(id: number, authorization: string) {
  return apiRequest<Order>(`/api/admin/orders/${id}`, {}, authorization);
}

export function updateOrderStatus(
  id: number,
  status: OrderStatus,
  authorization: string
) {
  return apiRequest<Order>(
    `/api/admin/orders/${id}/status`,
    { method: "PATCH", body: JSON.stringify({ status }) },
    authorization
  );
}
