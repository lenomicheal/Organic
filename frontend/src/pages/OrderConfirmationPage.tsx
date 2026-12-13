import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getTrackedOrder } from "../api/orders";
import type { Order, TrackedOrder } from "../types/order";
import { formatDate, formatMoney } from "../utils/format";

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const submittedOrder = (
    location.state as { order?: Order } | null
  )?.order;
  const [order, setOrder] = useState<
    (TrackedOrder & Partial<Pick<Order, "customerName" | "customerPhone" | "customerAddress">>) | null
  >(submittedOrder ?? null);
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    if (submittedOrder || !orderNumber) return;

    let active = true;
    getTrackedOrder(orderNumber)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setDetailsError(
            cause instanceof Error ? cause.message : "Could not load order details"
          );
        }
      });

    return () => {
      active = false;
    };
  }, [orderNumber, submittedOrder]);

  return (
    <section className="page-container page-section">
      <div className="confirmation-card">
        <span className="confirmation-check" aria-hidden="true">OK</span>
        <span className="eyebrow">Order received</span>
        <h1>Thank you for your order.</h1>
        <p>Your order has been placed. Follow its status as it updates.</p>
        <div className="order-number-box">
          <span>Order number</span>
          <strong>{orderNumber}</strong>
        </div>
        {detailsError && (
          <div className="alert alert-error" role="alert">{detailsError}</div>
        )}
        {order && (
          <section className="confirmation-order-details">
            <h2>Order details</h2>
            {(order.customerName || order.customerPhone || order.customerAddress) && (
              <dl className="info-list confirmation-customer">
                {order.customerName && (
                  <div><dt>Name</dt><dd>{order.customerName}</dd></div>
                )}
                {order.customerPhone && (
                  <div><dt>Phone</dt><dd>{order.customerPhone}</dd></div>
                )}
                {order.customerAddress && (
                  <div><dt>Delivery address</dt><dd>{order.customerAddress}</dd></div>
                )}
              </dl>
            )}
            <ul className="tracking-items">
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>{item.quantity} x {item.productName}</span>
                  <strong>{formatMoney(item.lineTotal)}</strong>
                </li>
              ))}
            </ul>
            <div className="confirmation-meta">
              <span>
                {order.paymentMode === "COD" ? "Cash on delivery" : "Online demo"}
              </span>
              <span>Estimated delivery: {formatDate(order.estimatedDeliveryAt)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatMoney(order.total)}</strong>
            </div>
          </section>
        )}
        <Link
          className="button"
          to={`/orders/${encodeURIComponent(orderNumber ?? "")}`}
        >
          View order details and live status
        </Link>
        <Link className="text-link" to="/my-orders">Go to My orders</Link>
      </div>
    </section>
  );
}
