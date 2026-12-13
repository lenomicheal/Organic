import { Link } from "react-router-dom";
import { useCart } from "../../context/cart";
import { formatMoney } from "../../utils/format";

export function CartSummary({ checkout = false }: { checkout?: boolean }) {
  const { itemCount, total } = useCart();

  return (
    <aside className="cart-summary">
      <h2>Order summary</h2>
      <div className="summary-row">
        <span>Items ({itemCount})</span>
        <span>{formatMoney(total)}</span>
      </div>
      <div className="summary-row">
        <span>Delivery</span>
        <span className="free-delivery">Free</span>
      </div>
      <div className="summary-total">
        <span>Total</span>
        <strong>{formatMoney(total)}</strong>
      </div>
      {!checkout && (
        <Link
          className={`button button-wide${itemCount === 0 ? " is-disabled" : ""}`}
          to={itemCount > 0 ? "/checkout" : "/products"}
        >
          {itemCount > 0 ? "Continue to checkout" : "Browse products"}
        </Link>
      )}
    </aside>
  );
}
