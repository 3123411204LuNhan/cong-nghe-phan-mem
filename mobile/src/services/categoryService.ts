import { api } from "./client";
import type { Category } from "@/types/customer";

export const categoryService = {
  list: async () =>
    (await api.get<{ data: Category[] }>("/category")).data.data,
  listBlogCategories: async () =>
    (await api.get<{ data: Category[] }>("/blog-category")).data.data,
};
