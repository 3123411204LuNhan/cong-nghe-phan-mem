import { api } from "./client";
import type { Blog, Page } from "@/types/customer";

export const blogService = {
  list: async (keyword: string, blogCategorySlug: string, page: number) =>
    (
      await api.get<Page<Blog>>("/blog", {
        params: { keyword, blogCategorySlug, page, limit: 8 },
      })
    ).data,
  detail: async (slug: string) =>
    (await api.get<{ data: Blog }>(`/blog/${encodeURIComponent(slug)}`)).data
      .data,
};
