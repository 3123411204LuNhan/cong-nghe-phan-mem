import { create } from "zustand";
import { endSession, getAccessToken, onSessionExpired, refreshAccess, saveRefreshToken, setAccessToken } from "@/services/client";
import { authService } from "@/services/authService";
import { cartService } from "@/services/cartService";
import { userService } from "@/services/userService";
import { usePromotionStore } from "@/stores/usePromotionStore";
import type { CustomerState } from "@/types/store";

let cartRequest = 0;
let pendingCart: { userId: string; load: Promise<void> } | undefined;

const clearCartRequests = () => {
  cartRequest += 1;
  pendingCart = undefined;
};

export const useCustomerStore = create<CustomerState>((set, get) => ({
  user: null,
  cart: null,
  ready: false,
  recovery: null,
  setRecovery: (recovery) => set({ recovery }),
  signIn: async (phone, password) => {
    const session = await authService.signIn(phone, password);
    await saveRefreshToken(session.refreshToken);
    await get().accept(session.accessToken);
  },
  signInWithGoogle: async (credential) => {
    const session = await authService.google(credential);
    await saveRefreshToken(session.refreshToken);
    await get().accept(session.accessToken);
  },
  accept: async (token) => {
    setAccessToken(token);
    try {
      const user = await userService.detail();
      if (getAccessToken() !== token) return;
      clearCartRequests();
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
  refreshProfile: async () => {
    const userId = get().user?._id;
    const user = await userService.detail();
    if (userId === user._id && get().user?._id === userId) set({ user });
  },
  logout: async () => {
    await endSession();
    setAccessToken(null);
    clearCartRequests();
    usePromotionStore.getState().reset();
    set({ user: null, cart: null });
  },
  loadCart: async (fresh = false) => {
    const userId = get().user?._id;
    if (!userId) return;
    if (!fresh && pendingCart?.userId === userId) return pendingCart.load;
    const current = ++cartRequest;
    const load = cartService.detail().then((cart) => {
      if (current === cartRequest && get().user?._id === userId) set({ cart });
    }).finally(() => {
      if (current === cartRequest) pendingCart = undefined;
    });
    pendingCart = { userId, load };
    return load;
  },
  addItem: async (productId, quantity) => {
    await cartService.add(productId, quantity);
    await get().loadCart(true).catch((error: unknown) => console.error("Tải giỏ hàng", error));
  },
  updateQuantity: async (productId, quantity) => {
    await cartService.updateQuantity(productId, quantity);
    await get().loadCart(true);
  },
  removeItem: async (productId) => {
    await cartService.remove(productId);
    await get().loadCart(true);
  },
  clearCart: async () => {
    await cartService.clear();
    usePromotionStore.getState().reset();
    await get().loadCart(true);
  },
}));

onSessionExpired(() => {
  clearCartRequests();
  usePromotionStore.getState().reset();
  useCustomerStore.setState({ user: null, cart: null });
});
