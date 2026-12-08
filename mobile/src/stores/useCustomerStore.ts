import { create } from "zustand";
import { getAccessToken, onSessionExpired, refreshAccess, setAccessToken } from "@/services/client";
import { customerService } from "@/services/customerService";
import type { CustomerState } from "@/types/store";

let cartRequest = 0;

export const useCustomerStore = create<CustomerState>((set, get) => ({
  user: null,
  cart: null,
  ready: false,
  accept: async (token) => {
    setAccessToken(token);
    try {
      const user = await customerService.user();
      if (getAccessToken() !== token) return;
      set({ user, cart: null, ready: true });
    } catch (error) {
      if (getAccessToken() === token) setAccessToken(null);
      throw error;
    }
    void get().loadCart().catch((error: unknown) => console.error("Tải giỏ hàng", error));
  },
  restore: async () => {
    try {
      await get().accept(await refreshAccess());
    } catch (error) {
      console.debug("Khôi phục phiên đăng nhập", error instanceof Error ? error.message : "Không có phiên");
    } finally {
      set({ ready: true });
    }
  },
  logout: async () => {
    await customerService.signOut();
    setAccessToken(null);
    set({ user: null, cart: null });
  },
  loadCart: async () => {
    const userId = get().user?._id;
    if (!userId) return;
    const current = ++cartRequest;
    const cart = await customerService.cart();
    if (current === cartRequest && get().user?._id === userId) set({ cart });
  },
}));

onSessionExpired(() => useCustomerStore.setState({ user: null, cart: null }));
