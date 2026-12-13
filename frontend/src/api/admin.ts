import { apiRequest, basicAuthHeader } from "./client";

export interface AdminUser {
  id: number;
  username: string;
  role: "admin" | "staff";
}

export async function loginAdmin(username: string, password: string) {
  const authorization = basicAuthHeader(username, password);
  const result = await apiRequest<{ message: string; user: AdminUser }>(
    "/api/admin/auth/login",
    { method: "POST" },
    authorization
  );

  return { user: result.user, authorization };
}
