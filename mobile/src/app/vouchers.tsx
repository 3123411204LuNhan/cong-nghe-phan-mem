import { router } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { Button, Chip, Chips, Copy, date, Icon, Loading, money, Notice, Panel, Screen, SignInRequired, styles, useColors } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { promotionService } from "@/services/promotionService";
import { useCustomerStore } from "@/stores/useCustomerStore";
import { usePromotionStore } from "@/stores/usePromotionStore";

const Vouchers = () => {
  const c = useColors();
  const { ready, user } = useCustomerStore();
  const setChoices = usePromotionStore((state) => state.setChoices);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const vouchers = useRequest(useCallback(() => user ? promotionService.vouchers() : Promise.resolve(undefined), [user]));
  const available = useRequest(useCallback(() => user ? promotionService.available() : Promise.resolve(undefined), [user]));
  const { error, busy, run } = useAction();
  const owned = new Set(available.data?.customerVouchers.map((item) => item.promotion._id));
  const displayed = vouchers.data?.filter((item) => tab === "all" || item.isCollected) ?? [];

  return <Screen title="Voucher">
    {!ready ? <Loading /> : !user ? <SignInRequired next="/vouchers" /> : <>
      <Copy variant="title">Voucher của tôi</Copy>
      <Chips>
        <Chip title="Tất cả ưu đãi" selected={tab === "all"} onPress={() => setTab("all")} />
        <Chip title="Voucher đã lưu" selected={tab === "mine"} onPress={() => setTab("mine")} />
      </Chips>
      {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
      {vouchers.loading ? <Loading /> : vouchers.error ? <Notice title="Không tải được voucher" text={vouchers.error} action="Thử lại" onPress={vouchers.reload} />
        : !displayed.length ? <Notice title={tab === "mine" ? "Chưa có voucher đã lưu" : "Chưa có voucher được phát"} icon="ticket-percent-outline"
          text="Ưu đãi được phát cho tài khoản sẽ hiển thị tại đây." action={tab === "mine" ? "Xem tất cả ưu đãi" : "Khám phá thực đơn"}
          onPress={() => tab === "mine" ? setTab("all") : router.navigate("/products")} />
        : displayed.map(({ promotion, isCollected }) => <Panel key={promotion._id}>
          <View style={styles.row}>
            <Icon name="ticket-percent-outline" color={c.primary} size={28} />
            <Copy variant="heading" tone="primary">{promotion.discountType === "percentage" ? `-${promotion.discountValue}%` : `-${money(promotion.discountValue)}`}</Copy>
          </View>
          <Copy variant="heading">{promotion.title}</Copy>
          <Copy variant="label">{promotion.code}</Copy>
          <Copy tone="muted">Đơn tối thiểu {money(promotion.minOrderValue ?? 0)} · Hạn dùng {date(promotion.endDate)}</Copy>
          {isCollected ? (owned.has(promotion._id)
            ? <Button label="Dùng ngay" mode="secondary" onPress={() => {
              setChoices(user._id, { customerVoucherId: undefined });
              router.navigate({ pathname: "/cart", params: { voucher: promotion.code } });
            }} />
            : <Copy variant="label" tone="muted">Đã nhận</Copy>)
            : <Button label="Lưu voucher" busy={busy === promotion._id} disabled={!!busy} onPress={() => void run(promotion._id, async () => {
              await promotionService.collect(promotion._id);
              vouchers.reload();
              available.reload();
            })} />}
        </Panel>)}
    </>}
  </Screen>;
};
export default Vouchers;
