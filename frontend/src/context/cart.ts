import { createContext, useContext } from "react";
import type { Product } from "../types/product";

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface CartContextValue {
  items: CartLine[];
  itemCount: number;
  total: number;
  addItem: (product: Product) => void;
  setQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error("useCart must be used within CartProvider");
  }
  return value;
}
