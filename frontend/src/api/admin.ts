import { apiRequest, basicAuthHeader } from "./client";

export interface AdminUser {
  id: number;
  username: string;
  role: "admin" | "staff";
}

interface AdminSessionResponse {
  user: AdminUser;
}

export async function loginAdmin(username: string, password: string) {
  const result = await apiRequest<{
    message: string;
    user: AdminUser;
    token: string;
  }>(
    "/api/admin/auth/login",
    { method: "POST" },
    basicAuthHeader(username, password)
  );

  return {
    user: result.user,
    token: result.token,
    authorization: `Bearer ${result.token}`,
  };
}

export function getAdminSession(authorization: string) {
  return apiRequest<AdminSessionResponse>(
    "/api/admin/auth/session",
    {},
    authorization
  );
}
