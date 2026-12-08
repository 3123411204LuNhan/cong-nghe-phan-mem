import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Button, Copy, Loading, Notice, Screen, SignInRequired } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";

const OrderSuccess = () => {
  const { orderId, resultCode, vnp_ResponseCode } = useLocalSearchParams<{ orderId: string; resultCode?: string; vnp_ResponseCode?: string }>();
  const { ready, user } = useCustomerStore();
  const { busy, error, run } = useAction();
  const order = useRequest(useCallback(() => user ? customerService.order(orderId) : Promise.resolve(undefined), [user, orderId]));
  const data = order.data;
  const isPaid = data?.paymentStatus === "Paid";
  const isSuccess = resultCode === "0" || vnp_ResponseCode === "00" || isPaid;
  const canRetry = data?.paymentMethod !== "COD" && !isSuccess && ["Pending", "Failed"].includes(data?.paymentStatus ?? "");

  const retryPayment = async () => {
    if (!orderId || !canRetry) return;
    void run("payment", async () => {
      const url = await customerService.retry(orderId);
      await openPayment(url);
    });
  };

  return <Screen title="Kết quả đặt hàng">
    {!ready ? <Loading /> : !user ? <SignInRequired next={`/order-success/${orderId}`} />
      : order.loading ? <Loading /> : order.error || !data ? <Notice title="Chưa xác nhận được đơn hàng" text={order.error} action="Thử lại" onPress={order.reload} />
      : <>
        <Notice title={data.orderStatus === "Cancelled" ? "Đơn hàng đã hủy" : "Đã nhận đơn hàng"} icon={data.orderStatus === "Cancelled" ? "close-circle-outline" : "check-circle-outline"}
          text={data.paymentMethod === "COD" ? "Bạn sẽ thanh toán khi nhận món." : isSuccess ? "Thanh toán đã được xác nhận." : "Xem chi tiết để kiểm tra trạng thái thanh toán."} />
        {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
        <Button label="Xem chi tiết đơn hàng" onPress={() => router.replace({ pathname: "/orders/[orderId]", params: { orderId } })} />
        {canRetry && <Button label="Thanh toán lại" busy={busy === "payment"} disabled={!!busy} onPress={retryPayment} />}
        <Button label="Tiếp tục xem món" mode="secondary" onPress={() => router.replace("/products")} />
      </>}
  </Screen>;
};

export default OrderSuccess;
