import { api } from "./client";
import type {
  AvailablePromotion,
  CalculateDiscountResponse,
  Promotion,
  PromotionHighlight,
} from "@/types/customer";

export const promotionService = {
  highlight: async () =>
    (await api.get<{ data: PromotionHighlight | null }>("/promotion/highlight"))
      .data.data,
  available: async () =>
    (
      await api.get<{
        data: {
          orderPromotions: AvailablePromotion[];
          customerVouchers: AvailablePromotion[];
        };
      }>("/promotion/available")
    ).data.data,
  vouchers: async () =>
    (
      await api.get<{ data: { promotion: Promotion; isCollected: boolean }[] }>(
        "/promotion/collectible",
      )
    ).data.data,
  collect: async (id: string) => api.post(`/promotion/collect/${id}`),
  calculate: async (
    orderValue: number,
    orderPromotionId?: string,
    customerVoucherId?: string,
  ) =>
    (
      await api.post<{ data: CalculateDiscountResponse }>(
        "/promotion/calculate",
        { orderValue, orderPromotionId, customerVoucherId },
      )
    ).data.data,
};
