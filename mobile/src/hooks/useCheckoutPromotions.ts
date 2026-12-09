import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { rankPromotions } from "../../../frontend/src/lib/promotion";
import { useRequest } from "@/hooks/useRequest";
import { promotionService } from "@/services/promotionService";
import { useCustomerStore } from "@/stores/useCustomerStore";
import { usePromotionStore } from "@/stores/usePromotionStore";
import type { PromotionChoices } from "@/types/store";

export const useCheckoutPromotions = (subtotal: number, requestedCode?: string) => {
  const userId = useCustomerStore((state) => state.user?._id);
  const { ownerId, choices, setChoices } = usePromotionStore();
  const selection = ownerId === userId ? choices : {};
  const hasSubtotal = subtotal > 0;
  const request = useRequest(useCallback(
    () => userId && hasSubtotal ? promotionService.available() : Promise.resolve(undefined),
    [userId, hasSubtotal],
  ));
  const reload = request.reload;
  useFocusEffect(useCallback(() => {
    if (userId) reload();
  }, [reload, userId]));
  const orderPromotions = rankPromotions(request.data?.orderPromotions ?? [], subtotal);
  const chosenOrder = selection.orderPromotionId === undefined
    ? orderPromotions.find((item) => item.eligible)
    : orderPromotions.find((item) => item.eligible && item.item.orderPromotionId === selection.orderPromotionId);
  const orderDiscount = chosenOrder?.actualDiscount ?? 0;
  const vouchers = rankPromotions(request.data?.customerVouchers ?? [], subtotal - orderDiscount);
  const requested = selection.customerVoucherId === undefined && requestedCode
    ? vouchers.find((item) => item.item.promotion.code === requestedCode) : undefined;
  const chosenVoucher = selection.customerVoucherId !== undefined
    ? vouchers.find((item) => item.eligible && item.item.voucherId === selection.customerVoucherId)
    : requestedCode ? (requested?.eligible ? requested : undefined) : vouchers.find((item) => item.eligible);
  const voucherDiscount = chosenVoucher?.actualDiscount ?? 0;
  const select = (choice: PromotionChoices) => {
    if (userId) setChoices(userId, choice);
  };

  return {
    request, orderPromotions, vouchers, orderDiscount, voucherDiscount,
    discount: orderDiscount + voucherDiscount,
    orderPromotionId: chosenOrder?.item.orderPromotionId,
    customerVoucherId: chosenVoucher?.item.voucherId,
    requestedError: requestedCode && selection.customerVoucherId === undefined && !chosenVoucher
      ? requested?.reason || `Voucher ${requestedCode} hiện chưa khả dụng.` : "",
    select,
  };
};
