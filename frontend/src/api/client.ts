export const VITE_API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL 
).replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function basicAuthHeader(username: string, password: string) {
  const credentials = new TextEncoder().encode(`${username}:${password}`);
  const binary = Array.from(credentials, (value) =>
    String.fromCharCode(value)
  ).join("");
  return `Basic ${btoa(binary)}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authorization?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (authorization) {
    headers.set("Authorization", authorization);
  }

  const response = await fetch(`${VITE_API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof responseBody === "object" &&
      responseBody !== null &&
      "message" in responseBody &&
      typeof responseBody.message === "string"
        ? responseBody.message
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return responseBody as T;
}
