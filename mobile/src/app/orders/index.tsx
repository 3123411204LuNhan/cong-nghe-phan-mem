import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { canCancelOrder, canPayOrder, orderStates, paymentStates } from "@/components/customer/orderPresentation";
import { Button, Chip, Chips, Copy, date, Loading, money, Notice, Panel, Screen, SignInRequired, styles } from "@/components/customer/ui";
import { useRequest } from "@/hooks/useRequest";
import { useOrderActions } from "@/hooks/useOrderActions";
import { orderService } from "@/services/orderService";
import { useCustomerStore } from "@/stores/useCustomerStore";

const Orders = () => {
  const { user, ready } = useCustomerStore();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(() => user ? orderService.list(page, status) : Promise.resolve(undefined), [user, page, status]);
  const orders = useRequest(load);
  const reload = orders.reload;
  const actions = useOrderActions(reload);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const filter = (value: string) => { setStatus(value); setPage(1); };

  return <Screen title="Đơn hàng của tôi">
    {!ready ? <Loading /> : !user ? <SignInRequired next="/orders" /> : <>
      <Chips>
        <Chip title="Tất cả" selected={!status} onPress={() => filter("")} />
        {Object.entries(orderStates).map(([state, title]) => <Chip key={state} title={title} selected={state === status} onPress={() => filter(state)} />)}
      </Chips>
      {!!actions.error && <Copy tone="primary" accessibilityRole="alert">{actions.error}</Copy>}
      {orders.loading ? <Loading /> : orders.error ? <Notice title="Không tải được đơn hàng" text={orders.error} action="Thử lại" onPress={orders.reload} />
        : !orders.data?.data.length ? <Notice title="Chưa có đơn hàng" action="Xem thực đơn" onPress={() => router.navigate("/products")} />
        : orders.data.data.map((order) => <Panel key={order._id}>
          <View style={styles.row}><Copy variant="label">#{order._id.slice(-8).toUpperCase()}</Copy><Copy tone={order.orderStatus === "Delivered" ? "green" : "primary"} variant="label">{orderStates[order.orderStatus]}</Copy></View>
          <Copy tone="muted" variant="small">{date(order.createdAt)} · {order.items.reduce((count, row) => count + row.quantity, 0)} món</Copy>
          <Copy>{order.items.map((row) => row.productId?.name ?? "Món đã đặt").join(", ")}</Copy>
          {order.paymentMethod !== "COD" && <Copy variant="small" tone="muted">{paymentStates[order.paymentStatus]}</Copy>}
          <View style={styles.row}><Copy variant="heading" tone="primary">{money(order.totalAmount)}</Copy>
            <Button label={order.orderStatus === "Processing" || order.orderStatus === "Shipped" ? "Theo dõi đơn" : "Xem chi tiết"}
              icon="chevron-right" mode="secondary" onPress={() => router.push({ pathname: "/orders/[orderId]", params: { orderId: order._id } })} />
          </View>
          <Chips>
            {canCancelOrder(order) && <Button label="Hủy đơn" mode="ghost" busy={actions.busy === `cancel:${order._id}`} disabled={!!actions.busy} onPress={() => actions.cancel(order._id)} />}
            {canPayOrder(order) && <Button label="Thanh toán ngay" busy={actions.busy === `pay:${order._id}`} disabled={!!actions.busy} onPress={() => actions.pay(order._id)} />}
            {order.orderStatus === "Delivered" && <>
              <Button label={order.hasReviewed ? "Xem đánh giá" : "Đánh giá"} mode="secondary"
                onPress={() => router.push({ pathname: order.hasReviewed ? "/orders/[orderId]/reviews" : "/orders/[orderId]/review", params: { orderId: order._id } })} />
              <Button label="Đặt lại món" mode="secondary" busy={actions.busy === `reorder:${order._id}`} disabled={!!actions.busy} onPress={() => actions.reorder(order)} />
            </>}
          </Chips>
        </Panel>)}
      {(orders.data?.totalPages ?? 0) > 1 && <View style={styles.row}>
        <Button label="Trang trước" mode="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
        <Copy>{page}/{orders.data?.totalPages}</Copy>
        <Button label="Trang sau" mode="secondary" disabled={page >= (orders.data?.totalPages ?? 1)} onPress={() => setPage(page + 1)} />
      </View>}
    </>}
  </Screen>;
};

export default Orders;
