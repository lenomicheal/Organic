import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { createOrder } from "../api/orders";
import { CartItem } from "../components/cart/CartItem";
import { CartSummary } from "../components/cart/CartSummary";
import { useCart } from "../context/cart";
import { useToast } from "../context/toast";
import type { PaymentMode } from "../types/order";
import { saveCustomerOrderNumber } from "../utils/orderHistory";

export function CheckoutPage() {
  const { items, clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("COD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    try {
      const result = await createOrder(
        {
          customerName: String(formData.get("customerName") ?? "").trim(),
          customerPhone: String(formData.get("customerPhone") ?? "").trim(),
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
      const saved = saveCustomerOrderNumber(result.orderNumber);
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
            <input name="customerName" autoComplete="name" required maxLength={120} />
          </label>
          <label className="field">
            <span>Phone number</span>
            <input
              name="customerPhone"
              type="tel"
              autoComplete="tel"
              required
              maxLength={30}
            />
          </label>
          <label className="field">
            <span>Delivery address</span>
            <textarea
              name="customerAddress"
              autoComplete="street-address"
              required
              rows={3}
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
