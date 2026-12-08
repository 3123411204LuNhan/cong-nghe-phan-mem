import type { Cart, User } from "./customer";

export interface CustomerState {
  user: User | null;
  cart: Cart | null;
  ready: boolean;
  accept: (accessToken: string) => Promise<void>;
  restore: () => Promise<void>;
  logout: () => Promise<void>;
  loadCart: () => Promise<void>;
}

export interface ToastState {
  toasts: { id: string; message: string; type: "success" | "error" }[];
  showToast: (message: string, type?: "success" | "error") => void;
  dismissToast: (id: string) => void;
}
