import { api } from "./client";
import type { CreateOrderData, Order, Page, Review } from "@/types/customer";

export const orderService = {
  create: async (payload: CreateOrderData) =>
    (
      await api.post<{ data: Order; paymentUrl?: string }>("/order", payload, {
        timeout: 60000,
      })
    ).data,
  list: async (page: number, orderStatus: string) =>
    (
      await api.get<Page<Order>>("/order/my", {
        params: { page, orderStatus, limit: 10 },
      })
    ).data,
  detail: async (id: string) =>
    (await api.get<{ data: Order }>(`/order/detail/${id}`)).data.data,
  cancel: async (id: string) => api.patch(`/order/cancel/${id}`),
  retryPayment: async (id: string) =>
    (await api.post<{ paymentUrl: string }>(`/order/${id}/retry-payment`)).data
      .paymentUrl,
  reviews: async (id: string) =>
    (
      await api.get<{ data: { order: Order; reviews: Review[] } }>(
        `/order/${id}/reviews`,
      )
    ).data.data,
};
