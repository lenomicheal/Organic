import { apiRequest } from "./client";
import type { Product, ProductInput } from "../types/product";

export function getProducts() {
  return apiRequest<Product[]>("/api/products");
}

export function getProduct(id: number) {
  return apiRequest<Product>(`/api/products/${id}`);
}

export function createProduct(product: ProductInput, authorization: string) {
  return apiRequest<Product>(
    "/api/products",
    { method: "POST", body: JSON.stringify(product) },
    authorization
  );
}

export function updateProduct(
  id: number,
  product: Partial<ProductInput>,
  authorization: string
) {
  return apiRequest<Product>(
    `/api/products/${id}`,
    { method: "PATCH", body: JSON.stringify(product) },
    authorization
  );
}

export function deleteProduct(id: number, authorization: string) {
  return apiRequest<void>(
    `/api/products/${id}`,
    { method: "DELETE" },
    authorization
  );
}
