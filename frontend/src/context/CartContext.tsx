import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "../types/product";
import { CartContext, type CartContextValue, type CartLine } from "./cart";

const STORAGE_KEY = "organic-store-cart";

function readStoredCart(): CartLine[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line): line is CartLine =>
        typeof line === "object" &&
        line !== null &&
        "product" in line &&
        "quantity" in line &&
        typeof line.quantity === "number"
    );
  } catch (error) {
    console.warn("Could not read the saved cart:", error);
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>(readStoredCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(() => {
    const addItem = (product: Product) => {
      if (product.stockQuantity <= 0) return;
      setItems((current) => {
        const found = current.find((line) => line.product.id === product.id);
        if (!found) return [...current, { product, quantity: 1 }];
        return current.map((line) =>
          line.product.id === product.id
            ? {
                product,
                quantity: Math.min(line.quantity + 1, product.stockQuantity),
              }
            : line
        );
      });
    };

    return {
      items,
      itemCount: items.reduce((count, line) => count + line.quantity, 0),
      total: items.reduce(
        (sum, line) => sum + Number(line.product.price) * line.quantity,
        0
      ),
      addItem,
      setQuantity: (productId, quantity) => {
        setItems((current) =>
          current
            .map((line) =>
              line.product.id === productId
                ? {
                    ...line,
                    quantity: Math.min(
                      Math.max(1, Math.floor(quantity)),
                      line.product.stockQuantity
                    ),
                  }
                : line
            )
            .filter((line) => line.quantity > 0)
        );
      },
      removeItem: (productId) =>
        setItems((current) =>
          current.filter((line) => line.product.id !== productId)
        ),
      clearCart: () => setItems([]),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
