import { useEffect } from "react";
import { io } from "socket.io-client";
import { VITE_API_BASE_URL } from "../api/client";
import type { Product } from "../types/product";

interface ProductDeletedEvent {
  id: number;
}

interface ProductEventHandlers {
  onCreated: (product: Product) => void;
  onUpdated: (product: Product) => void;
  onDeleted: (event: ProductDeletedEvent) => void;
}

export function useProductEvents({
  onCreated,
  onUpdated,
  onDeleted,
}: ProductEventHandlers) {
  useEffect(() => {
    const socket = io(VITE_API_BASE_URL, {
      transports: ["websocket", "polling"],
    });
    socket.on("productCreated", onCreated);
    socket.on("productUpdated", onUpdated);
    socket.on("productDeleted", onDeleted);

    return () => {
      socket.disconnect();
    };
  }, [onCreated, onDeleted, onUpdated]);
}
