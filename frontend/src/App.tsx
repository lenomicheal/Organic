import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AdminRoute } from "./components/admin/AdminRoute";
import { Layout } from "./components/layout/Layout";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastProvider";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminOrderDetailPage } from "./pages/AdminOrderDetailPage";
import { AdminOrdersPage } from "./pages/AdminOrdersPage";
import { AdminProductsPage } from "./pages/AdminProductsPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { HomePage } from "./pages/HomePage";
import { MyOrdersPage } from "./pages/MyOrdersPage";
import { OrderConfirmationPage } from "./pages/OrderConfirmationPage";
import { ProductDetailsPage } from "./pages/ProductDetailsPage";
import { ProductsPage } from "./pages/ProductsPage";
import { TrackOrderPage } from "./pages/TrackOrderPage";
import "./App.css";

function NotFoundPage() {
  return (
    <section className="page-container page-section empty-panel">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link className="button" to="/">
        Return home
      </Link>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <ToastProvider>
          <AdminAuthProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="products/:id" element={<ProductDetailsPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="my-orders" element={<MyOrdersPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route
                  path="order-confirmation/:orderNumber"
                  element={<OrderConfirmationPage />}
                />
                <Route path="orders/:orderNumber" element={<TrackOrderPage />} />
                <Route path="admin/login" element={<AdminLoginPage />} />
                <Route element={<AdminRoute />}>
                  <Route path="admin/orders" element={<AdminOrdersPage />} />
                  <Route
                    path="admin/orders/:id"
                    element={<AdminOrderDetailPage />}
                  />
                </Route>
                <Route element={<AdminRoute adminOnly />}>
                  <Route path="admin/products" element={<AdminProductsPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </AdminAuthProvider>
        </ToastProvider>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
