import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCart } from "../../context/cart";
import { formatMoney } from "../../utils/format";
import { CartItem } from "./CartItem";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, itemCount, total } = useCart();
  const closeButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;

      const focusable = drawer.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  return createPortal(
    <div className="cart-drawer-layer">
      <button
        className="cart-drawer-backdrop"
        type="button"
        aria-label="Close cart"
        onClick={onClose}
      />
      <aside
        id="cart-drawer"
        ref={drawer}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <header className="cart-drawer-header">
          <div>
            <span className="eyebrow">Your selection</span>
            <h2 id="cart-drawer-title">Cart ({itemCount})</h2>
          </div>
          <button
            ref={closeButton}
            className="cart-drawer-close"
            type="button"
            aria-label="Close cart"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        {items.length > 0 ? (
          <div className="cart-drawer-items">
            {items.map((item) => (
              <CartItem key={item.product.id} line={item} />
            ))}
          </div>
        ) : (
          <div className="cart-drawer-empty">
            <p>Your cart is empty.</p>
            <Link className="text-link" to="/products" onClick={onClose}>
              Browse products
            </Link>
          </div>
        )}

        {items.length > 0 && (
          <footer className="cart-drawer-footer">
            <div className="summary-row">
              <span>Subtotal ({itemCount} items)</span>
              <strong>{formatMoney(total)}</strong>
            </div>
            <Link className="button button-wide" to="/checkout" onClick={onClose}>
              Continue to checkout
            </Link>
            <Link className="cart-drawer-full-cart" to="/cart" onClick={onClose}>
              View full cart
            </Link>
          </footer>
        )}
      </aside>
    </div>,
    document.body
  );
}
