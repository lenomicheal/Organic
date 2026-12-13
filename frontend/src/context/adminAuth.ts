import { createContext, useContext } from "react";
import type { AdminUser } from "../api/admin";

export interface AdminAuthContextValue {
  user: AdminUser | null;
  authorization: string | null;
  socketCredentials: { token: string } | null;
  isCheckingSession: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AdminAuthContext =
  createContext<AdminAuthContextValue | null>(null);

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return value;
}
