import type { Cart, Category, User } from "./customer";

export interface CustomerState {
  user: User | null;
  cart: Cart | null;
  ready: boolean;
  recovery: { email: string; resendAfter: number; token?: string } | null;
  setRecovery: (recovery: CustomerState["recovery"]) => void;
  accept: (accessToken: string) => Promise<void>;
  signIn: (phone: string, password: string) => Promise<void>;
  signInWithGoogle: (credential: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  restore: () => Promise<void>;
  logout: () => Promise<void>;
  loadCart: (fresh?: boolean) => Promise<void>;
  addItem: (productId: string, quantity: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

export type CategoryScope = "products" | "blogs";

export interface CategoryState {
  lists: Partial<Record<CategoryScope, Category[]>>;
  load: (scope: CategoryScope) => Promise<Category[]>;
}

export type PromotionChoices = {
  orderPromotionId?: string | null;
  customerVoucherId?: string | null;
};

export interface PromotionState {
  ownerId: string | null;
  choices: PromotionChoices;
  setChoices: (ownerId: string, choices: PromotionChoices) => void;
  reset: () => void;
}

export interface ToastState {
  toasts: { id: string; message: string; type: "success" | "error" }[];
  showToast: (message: string, type?: "success" | "error") => void;
  dismissToast: (id: string) => void;
}
