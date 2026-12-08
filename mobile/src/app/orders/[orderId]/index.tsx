import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { confirmAction } from "@/components/customer/confirm";
import { orderStates, paymentNames, paymentStates } from "@/components/customer/orderPresentation";
import { Button, Copy, date, Icon, Loading, money, Notice, Panel, Photo, Row, Screen, SignInRequired, styles, useColors } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { useToast } from "@/hooks/useToast";
import { customerService } from "@/services/customerService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";
import type { Order } from "@/types/customer";

const steps: Order["orderStatus"][] = ["Pending", "Processing", "Shipped", "Delivered"];

const OrderDetail = () => {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { user, ready } = useCustomerStore();
  const c = useColors();
  const request = useRequest(useCallback(() => user ? customerService.order(orderId) : Promise.resolve(undefined), [user, orderId]));
  const { busy, error, notice, run } = useAction();
  const { data: order, reload } = request;
  const { showToast } = useToast();
  const canPay = !!order && order.paymentMethod !== "COD" && order.orderStatus !== "Cancelled" && ["Pending", "Failed"].includes(order.paymentStatus);

  useEffect(() => {
    if (!canPay) return;
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") reload(); });
    return () => subscription.remove();
  }, [canPay, reload]);

  return <Screen title="Chi tiết đơn hàng">
    {!ready ? <Loading /> : !user ? <SignInRequired next={`/orders/${orderId}`} /> : request.error
      ? <Notice title="Không mở được đơn hàng" text={request.error} action="Thử lại" onPress={reload} />
      : !order ? <Loading /> : <>
      <Panel>
        <Copy variant="title">#{order._id.slice(-8).toUpperCase()}</Copy>
        <Copy tone="muted">Đặt ngày {date(order.createdAt)}</Copy>
        <Copy variant="heading" tone={order.orderStatus === "Delivered" ? "green" : "primary"}>{orderStates[order.orderStatus]}</Copy>
        {order.orderStatus !== "Cancelled" && steps.map((state, index) => <View key={state} style={detailStyles.step}>
          <Icon name={index <= steps.indexOf(order.orderStatus) ? "check-circle" : "circle-outline"} color={index <= steps.indexOf(order.orderStatus) ? c.green : c.muted} />
          <Copy tone={index <= steps.indexOf(order.orderStatus) ? "ink" : "muted"}>{orderStates[state]}</Copy>
        </View>)}
      </Panel>
      <Panel>
        <Copy variant="heading">Thông tin giao hàng</Copy>
        <Copy>{order.shippingAddress.recipient} · {order.shippingAddress.phone}</Copy>
        <Copy tone="muted">{order.shippingAddress.address}</Copy>
      </Panel>
      <Panel>
        <Copy variant="heading">Món đã đặt</Copy>
        {order.items.map((row, i) => <View key={`${row.productId?._id ?? "item"}-${i}`} style={styles.row}>
          <View style={detailStyles.image}><Photo source={row.productId?.images?.[0]} ratio={1} /></View>
          <Copy style={styles.flex}>{row.quantity} × {row.productId?.name ?? "Món đã đặt"}</Copy>
          <Copy variant="label">{money(row.price * row.quantity)}</Copy>
        </View>)}
        <Row label="Phí giao hàng" value={money(order.shippingFee ?? 0)} />
        <Row label="Giảm giá" value={money(order.discountAmount ?? 0)} />
        <Row label="Tổng thanh toán" value={money(order.totalAmount)} strong />
      </Panel>
      <Panel>
        <Copy variant="heading">Thanh toán</Copy>
        <Row label={paymentNames[order.paymentMethod]} value={paymentStates[order.paymentStatus]} />
        {canPay && <>
          <Button label="Kiểm tra trạng thái" mode="secondary" busy={request.loading} disabled={!!busy} onPress={reload} />
          <Button label="Tiếp tục thanh toán" busy={busy === "payment"} disabled={!!busy} onPress={() => void run("payment", async () => {
            const url = await customerService.retry(orderId);
            await openPayment(url);
            reload();
          })} />
        </>}
      </Panel>
      {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
      {!!notice && <Copy tone="green" accessibilityLiveRegion="polite">{notice}</Copy>}
      {order.orderStatus === "Pending" && order.paymentStatus !== "Paid" && <Button label="Hủy đơn hàng" mode="ghost" busy={busy === "cancel"} disabled={!!busy}
        onPress={() => confirmAction("Bạn có muốn hủy đơn hàng này?", () => void run("cancel", async () => { await customerService.cancel(orderId); reload(); }, "Đã hủy đơn hàng."))} />}
      {order.orderStatus === "Delivered" && <Button label={order.hasReviewed ? "Xem đánh giá của tôi" : "Đánh giá món ăn"}
        icon="star-outline" onPress={() => router.push({ pathname: order.hasReviewed ? "/orders/[orderId]/reviews" : "/orders/[orderId]/review", params: { orderId } })} />}
      {order.orderStatus === "Delivered" && <Button label="Đặt lại món" icon="refresh" mode="secondary" onPress={() => void run("reorder", async () => {
        for (const row of order.items) {
          if (row.productId?._id) await customerService.add(row.productId._id, row.quantity);
        }
        await new Promise((r) => setTimeout(r, 300));
        router.replace("/cart");
        showToast("Đã thêm món vào giỏ hàng", "success");
      })} />}
    </>}
  </Screen>;
};
const detailStyles = StyleSheet.create({
  step: { flexDirection: "row", alignItems: "center", gap: 10 },
  image: { width: 52, borderRadius: 8, overflow: "hidden" },
});
export default OrderDetail;
