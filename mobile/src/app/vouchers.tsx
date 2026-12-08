import { useCallback } from "react";
import { View } from "react-native";
import { Button, Copy, date, Icon, Loading, money, Notice, Panel, Screen, SignInRequired, styles, useColors } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";
import { useCustomerStore } from "@/stores/useCustomerStore";

const Vouchers = () => {
  const c = useColors();
  const { ready, user } = useCustomerStore();
  const vouchers = useRequest(useCallback(() => user ? customerService.vouchers() : Promise.resolve(undefined), [user]));
  const available = useRequest(useCallback(() => user ? customerService.available() : Promise.resolve(undefined), [user]));
  const { error, busy, run } = useAction();
  const owned = new Set(available.data?.customerVouchers.map((item) => item.promotion._id));

  return <Screen title="Voucher">
    {!ready ? <Loading /> : !user ? <SignInRequired next="/vouchers" /> : <>
      <Copy variant="title">Voucher của tôi</Copy>
      {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
      {vouchers.loading ? <Loading /> : vouchers.error ? <Notice title="Không tải được voucher" text={vouchers.error} action="Thử lại" onPress={vouchers.reload} />
        : !vouchers.data?.length ? <Notice title="Chưa có voucher được phát" icon="ticket-percent-outline" text="Ưu đãi được phát cho tài khoản sẽ hiển thị tại đây." />
        : vouchers.data.map(({ promotion, isCollected }) => <Panel key={promotion._id}>
          <View style={styles.row}>
            <Icon name="ticket-percent-outline" color={c.primary} size={28} />
            <Copy variant="heading" tone="primary">{promotion.discountType === "percentage" ? `-${promotion.discountValue}%` : `-${money(promotion.discountValue)}`}</Copy>
          </View>
          <Copy variant="heading">{promotion.title}</Copy>
          <Copy variant="label">{promotion.code}</Copy>
          <Copy tone="muted">Đơn tối thiểu {money(promotion.minOrderValue ?? 0)} · Hạn dùng {date(promotion.endDate)}</Copy>
          {isCollected ? <Copy variant="label" tone={owned.has(promotion._id) ? "green" : "muted"}>{owned.has(promotion._id) ? "Có thể áp dụng khi đặt món" : "Đã nhận"}</Copy>
            : <Button label="Lưu voucher" busy={busy === promotion._id} disabled={!!busy} onPress={() => void run(promotion._id, async () => {
              await customerService.collect(promotion._id);
              vouchers.reload();
              available.reload();
            })} />}
        </Panel>)}
    </>}
  </Screen>;
};
export default Vouchers;
