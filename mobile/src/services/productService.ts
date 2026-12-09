import { api } from "./client";
import type { Page, Product, ProductFilters } from "@/types/customer";

export const productService = {
  list: async (params: ProductFilters = {}) =>
    (
      await api.get<Page<Product>>("/product", {
        params: { limit: 12, ...params },
      })
    ).data,
  detail: async (slug: string) =>
    (await api.get<{ data: Product }>(`/product/${encodeURIComponent(slug)}`))
      .data.data,
};
