import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { AppState, Linking } from "react-native";
import { paymentNames, orderStates } from "@/components/customer/orderPresentation";
import { Button, Chips, Copy, Loading, money, Notice, Panel, Row, Screen, SignInRequired } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { orderService } from "@/services/orderService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";

const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE || "0785468567";

const OrderSuccess = () => {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { ready, user } = useCustomerStore();
  const { busy, error, run } = useAction();
  const order = useRequest(useCallback(() => user ? orderService.detail(orderId) : Promise.resolve(undefined), [user, orderId]));
  const data = order.data;
  const reload = order.reload;
  const awaitingPayment = data?.paymentMethod !== "COD" && data?.orderStatus !== "Cancelled" &&
    data?.paymentStatus === "Pending";
  const canRetry = !!data && data.paymentMethod !== "COD" && data.orderStatus !== "Cancelled" &&
    ["Pending", "Failed"].includes(data.paymentStatus);

  useFocusEffect(useCallback(() => {
    if (!awaitingPayment) return;
    let checks = 0;
    const timer = setInterval(() => {
      reload();
      if (++checks === 5) clearInterval(timer);
    }, 3000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") reload();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [awaitingPayment, reload]));

  const retryPayment = async () => {
    if (!orderId || !canRetry) return;
    void run("payment", async () => {
      const url = await orderService.retryPayment(orderId);
      await openPayment(url);
      reload();
    });
  };

  return <Screen title="Kết quả đặt hàng">
    {!ready ? <Loading /> : !user ? <SignInRequired next={`/order-success/${orderId}`} />
      : order.loading && !data ? <Loading /> : order.error || !data ? <Notice title="Chưa xác nhận được đơn hàng" text={order.error} action="Thử lại" onPress={reload} />
      : <>
        <Notice title={data.orderStatus === "Cancelled" ? "Đơn hàng đã hủy" : "Đã nhận đơn hàng"} icon={data.orderStatus === "Cancelled" ? "close-circle-outline" : "check-circle-outline"}
          text={data.orderStatus === "Cancelled" ? undefined : data.paymentMethod === "COD"
            ? "Bạn sẽ thanh toán khi nhận món." : data.paymentStatus === "Paid" ? "Thanh toán đã được xác nhận."
              : data.paymentStatus === "Failed" ? "Giao dịch chưa thành công. Bạn có thể thanh toán lại."
                : "Đang chờ cổng thanh toán xác nhận giao dịch."} />
        <Panel>
          <Row label="Mã đơn hàng" value={`#${data._id.slice(-8).toUpperCase()}`} />
          <Row label="Trạng thái" value={orderStates[data.orderStatus]} />
          <Row label="Thanh toán" value={paymentNames[data.paymentMethod]} />
          <Row label="Tổng thanh toán" value={money(data.totalAmount)} strong />
        </Panel>
        {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
        <Button label="Xem chi tiết đơn hàng" onPress={() => router.replace({ pathname: "/orders/[orderId]", params: { orderId } })} />
        {awaitingPayment && <Button label="Kiểm tra trạng thái" mode="secondary" busy={order.loading} onPress={reload} />}
        {canRetry && <Button label="Thanh toán lại" busy={busy === "payment"} disabled={!!busy} onPress={retryPayment} />}
        <Chips>
          <Button label="Chat hỗ trợ" mode="ghost" onPress={() => router.push("/chat")} />
          <Button label={`Gọi ${supportPhone}`} mode="ghost" onPress={() => void run("call", async () => {
            await Linking.openURL(`tel:${supportPhone}`);
          })} />
        </Chips>
        <Button label="Tiếp tục xem món" mode="secondary" onPress={() => router.replace("/products")} />
      </>}
  </Screen>;
};

export default OrderSuccess;
