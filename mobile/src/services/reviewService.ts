import { api } from "./client";
import type { Page, Review } from "@/types/customer";

export const reviewService = {
  listByProduct: async (id: string, page: number) =>
    (
      await api.get<Page<Review>>(`/review/${id}`, {
        params: { page, limit: 5 },
      })
    ).data,
  create: async (data: FormData) =>
    api.post("/review", data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};
