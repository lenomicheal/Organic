import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { createOrder } from "../api/orders";
import { CartItem } from "../components/cart/CartItem";
import { CartSummary } from "../components/cart/CartSummary";
import { useCart } from "../context/cart";
import { useToast } from "../context/toast";
import type { PaymentMode } from "../types/order";
import { saveCustomerOrder } from "../utils/orderHistory";
import { formatMoney } from "../utils/format";

export function CheckoutPage() {
  const { items, clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("COD");
  const [customerNameInput, setCustomerNameInput] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const customerName = String(formData.get("customerName") ?? "").trim();
    const customerPhone = String(formData.get("customerPhone") ?? "").trim();
    const confirmed = window.confirm(
      `Place this order for ${customerName} (${customerPhone})?\n\n` +
        `${items.map(({ product, quantity }) => `${quantity} x ${product.name}`).join("\n")}\n\n` +
        `Total: ${formatMoney(items.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0))}`
    );
    if (!confirmed) return;

    setError("");
    setLoading(true);

    try {
      const result = await createOrder(
        {
          customerName,
          customerPhone,
          customerAddress: String(formData.get("customerAddress") ?? "").trim(),
          paymentMode,
          items: items.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
          })),
        },
        idempotencyKey
      );
      clearCart();
      const saved = saveCustomerOrder({
        orderNumber: result.orderNumber,
        customerName,
        customerPhone,
        customerAddress: String(formData.get("customerAddress") ?? "").trim(),
      });
      notify(
        saved
          ? "Order placed and saved to My orders."
          : "Order placed, but could not save it to My orders.",
        saved ? "success" : "error"
      );
      navigate(`/order-confirmation/${encodeURIComponent(result.orderNumber)}`, {
        state: { order: result.fullOrder },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not place order");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-container page-section">
      <Link className="text-link" to="/cart">Back to cart</Link>
      <div className="section-heading checkout-heading">
        <div>
          <span className="eyebrow">Almost there</span>
          <h1>Checkout</h1>
        </div>
      </div>
      <div className="checkout-layout">
        <form className="checkout-form panel" onSubmit={submitOrder}>
          <h2>Delivery details</h2>
          <label className="field">
            <span>Full name</span>
            <input
              name="customerName"
              autoComplete="name"
              required
              maxLength={120}
              value={customerNameInput}
              onChange={(event) =>
                setCustomerNameInput(event.target.value.replace(/[<>]/g, ""))
              }
            />
          </label>
          <label className="field">
            <span>Phone number</span>
            <input
              name="customerPhone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              pattern="[0-9]{10}"
              value={customerPhone}
              onChange={(event) =>
                setCustomerPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
            />
          </label>
          <label className="field">
            <span>Delivery address</span>
            <textarea
              name="customerAddress"
              autoComplete="street-address"
              required
              rows={3}
              maxLength={500}
              value={customerAddress}
              onChange={(event) =>
                setCustomerAddress(event.target.value.replace(/[<>]/g, ""))
              }
            />
          </label>
          <fieldset className="payment-options">
            <legend>Payment method</legend>
            <label>
              <input
                type="radio"
                name="paymentMode"
                value="COD"
                checked={paymentMode === "COD"}
                onChange={() => setPaymentMode("COD")}
              />
              <span>Cash on delivery</span>
            </label>
            <label>
              <input
                type="radio"
                name="paymentMode"
                value="ONLINE_DUMMY"
                checked={paymentMode === "ONLINE_DUMMY"}
                onChange={() => setPaymentMode("ONLINE_DUMMY")}
              />
              <span>Online payment (demo)</span>
            </label>
          </fieldset>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <button className="button button-wide" type="submit" disabled={loading}>
            {loading ? "Placing order..." : "Place order"}
          </button>
          <p className="form-note">Your order is protected from duplicate submission.</p>
        </form>

        <div className="checkout-side">
          <div className="panel checkout-items">
            <h2>Review your cart</h2>
            {items.map((line) => (
              <CartItem key={line.product.id} line={line} />
            ))}
          </div>
          <CartSummary checkout />
        </div>
      </div>
    </section>
  );
}
