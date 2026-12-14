import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { VITE_API_BASE_URL } from "../api/client";
import { getAdminOrders } from "../api/orders";
import { useAdminAuth } from "../context/adminAuth";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatusUpdate,
} from "../types/order";
import { formatDate, formatMoney } from "../utils/format";

type OrderFilter = "all" | "today" | "recent" | "delivered" | "pending";

const FILTERS: Array<{ value: OrderFilter; label: string }> = [
  { value: "all", label: "All orders" },
  { value: "today", label: "Today" },
  { value: "delivered", label: "Delivered" },
  { value: "pending", label: "Pending" },
  { value: "recent", label: "Last 5 min" },
];

export function AdminOrdersPage() {
  const { user, authorization, socketCredentials, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | Order["status"]>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [highlighted, setHighlighted] = useState<Set<number>>(new Set());
  const [todayRange, setTodayRange] = useState<{ start: number; end: number } | null>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const timers = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!authorization || !socketCredentials) return;
    let active = true;
    const activeTimers = timers.current;

    getAdminOrders(authorization)
      .then((result) => {
        if (active) {
          setCurrentTime(Date.now());
          setOrders((current) => {
            const merged = new Map(result.map((order) => [order.id, order]));
            for (const order of current) {
              merged.set(order.id, order);
            }
            return Array.from(merged.values()).sort(
              (left, right) =>
                Date.parse(right.createdAt) - Date.parse(left.createdAt)
            );
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load orders");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const socket = io(VITE_API_BASE_URL, {
      auth: socketCredentials,
      transports: ["websocket", "polling"],
    });
    const highlightOrder = (order: Order) => {
      setOrders((current) => [
        order,
        ...current.filter((item) => item.id !== order.id),
      ]);
      setHighlighted((current) => new Set(current).add(order.id));

      const previousTimer = activeTimers.get(order.id);
      if (previousTimer) window.clearTimeout(previousTimer);
      const timer = window.setTimeout(() => {
        setHighlighted((current) => {
          const next = new Set(current);
          next.delete(order.id);
          return next;
        });
        activeTimers.delete(order.id);
      }, 5000);
      activeTimers.set(order.id, timer);
    };

    const updateOrder = (updated: Order | OrderStatusUpdate) => {
      setOrders((current) =>
        current.map((order) =>
          order.orderNumber === updated.orderNumber
            ? { ...order, ...updated }
            : order
        )
      );
    };

    socket.on("newOrderPlaced", highlightOrder);
    socket.on("orderStatusUpdated", updateOrder);

    return () => {
      active = false;
      socket.disconnect();
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, [authorization, socketCredentials]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (
        filter === "today" &&
        (!todayRange ||
          Date.parse(order.createdAt) < todayRange.start ||
          Date.parse(order.createdAt) >= todayRange.end)
      ) {
        return false;
      }
      if (
        filter === "recent" &&
        (currentTime === null ||
          Date.parse(order.createdAt) < currentTime - 5 * 60 * 1000 ||
          Date.parse(order.createdAt) > currentTime)
      ) {
        return false;
      }
      if (filter === "delivered" && order.status !== "delivered") return false;
      if (filter === "pending" && order.status === "delivered") return false;
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      return (
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.customerPhone.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query)
      );
    });
  }, [currentTime, filter, orders, search, statusFilter, todayRange]);

  function chooseFilter(value: OrderFilter) {
    setFilter(value);
    if (value === "recent") {
      setCurrentTime(Date.now());
    }
    if (value === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      setTodayRange({ start: start.getTime(), end: end.getTime() });
    }
  }

  function signOut() {
    if (!window.confirm("Are you sure you want to sign out?")) return;

    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <section className="page-container page-section admin-page">
      <div className="section-heading admin-heading">
        <div>
          <span className="eyebrow">Store operations - {user?.role}</span>
          <h1>Orders</h1>
        </div>
        <div className="admin-actions">
          {user?.role === "admin" && (
            <Link className="button button-outline" to="/admin/products">
              Manage products
            </Link>
          )}
          <button className="button button-danger" type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="filter-pills" role="group" aria-label="Filter orders">
          {FILTERS.map((item) => (
            <button
              className={filter === item.value ? "filter-pill active" : "filter-pill"}
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => chooseFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="search-field admin-search">
          <span className="sr-only">Search orders by order number, customer name, or phone</span>
          <input
            type="search"
            placeholder="Order number, customer name, or phone"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span aria-hidden="true" className="search-icon" />
        </label>
        <label className="status-filter">
          <span className="sr-only">Filter by order status</span>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | Order["status"])
            }
          >
            <option value="all">All statuses</option>
            <option value="placed">Placed</option>
            <option value="accepted">Accepted</option>
            <option value="packed">Packed</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
          </select>
        </label>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading ? (
        <div className="loading-state">Loading orders...</div>
      ) : visibleOrders.length === 0 ? (
        <div className="empty-state">No orders match this view.</div>
      ) : (
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Placed</th>
                <th>Status</th>
                <th>Total</th>
                <th><span className="sr-only">View</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((order) => (
                <tr
                  className={highlighted.has(order.id) ? "new-order-row" : ""}
                  key={order.id}
                >
                  <td>
                    <strong>{order.orderNumber}</strong>
                    <small>{order.items.length} item(s)</small>
                  </td>
                  <td>
                    <strong>{order.customerName}</strong>
                    <small>{order.customerPhone}</small>
                  </td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>
                    <span className={`status-badge status-${order.status}`}>
                      {currentTime !== null &&
                        Date.parse(order.createdAt) <= currentTime &&
                        Date.parse(order.createdAt) >= currentTime - 5 * 60 * 1000 && (
                          <span
                            className="order-status-dot is-active"
                            aria-hidden="true"
                          />
                        )}
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td>{formatMoney(order.total)}</td>
                  <td>
                    <Link
                      className="table-link"
                      to={`/admin/orders/${order.id}`}
                      aria-label={`View ${order.orderNumber}`}
                    >
                      View -&gt;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
