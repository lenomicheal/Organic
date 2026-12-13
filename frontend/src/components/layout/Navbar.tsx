import { useCallback, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CartDrawer } from "../cart/CartDrawer";
import { useCart } from "../../context/cart";

export function Navbar() {
  const { itemCount } = useCart();
  const location = useLocation();
  const [cartOpenForPath, setCartOpenForPath] = useState<string | null>(null);
  const cartButton = useRef<HTMLButtonElement>(null);
  const cartOpen = cartOpenForPath === location.pathname;

  const closeCart = useCallback(() => {
    setCartOpenForPath(null);
    cartButton.current?.focus();
  }, []);

  return (
    <header className="site-header">
      <nav className="navbar page-container" aria-label="Main navigation">
        <Link className="brand" to="/">
          <span>Organic</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/products">Shop</NavLink>
          <NavLink to="/my-orders">My orders</NavLink>
          <button
            ref={cartButton}
            type="button"
            className="cart-link cart-trigger"
            aria-expanded={cartOpen}
            aria-controls="cart-drawer"
            onClick={() =>
              setCartOpenForPath(cartOpen ? null : location.pathname)
            }
          >
            Cart <span className="cart-count">{itemCount}</span>
          </button>
          <NavLink to="/admin/orders">Admin</NavLink>
        </div>
      </nav>
      <CartDrawer open={cartOpen} onClose={closeCart} />
    </header>
  );
}
