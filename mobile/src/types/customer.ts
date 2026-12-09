import type { Product } from "../../../frontend/src/types/product";

export type { Product } from "../../../frontend/src/types/product";
export type { Blog } from "../../../frontend/src/types/blog";
export type { Review } from "../../../frontend/src/types/review";
export type { Order, CreateOrderData } from "../../../frontend/src/types/order";
export type { User } from "../../../frontend/src/types/user";
export type { AvailablePromotion, Promotion, CalculateDiscountResponse } from "../../../frontend/src/types/promotion";
export type { Conversation, Message } from "../../../frontend/src/types/chat";

export interface Category {
  _id: string;
  name: string;
  slug: string;
  parentCategory?: string | { _id: string } | null;
}

export interface Cart {
  items: { _id?: string; productId: Product | null; quantity: number; price: number }[];
}

export interface Page<T> {
  data: T[];
  totalPages: number;
  totalItems?: number;
}

export interface PromotionHighlight {
  code: string;
  title: string;
  endDate: string;
  minOrderValue: number;
  maxOrderValue: number | null;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maxDiscountAmount: number | null;
}

export interface ProductFilters {
  keyword?: string;
  categorySlug?: string;
  sortKey?: string;
  sortValue?: string;
  minPrice?: string;
  maxPrice?: string;
  hasPromotion?: string;
  page?: number;
  limit?: number;
}
