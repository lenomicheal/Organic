export type OrderStatus =
  | "placed"
  | "accepted"
  | "packed"
  | "out_for_delivery"
  | "delivered";

export type PaymentMode = "COD" | "ONLINE_DUMMY";

export interface OrderItem {
  id: number;
  productId: number | null;
  productName: string;
  productImageUrl: string | null;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
}

export interface OrderStatusHistory {
  id: number;
  status: OrderStatus;
  changedBy: number | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMode: PaymentMode;
  status: OrderStatus;
  total: string;
  estimatedDeliveryAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  statusHistory: OrderStatusHistory[];
}

export interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  total: string;
  paymentMode: PaymentMode;
  estimatedDeliveryAt: string | null;
  createdAt: string;
  items: OrderItem[];
  statusHistory: OrderStatusHistory[];
}

export interface OrderStatusUpdate {
  orderNumber: string;
  status: OrderStatus;
  estimatedDeliveryAt: string | null;
  updatedAt: string;
  statusHistory: OrderStatusHistory[];
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMode: PaymentMode;
  items: Array<{ productId: number; quantity: number }>;
}

export interface CreateOrderResponse {
  message: string;
  orderNumber: string;
  fullOrder: Order;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: "Order placed",
  accepted: "Accepted",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
};

export const ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "accepted",
  "packed",
  "out_for_delivery",
  "delivered",
];
