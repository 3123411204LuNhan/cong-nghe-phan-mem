import { api } from "./client";
import type { Cart } from "@/types/customer";

export const cartService = {
  detail: async () => (await api.get<{ cart: Cart }>("/cart")).data.cart,
  add: async (productId: string, quantity: number) =>
    api.post("/cart/add", { productId, quantity }),
  updateQuantity: async (productId: string, quantity: number) =>
    api.patch(`/cart/update/${productId}`, { quantity }),
  remove: async (productId: string) => api.patch(`/cart/remove/${productId}`),
  clear: async () => api.post("/cart/clear"),
};
