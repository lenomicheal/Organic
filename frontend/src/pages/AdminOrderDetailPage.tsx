import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminOrder, updateOrderStatus } from "../api/orders";
import { OrderStatusSelect } from "../components/admin/OrderStatusSelect";
import { useAdminAuth } from "../context/adminAuth";
import { useToast } from "../context/toast";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "../types/order";
import { formatDate, formatMoney } from "../utils/format";

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const validOrderId = Number.isInteger(orderId) && orderId > 0;
  const { authorization } = useAdminAuth();
  const { notify } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!authorization || !validOrderId) return;

    let active = true;
    getAdminOrder(orderId, authorization)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load order");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authorization, orderId, validOrderId]);

  async function changeStatus(status: OrderStatus) {
    if (!authorization || !order || status === order.status) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateOrderStatus(order.id, status, authorization);
      setOrder(updated);
      setNotice(`Status updated to ${ORDER_STATUS_LABELS[status]}.`);
      notify(`Order status updated to ${ORDER_STATUS_LABELS[status]}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update status");
    } finally {
      setSaving(false);
    }
  }

  if (!validOrderId) {
    return (
      <section className="page-container page-section">
        <div className="alert alert-error">Invalid order</div>
        <Link className="text-link" to="/admin/orders">Back to orders</Link>
      </section>
    );
  }
  if (loading) {
    return <div className="page-container loading-state">Loading order...</div>;
  }
  if (!order) {
    return (
      <section className="page-container page-section">
        <div className="alert alert-error">{error || "Order not found"}</div>
        <Link className="text-link" to="/admin/orders">Back to orders</Link>
      </section>
    );
  }

  return (
    <section className="page-container page-section">
      <Link className="text-link" to="/admin/orders">All orders</Link>
      <div className="section-heading admin-heading">
        <div>
          <span className="eyebrow">Order details</span>
          <h1>{order.orderNumber}</h1>
        </div>
        <div className="status-edit">
          <label htmlFor="order-status">Update status</label>
          <OrderStatusSelect
            id="order-status"
            value={order.status}
            disabled={saving}
            onChange={changeStatus}
          />
        </div>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <div className="order-detail-grid">
        <section className="panel detail-panel">
          <h2>Customer</h2>
          <dl className="info-list">
            <div><dt>Name</dt><dd>{order.customerName}</dd></div>
            <div><dt>Phone</dt><dd>{order.customerPhone}</dd></div>
            <div><dt>Address</dt><dd>{order.customerAddress}</dd></div>
            <div><dt>Payment</dt><dd>{order.paymentMode}</dd></div>
            <div><dt>Placed</dt><dd>{formatDate(order.createdAt)}</dd></div>
          </dl>
        </section>

        <section className="panel detail-panel">
          <h2>Items</h2>
          <ul className="admin-order-items">
            {order.items.map((item) => (
              <li key={item.id}>
                <span>{item.quantity} x {item.productName}</span>
                <span>{formatMoney(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="summary-total">
            <span>Total</span>
            <strong>{formatMoney(order.total)}</strong>
          </div>
        </section>
      </div>
    </section>
  );
}
