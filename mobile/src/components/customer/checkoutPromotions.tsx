import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import type { useCheckoutPromotions } from "@/hooks/useCheckoutPromotions";
import { Button, Copy, Field, Loading, money, Notice, Panel } from "./ui";

export const CheckoutPromotions = ({ promotions, requestedCode, disabled }: {
  promotions: ReturnType<typeof useCheckoutPromotions>;
  requestedCode?: string;
  disabled?: boolean;
}) => {
  const [code, setCode] = useState<string>();
  const [error, setError] = useState("");
  const value = code ?? requestedCode ?? "";
  const { request, orderPromotions, vouchers, select, orderPromotionId, customerVoucherId } = promotions;
  const options = [...orderPromotions, ...vouchers];
  const applyCode = () => {
    if (disabled || !value.trim()) return;
    const matches = options.filter((entry) => entry.item.promotion.code === value.trim().toUpperCase());
    const match = matches.find((entry) => entry.eligible);
    if (!match) {
      setError(matches[0]?.reason || "Mã này hiện chưa khả dụng cho giỏ hàng.");
      return;
    }
    setError("");
    select(match.item.orderPromotionId
      ? { orderPromotionId: match.item.orderPromotionId }
      : { customerVoucherId: match.item.voucherId });
  };

  return <Panel>
    <Copy variant="heading">Ưu đãi và voucher</Copy>
    {request.loading ? <Loading /> : request.error
      ? <Notice title="Không tải được ưu đãi" text={request.error} action="Thử lại" onPress={request.reload} /> : <>
        {!!promotions.requestedError && <Copy tone="primary" variant="small">{promotions.requestedError}</Copy>}
        {options.map(({ item, eligible, reason, actualDiscount }) => {
          const isOrderPromotion = item.type === "orderPromotion";
          const key = isOrderPromotion ? "orderPromotionId" : "customerVoucherId";
          const id = item.orderPromotionId ?? item.voucherId;
          const active = id === (isOrderPromotion ? orderPromotionId : customerVoucherId);
          return <View key={id}>
            <Button selected={active} mode="secondary" disabled={disabled || !eligible}
              label={`${active ? "Bỏ " : "Áp dụng "}${item.promotion.code} · ${item.promotion.title}${eligible ? ` · –${money(actualDiscount)}` : ""}`}
              onPress={() => { setError(""); select({ [key]: active ? null : id }); }} />
            {!eligible && <Copy tone="muted" variant="small">{reason}</Copy>}
          </View>;
        })}
        {!options.length && <Copy tone="muted">Hiện chưa có ưu đãi khả dụng.</Copy>}
        <Field label="Mã khuyến mãi" autoCapitalize="characters" value={value} editable={!disabled}
          onChangeText={(next) => { setCode(next); setError(""); }} onSubmitEditing={applyCode} error={error} />
        <Button label="Áp dụng mã" mode="secondary" disabled={!value.trim() || disabled} onPress={applyCode} />
        <Copy tone="green" variant="small" accessibilityLiveRegion="polite">
          Hóa đơn giảm {money(promotions.orderDiscount)} · Voucher giảm {money(promotions.voucherDiscount)}
        </Copy>
      </>}
    <Button label="Xem voucher của tôi" mode="ghost" disabled={disabled} onPress={() => router.push("/vouchers")} />
  </Panel>;
};
