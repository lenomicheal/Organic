import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAdminAuth } from "../../context/adminAuth";

export function AdminRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, authorization, isCheckingSession } = useAdminAuth();
  const location = useLocation();

  if (isCheckingSession) {
    return <div className="page-container loading-state">Restoring session...</div>;
  }

  if (!user || !authorization) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/admin/orders" replace />;
  }

  return <Outlet />;
}
