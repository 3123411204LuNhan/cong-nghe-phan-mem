import { create } from "zustand";
import { categoryService } from "@/services/categoryService";
import type { Category } from "@/types/customer";
import type { CategoryScope, CategoryState } from "@/types/store";

const pending: Partial<Record<CategoryScope, Promise<Category[]>>> = {};

export const useCategoryStore = create<CategoryState>((set) => ({
  lists: {},
  load: (scope) => {
    const current = pending[scope];
    if (current) return current;

    const request = scope === "products" ? categoryService.list() : categoryService.listBlogCategories();
    const load = request.then((categories) => {
      set((state) => ({ lists: { ...state.lists, [scope]: categories } }));
      return categories;
    }).finally(() => {
      delete pending[scope];
    });
    pending[scope] = load;
    return load;
  },
}));
