import { Link, NavLink } from "react-router-dom";
import { useCart } from "../../context/cart";

export function Navbar() {
  const { itemCount } = useCart();

  return (
    <header className="site-header">
      <nav className="navbar page-container" aria-label="Main navigation">
        <Link className="brand" to="/">
          <span>Organic</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/products">Shop</NavLink>
          <NavLink to="/my-orders">My orders</NavLink>
          <NavLink to="/cart" className="cart-link">
            Cart <span className="cart-count">{itemCount}</span>
          </NavLink>
          <NavLink to="/admin/orders">Admin</NavLink>
        </div>
      </nav>
    </header>
  );
}
