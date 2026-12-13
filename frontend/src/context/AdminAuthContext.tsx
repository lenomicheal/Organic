import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getAdminSession,
  loginAdmin,
  type AdminUser,
} from "../api/admin";
import {
  AdminAuthContext,
  type AdminAuthContextValue,
} from "./adminAuth";

const SESSION_KEY = "organic-admin-session";

interface StoredAdminSession {
  user: AdminUser;
  token: string;
}

function readStoredSession(): StoredAdminSession | null {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    if (
      typeof value !== "object" ||
      value === null ||
      !("user" in value) ||
      !("token" in value) ||
      typeof value.token !== "string" ||
      typeof value.user !== "object" ||
      value.user === null ||
      !("id" in value.user) ||
      !("username" in value.user) ||
      !("role" in value.user) ||
      typeof value.user.id !== "number" ||
      typeof value.user.username !== "string" ||
      (value.user.role !== "admin" && value.user.role !== "staff")
    ) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }

    return { user: value.user as AdminUser, token: value.token };
  } catch (error) {
    console.warn("Could not restore the admin session:", error);
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredAdminSession | null>(
    readStoredSession
  );
  const [isCheckingSession, setIsCheckingSession] = useState(
    () => sessionStorage.getItem(SESSION_KEY) !== null
  );

  useEffect(() => {
    const storedSession = readStoredSession();
    if (!storedSession) return;

    let active = true;
    const authorization = `Bearer ${storedSession.token}`;
    getAdminSession(authorization)
      .then(({ user }) => {
        if (!active) return;
        const refreshed = { ...storedSession, user };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(refreshed));
        setSession(refreshed);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.warn("Saved admin session is no longer valid:", error);
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      })
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      user: session?.user ?? null,
      authorization: session ? `Bearer ${session.token}` : null,
      socketCredentials: session ? { token: session.token } : null,
      isCheckingSession,
      login: async (username: string, password: string) => {
        const result = await loginAdmin(username, password);
        const stored = { user: result.user, token: result.token };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(stored));
        setSession(stored);
      },
      logout: () => {
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      },
    }),
    [isCheckingSession, session]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
