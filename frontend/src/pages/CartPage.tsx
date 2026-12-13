import { Link } from "react-router-dom";
import { CartItem } from "../components/cart/CartItem";
import { CartSummary } from "../components/cart/CartSummary";
import { useCart } from "../context/cart";

export function CartPage() {
  const { items } = useCart();

  return (
    <section className="page-container page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Your selection</span>
          <h1>Your cart</h1>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="empty-panel">
          <h2>Your cart is empty,waiting for something fresh.</h2>
          <p>Browse the collection and add your favourites.</p>
          <Link className="button" to="/products">Browse products</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {items.map((line) => (
              <CartItem key={line.product.id} line={line} />
            ))}
          </div>
          <CartSummary />
        </div>
      )}
    </section>
  );
}
