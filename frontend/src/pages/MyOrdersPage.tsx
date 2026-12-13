import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTrackedOrder } from "../api/orders";
import { ORDER_STATUS_LABELS, type TrackedOrder } from "../types/order";
import {
  forgetCustomerOrderNumber,
  getCustomerOrderNumbers,
} from "../utils/orderHistory";
import { formatDate, formatMoney } from "../utils/format";

interface CustomerOrderEntry {
  orderNumber: string;
  order: TrackedOrder | null;
  error?: string;
}

export function MyOrdersPage() {
  const [entries, setEntries] = useState<CustomerOrderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const orderNumbers = getCustomerOrderNumbers();
        const results = await Promise.all(
          orderNumbers.map(async (orderNumber): Promise<CustomerOrderEntry> => {
            try {
              const order = await getTrackedOrder(orderNumber);
              return { orderNumber, order };
            } catch (cause) {
              return {
                orderNumber,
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
          {entries.map((entry) => (
            <article className="customer-order-card" key={entry.orderNumber}>
              <div className="customer-order-main">
                <div>
                  <span className="order-number-label">Order number</span>
                  <strong className="customer-order-number">{entry.orderNumber}</strong>
                </div>
                {entry.order ? (
                  <>
                    <span className={`status-badge status-${entry.order.status}`}>
                      {ORDER_STATUS_LABELS[entry.order.status]}
                    </span>
                    <span className="customer-order-date">
                      Placed {formatDate(entry.order.createdAt)}
                    </span>
                    <strong className="customer-order-total">
                      {formatMoney(entry.order.total)}
                    </strong>
                  </>
                ) : (
                  <span className="order-fetch-error">
                    {entry.error || "Order details unavailable"}
                  </span>
                )}
              </div>
              <div className="customer-order-actions">
                <Link
                  className="button button-small"
                  to={`/orders/${encodeURIComponent(entry.orderNumber)}`}
                >
                  View order details
                </Link>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => removeOrder(entry.orderNumber)}
                >
                  Remove from list
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
