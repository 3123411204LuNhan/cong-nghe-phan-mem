import * as Clipboard from "expo-clipboard";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { useToast } from "@/hooks/useToast";
import type { PromotionHighlight } from "@/types/customer";
import { Button, Copy, money } from "./ui";

export const PromotionBanner = ({
  promotion,
}: {
  promotion: PromotionHighlight;
}) => {
  const { showToast } = useToast();
  const [now, setNow] = useState(Date.now);
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(timer);
    }, []),
  );

  const remaining = Math.ceil((Date.parse(promotion.endDate) - now) / 1000);
  if (remaining <= 0) return null;
  const days = Math.floor(remaining / 86400);
  const clock = [
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  const discount =
    promotion.discountType === "percentage"
      ? `${promotion.discountValue}%`
      : money(promotion.discountValue);

  const copyCode = async () => {
    try {
      if (!(await Clipboard.setStringAsync(promotion.code)))
        throw new Error("Không thể sao chép");
      showToast(`Đã sao chép mã ${promotion.code}.`, "success");
    } catch {
      showToast(
        "Không thể sao chép mã. Bạn có thể nhập mã khi thanh toán.",
        "error",
      );
    }
  };

  return (
    <View style={{ gap: 6, alignItems: "flex-start" }}>
      <Copy variant="label" tone="heroGold">
        {promotion.title} · Giảm {discount}
      </Copy>
      <Copy variant="small" tone="heroInk">
        Đơn từ {money(promotion.minOrderValue)}
        {promotion.maxOrderValue != null
          ? ` đến dưới ${money(promotion.maxOrderValue)}`
          : ""}
        {promotion.maxDiscountAmount != null
          ? ` · Giảm tối đa ${money(promotion.maxDiscountAmount)}`
          : ""}
      </Copy>
      <Copy variant="small" tone="heroInk">
        Còn {days > 0 ? `${days} ngày ` : ""}
        {clock}
      </Copy>
      <Button
        label={`Sao chép ${promotion.code}`}
        icon="content-copy"
        mode="secondary"
        onPress={() => void copyCode()}
      />
    </View>
  );
};
