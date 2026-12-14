import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import { getTrackedOrder } from "../api/orders";
import { VITE_API_BASE_URL } from "../api/client";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatusUpdate,
  type TrackedOrder,
} from "../types/order";
import { formatDate, formatMoney } from "../utils/format";

interface TrackingError {
  message: string;
}

export function TrackOrderPage() {
  const { orderNumber = "" } = useParams();
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    let active = true;
    let requestVersion = 0;
    const socket = io(VITE_API_BASE_URL, {
      transports: ["websocket", "polling"],
    });

    const loadOrder = () => {
      const version = ++requestVersion;
      getTrackedOrder(orderNumber)
        .then((result) => {
          if (active && version === requestVersion) {
            setOrder(result);
            setError("");
          }
        })
        .catch((cause: unknown) => {
          if (active && version === requestVersion) {
            setError(cause instanceof Error ? cause.message : "Could not load this order");
          }
        })
        .finally(() => {
          if (active && version === requestVersion) setLoading(false);
        });
    };
    const refreshTimer = window.setInterval(loadOrder, 15000);

    loadOrder();

    socket.on("connect", () => {
      if (!active) return;
      setSocketConnected(true);
      socket.emit("joinOrder", orderNumber);
      loadOrder();
    });
    socket.on("disconnect", () => setSocketConnected(false));
    socket.on("connect_error", () => setSocketConnected(false));
    socket.on("orderTrackingError", (result: TrackingError) => {
      if (active) setError(result.message);
    });
    socket.on("orderStatusUpdated", (update: OrderStatusUpdate) => {
      if (!active || update.orderNumber !== orderNumber) return;
      requestVersion += 1;
      setOrder((current) =>
        current
          ? {
              ...current,
              status: update.status,
              estimatedDeliveryAt: update.estimatedDeliveryAt,
              statusHistory: update.statusHistory,
            }
          : current
      );
      loadOrder();
    });

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      socket.disconnect();
    };
  }, [orderNumber]);

  if (loading) {
    return <div className="page-container loading-state">Finding your order...</div>;
  }
  if (error || !order) {
    return (
      <section className="page-container page-section">
        <div className="alert alert-error" role="alert">
          {error || "Order not found"}
        </div>
        <Link className="text-link" to="/products">Back to shop</Link>
      </section>
    );
  }

  const currentIndex = ORDER_STATUSES.indexOf(order.status);

  return (
    <section className="page-container page-section">
      <div className="tracking-header">
        <div>
          <span className="eyebrow">Order tracking</span>
          <h1>
            {order.status === "placed"
              ? "We have received your order."
              : order.status === "delivered"
                ? "Your order has been delivered."
                : "Your order is on its way."}
          </h1>
          <p>Order <strong>{order.orderNumber}</strong></p>
        </div>
        <div className="delivery-estimate">
          <span>Estimated delivery</span>
          <strong>{formatDate(order.estimatedDeliveryAt)}</strong>
          <small className={socketConnected ? "live-indicator" : "live-indicator offline"}>
            <span />
            {socketConnected ? "Live updates on" : "Auto-refreshing status"}
          </small>
        </div>
      </div>

      <div className="tracking-layout">
        <section className="panel timeline-panel">
          <h2>Order progress</h2>
          <ol className="status-timeline">
            {ORDER_STATUSES.map((status, index) => {
              const stageClass =
                index < currentIndex
                  ? "timeline-stage is-complete"
                  : index === currentIndex
                    ? "timeline-stage is-current"
                    : "timeline-stage";
              return (
                <li className={stageClass} key={status}>
                  <span className="timeline-marker" aria-hidden="true">
                    <span
                      className={
                        index < currentIndex
                          ? "timeline-dot is-complete"
                          : index === currentIndex
                            ? "timeline-dot is-current"
                            : "timeline-dot"
                      }
                    />
                  </span>
                  <div>
                    <strong>{ORDER_STATUS_LABELS[status]}</strong>
                    {index === currentIndex && <span className="stage-current-label">Current status</span>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="panel tracking-summary">
          <h2>Order summary</h2>
          <ul className="tracking-items">
            {order.items.map((item) => (
              <li key={item.id}>
                <span>{item.quantity} x {item.productName}</span>
                <strong>{formatMoney(item.lineTotal)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary-total">
            <span>Total</span>
            <strong>{formatMoney(order.total)}</strong>
          </div>
          <p className="form-note">
            Payment: {order.paymentMode === "COD" ? "Cash on delivery" : "Online demo"}
          </p>
        </aside>
      </div>
    </section>
  );
}
