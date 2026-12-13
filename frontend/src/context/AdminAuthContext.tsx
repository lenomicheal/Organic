import {
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loginAdmin, type AdminUser } from "../api/admin";
import {
  AdminAuthContext,
  type AdminAuthContextValue,
} from "./adminAuth";

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{
    user: AdminUser;
    authorization: string;
    socketCredentials: { username: string; password: string };
  } | null>(null);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      user: session?.user ?? null,
      authorization: session?.authorization ?? null,
      socketCredentials: session?.socketCredentials ?? null,
      login: async (username: string, password: string) => {
        const result = await loginAdmin(username, password);
        setSession({
          ...result,
          socketCredentials: { username, password },
        });
      },
      logout: () => setSession(null),
    }),
    [session]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
