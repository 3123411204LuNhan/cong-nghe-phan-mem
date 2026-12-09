import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { phonePattern } from "@/components/customer/authForm";
import { CheckoutPromotions } from "@/components/customer/checkoutPromotions";
import { Button, Chip, Chips, Copy, Field, Loading, money, Notice, Panel, Row, Screen, SignInRequired } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useCheckoutPromotions } from "@/hooks/useCheckoutPromotions";
import { useRequest } from "@/hooks/useRequest";
import { orderService } from "@/services/orderService";
import { promotionService } from "@/services/promotionService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";
import { usePromotionStore } from "@/stores/usePromotionStore";
import type { Order } from "@/types/customer";
import { paymentNames } from "@/components/customer/orderPresentation";
const methods: Order["paymentMethod"][] = ["COD", "VNPAY", "MOMO"];

const Checkout = () => {
  const { user, ready, cart, loadCart } = useCustomerStore();
  const { voucher } = useLocalSearchParams<{ voucher?: string }>();
  const cartRequest = useRequest(useCallback(() => user ? loadCart() : Promise.resolve(), [user, loadCart]));
  const [addressDraft, setAddress] = useState<Partial<{ recipient: string; phone: string; address: string }>>({});
  const address = {
    recipient: addressDraft.recipient ?? user?.displayName ?? "",
    phone: addressDraft.phone ?? (user?.phone && phonePattern.test(user.phone) ? user.phone : ""),
    address: addressDraft.address ?? user?.address ?? "",
  };
  const [issues, setIssues] = useState<Partial<typeof address>>({});
  const [method, setMethod] = useState<Order["paymentMethod"]>("COD");
  const [estimate, setEstimate] = useState<{ key: string; value: number }>();
  const { error, busy, run } = useAction();
  const rows = cart?.items ?? [];
  const subtotal = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const shipping = subtotal ? 30000 : 0;
  const promotions = useCheckoutPromotions(subtotal, voucher);
  const { orderPromotionId, customerVoucherId } = promotions;
  const estimateKey = `${subtotal}:${orderPromotionId ?? ""}:${customerVoucherId ?? ""}`;
  const discount = estimate?.key === estimateKey ? estimate.value : promotions.discount;
  const [placed, setPlaced] = useState<string>();

  const set = (key: keyof typeof address) => (value: string) => {
    setAddress((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };

  const submit = () => {
    const shippingAddress = { recipient: address.recipient.trim(), phone: address.phone.trim(), address: address.address.trim() };
    const validation: typeof issues = {};
    if (shippingAddress.recipient.length < 2) validation.recipient = "Nhập ít nhất 2 ký tự.";
    if (!phonePattern.test(shippingAddress.phone)) validation.phone = "Nhập số điện thoại Việt Nam gồm 10 chữ số.";
    if (shippingAddress.address.length < 10) validation.address = "Nhập địa chỉ giao hàng đầy đủ.";
    setIssues(validation);
    if (Object.keys(validation).length) return;

    void run("order", async () => {
      if (placed || !rows.length || rows.some((row) => !row.productId || row.productId.deleted || row.productId.status !== "active" || row.quantity > row.productId.stock)) {
        throw new Error("Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi đặt.");
      }
      if (orderPromotionId || customerVoucherId) {
        const quote = await promotionService.calculate(subtotal, orderPromotionId, customerVoucherId);
        if (quote.discountAmount !== discount) {
          setEstimate({ key: estimateKey, value: quote.discountAmount });
          throw new Error("Giá trị ưu đãi đã thay đổi. Kiểm tra tổng tiền rồi đặt lại.");
        }
      }
      const result = await orderService.create({
        orderPromotionId, customerVoucherId, shippingAddress, paymentMethod: method,
        items: rows.flatMap((row) => row.productId ? [{ productId: row.productId._id, quantity: row.quantity }] : []),
      });
      const orderId = result.data._id;
      setPlaced(orderId);
      usePromotionStore.getState().reset();
      useCustomerStore.setState({ cart: null });
      void loadCart(true).catch((failure: unknown) => console.error("Đồng bộ giỏ hàng", failure));
      router.replace({ pathname: "/order-success/[orderId]", params: { orderId } });
      if (result.paymentUrl) {
        try { await openPayment(result.paymentUrl); }
        catch (failure) { console.error("Mở cổng thanh toán", failure); }
      }
    });
  };

  return <Screen title="Thanh toán" footer={!!user && rows.length > 0 && !placed && <>
    <Row label="Tổng dự kiến" value={money(subtotal + shipping - discount)} strong />
    <Button label="Đặt hàng" icon="check" onPress={submit} busy={busy === "order"}
      disabled={(!!busy && busy !== "order") || promotions.request.loading || cartRequest.loading || !!cartRequest.error} />
  </>}>
    {!ready ? <Loading /> : !user ? <SignInRequired next="/checkout" />
      : cartRequest.loading && !cart ? <Loading /> : cartRequest.error ? <Notice title="Không xác nhận được giỏ hàng" text={cartRequest.error} action="Thử lại" onPress={cartRequest.reload} />
      : placed ? <Notice title="Đơn hàng đã được tạo" action="Xem đơn hàng" onPress={() => router.replace({ pathname: "/orders/[orderId]", params: { orderId: placed } })} />
      : !rows.length ? <Notice title="Giỏ hàng còn trống" action="Xem thực đơn" onPress={() => router.replace("/products")} /> : <>
      <Panel>
        <Copy variant="heading">Thông tin nhận hàng</Copy>
        {Object.keys(issues).length > 1 && <Copy tone="primary" accessibilityLiveRegion="assertive">Kiểm tra các trường được đánh dấu bên dưới.</Copy>}
        <Field label="Người nhận *" autoComplete="name" value={address.recipient} onChangeText={set("recipient")} error={issues.recipient} />
        <Field label="Số điện thoại *" keyboardType="phone-pad" autoComplete="tel" value={address.phone} onChangeText={set("phone")} error={issues.phone} />
        <Field label="Địa chỉ giao hàng *" multiline autoComplete="street-address" value={address.address} onChangeText={set("address")} error={issues.address} />
      </Panel>
      {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
      <CheckoutPromotions promotions={promotions} requestedCode={voucher} disabled={!!busy} />
      <Panel>
        <Copy variant="heading">Phương thức thanh toán</Copy>
        <Chips>{methods.map((value) => <Chip key={value} title={paymentNames[value]} selected={method === value} onPress={() => setMethod(value)} />)}</Chips>
      </Panel>
      <Panel>
        <Copy variant="heading">Tóm tắt đơn hàng</Copy>
        {rows.map((row, i) => <Row key={row._id ?? String(i)} label={`${row.quantity} × ${row.productId?.name ?? "Món không còn bán"}`} value={money(row.price * row.quantity)} />)}
        <Row label="Tiền món" value={money(subtotal)} />
        <Row label="Phí giao hàng" value={money(shipping)} />
        <Row label="Giảm giá" value={money(discount)} />
      </Panel>
    </>}
  </Screen>;
};

export default Checkout;
