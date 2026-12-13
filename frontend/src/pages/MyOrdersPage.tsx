import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTrackedOrder } from "../api/orders";
import { ORDER_STATUS_LABELS, type TrackedOrder } from "../types/order";
import {
  forgetCustomerOrderNumber,
  getCustomerOrderRecords,
} from "../utils/orderHistory";
import { formatDate, formatMoney } from "../utils/format";

interface CustomerOrderEntry {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  order: TrackedOrder | null;
  error?: string;
}

const STATUS_MESSAGES: Record<TrackedOrder["status"], string> = {
  placed: "Your order has been received.",
  accepted: "Your order has been accepted and is being prepared.",
  packed: "Your order is packed and ready to go.",
  out_for_delivery: "Your order is out for delivery.",
  delivered: "Your order has been delivered.",
};

export function MyOrdersPage() {
  const [entries, setEntries] = useState<CustomerOrderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const savedOrders = getCustomerOrderRecords();
        const results = await Promise.all(
          savedOrders.map(async (savedOrder): Promise<CustomerOrderEntry> => {
            try {
              const order = await getTrackedOrder(savedOrder.orderNumber);
              return { ...savedOrder, order };
            } catch (cause) {
              return {
                ...savedOrder,
                order: null,
                error:
                  cause instanceof Error
                    ? cause.message
                    : "Could not fetch this order",
              };
            }
          })
        );
        if (active) setEntries(results);
      } catch (cause) {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Could not read saved orders"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, []);

  function removeOrder(orderNumber: string) {
    try {
      forgetCustomerOrderNumber(orderNumber);
      setEntries((current) =>
        current.filter((entry) => entry.orderNumber !== orderNumber)
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not remove saved order"
      );
    }
  }

  return (
    <section className="page-container page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Saved on this device</span>
          <h1>My orders</h1>
        </div>
        <Link className="button button-outline" to="/products">
          Continue shopping
        </Link>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading ? (
        <div className="loading-state" role="status">Loading your orders...</div>
      ) : entries.length === 0 ? (
        <div className="empty-panel">
          <h2>No saved orders yet</h2>
          <p>Orders you place from this browser will appear here.</p>
          <Link className="button" to="/products">Browse products</Link>
        </div>
      ) : (
        <div className="customer-orders-list">
          {entries.map((entry) => {
            const order = entry.order;
            return (
              <article className="customer-order-card" key={entry.orderNumber}>
                <header className="customer-order-header">
                  <div>
                    <span className="order-number-label">Order number</span>
                    <strong className="customer-order-number">{entry.orderNumber}</strong>
                  </div>
                  <div className="customer-order-header-right">
                    {order ? (
                      <div className="customer-order-meta">
                        <span className={`status-badge status-${order.status}`}>
                          <span className="order-status-dot" aria-hidden="true" />
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                        <span className="customer-order-date">
                          Placed {formatDate(order.createdAt)}
                        </span>
                        <strong className="customer-order-total">
                          {formatMoney(order.total)}
                        </strong>
                      </div>
                    ) : (
                      <span className="order-fetch-error">
                        {entry.error || "Order details unavailable"}
                      </span>
                    )}
                    <div className="customer-order-header-actions">
                      <Link
                        className="button button-small"
                        to={`/orders/${encodeURIComponent(entry.orderNumber)}`}
                      >
                        View live tracking
                      </Link>
                      <button
                        className="icon-action delete-action"
                        type="button"
                        aria-label={`Remove order ${entry.orderNumber} from list`}
                        title="Remove from list"
                        onClick={() => removeOrder(entry.orderNumber)}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="m19 6-1 14H6L5 6" />
                          <path d="M10 11v5M14 11v5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </header>

                {(entry.customerName || entry.customerPhone || entry.customerAddress) && (
                  <div className="customer-order-contact">
                    <strong>Delivery details</strong>
                    {entry.customerName && <span>{entry.customerName}</span>}
                    {entry.customerPhone && <span>{entry.customerPhone}</span>}
                    {entry.customerAddress && <span>{entry.customerAddress}</span>}
                  </div>
                )}

                {order && (
                  <>
                    <div className="customer-order-items">
                      {order.items.map((item) => (
                        <div className="customer-order-item" key={item.id}>
                          <div className="customer-order-product-image">
                            {item.productImageUrl ? (
                              <img src={item.productImageUrl} alt="" />
                            ) : (
                              <span>Product</span>
                            )}
                          </div>
                          <div className="customer-order-product-copy">
                            <strong>{item.productName}</strong>
                            <span>Quantity: {item.quantity}</span>
                          </div>
                          <strong className="customer-order-item-price">
                            {formatMoney(item.lineTotal)}
                          </strong>
                          <div className="customer-order-delivery">
                            <span className="delivery-status-dot" aria-hidden="true" />
                            <strong>
                              Delivery expected by {formatDate(order.estimatedDeliveryAt)}
                            </strong>
                            <span>{STATUS_MESSAGES[order.status]}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <footer className="customer-order-footer">
                      <span>
                        {order.paymentMode === "COD" ? "Cash on delivery" : "Online demo"}
                      </span>
                    </footer>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
