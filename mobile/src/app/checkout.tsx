import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { phonePattern } from "@/components/customer/authForm";
import { Button, Chip, Chips, Copy, Field, Loading, money, Notice, Panel, Row, Screen, SignInRequired } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";
import type { Order } from "@/types/customer";
import { paymentNames } from "@/components/customer/orderPresentation";
import { rankPromotions } from "../../../frontend/src/lib/promotion";
const methods: Order["paymentMethod"][] = ["COD", "VNPAY", "MOMO"];

const Checkout = () => {
  const { user, ready, cart, loadCart } = useCustomerStore();
  const promos = useRequest(useCallback(() => user ? customerService.available() : Promise.resolve(undefined), [user]));
  const cartRequest = useRequest(useCallback(() => user ? loadCart() : Promise.resolve(), [user, loadCart]));
  const [address, setAddress] = useState({ recipient: "", phone: "", address: "" });
  const [issues, setIssues] = useState<Partial<typeof address>>({});
  const [method, setMethod] = useState<Order["paymentMethod"]>("COD");
  const [choices, setChoices] = useState<{ orderPromotionId?: string | null; customerVoucherId?: string | null }>({});
  const [code, setCode] = useState("");
  const [estimate, setEstimate] = useState<{ key: string; value: number }>();
  const { error, busy, run, setError } = useAction();
  const rows = cart?.items ?? [];
  const subtotal = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const shipping = subtotal ? 30000 : 0;
  const orders = rankPromotions(promos.data?.orderPromotions ?? [], subtotal);
  const chosenOrder = choices.orderPromotionId === null ? undefined : orders.find((entry) => entry.eligible && entry.item.orderPromotionId === choices.orderPromotionId) ?? orders.find((entry) => entry.eligible);
  const vouchers = rankPromotions(promos.data?.customerVouchers ?? [], subtotal - (chosenOrder?.actualDiscount ?? 0));
  const chosenVoucher = choices.customerVoucherId === null ? undefined : vouchers.find((entry) => entry.eligible && entry.item.voucherId === choices.customerVoucherId) ?? vouchers.find((entry) => entry.eligible);
  const orderPromotionId = chosenOrder?.item.orderPromotionId;
  const customerVoucherId = chosenVoucher?.item.voucherId;
  const estimateKey = `${subtotal}:${orderPromotionId ?? ""}:${customerVoucherId ?? ""}`;
  const discount = estimate?.key === estimateKey ? estimate.value : (chosenOrder?.actualDiscount ?? 0) + (chosenVoucher?.actualDiscount ?? 0);
  const [placed, setPlaced] = useState<string>();

  useEffect(() => {
    if (user) setAddress({ recipient: user.displayName ?? "", phone: user.phone ?? "", address: user.address ?? "" });
  }, [user]);

  const set = (key: keyof typeof address) => (value: string) => {
    setAddress((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };

  const applyCode = () => {
    const match = [...orders, ...vouchers].find((entry) => entry.item.promotion.code.toUpperCase() === code.trim().toUpperCase() && entry.eligible);
    if (!match) {
      setError("Mã này không áp dụng cho giỏ hàng hiện tại. Kiểm tra mã và điều kiện ưu đãi.");
      return;
    }
    setError("");
    const { orderPromotionId: orderId, voucherId } = match.item;
    setChoices((old) => ({ ...old, ...(orderId ? { orderPromotionId: orderId } : { customerVoucherId: voucherId }) }));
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
        const quote = await customerService.discount(subtotal, orderPromotionId, customerVoucherId);
        if (quote.discountAmount !== discount) {
          setEstimate({ key: estimateKey, value: quote.discountAmount });
          throw new Error("Giá trị ưu đãi đã thay đổi. Kiểm tra tổng tiền rồi đặt lại.");
        }
      }
      const result = await customerService.createOrder({
        orderPromotionId, customerVoucherId, shippingAddress, paymentMethod: method,
        items: rows.flatMap((row) => row.productId ? [{ productId: row.productId._id, quantity: row.quantity }] : []),
      });
      const orderId = result.data._id;
      setPlaced(orderId);
      useCustomerStore.setState({ cart: null });
      void loadCart().catch((failure: unknown) => console.error("Đồng bộ giỏ hàng", failure));
      router.replace({ pathname: method === "COD" ? "/order-success/[orderId]" : "/orders/[orderId]", params: { orderId } });
      if (result.paymentUrl) {
        try { await openPayment(result.paymentUrl); }
        catch (failure) { console.error("Mở cổng thanh toán", failure); }
      }
    });
  };

  return <Screen title="Thanh toán" footer={!!user && rows.length > 0 && !placed && <>
    <Row label="Tổng dự kiến" value={money(subtotal + shipping - discount)} strong />
    <Button label="Đặt hàng" icon="check" onPress={submit} busy={busy === "order"}
      disabled={(!!busy && busy !== "order") || promos.loading || cartRequest.loading || !!cartRequest.error} />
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
      <Panel>
        <Copy variant="heading">Ưu đãi và voucher</Copy>
        {promos.loading ? <Loading /> : promos.error ? <Notice title="Không tải được ưu đãi" text={promos.error} action="Thử lại" onPress={promos.reload} /> : <>
          {[...orders, ...vouchers].map(({ item, eligible, reason, actualDiscount }) => {
            const id = item.orderPromotionId ?? item.voucherId;
            const key = item.type === "orderPromotion" ? "orderPromotionId" : "customerVoucherId";
            const active = id === (key === "orderPromotionId" ? orderPromotionId : customerVoucherId);
            return <View key={id}>
              <Button selected={active} mode="secondary" disabled={!!busy || !eligible}
                label={`${active ? "Bỏ " : "Áp dụng "}${item.promotion.code} · ${item.promotion.title}${eligible ? ` · –${money(actualDiscount)}` : ""}`}
                onPress={() => { setError(""); setChoices({ ...choices, [key]: active ? null : id }); }} />
              {!eligible && <Copy tone="muted" variant="small">{reason}</Copy>}
            </View>;
          })}
          {!promos.data?.orderPromotions.length && !promos.data?.customerVouchers.length && <Copy tone="muted">Hiện chưa có ưu đãi khả dụng.</Copy>}
          <Field label="Mã khuyến mãi" autoCapitalize="characters" value={code} onChangeText={setCode} onSubmitEditing={applyCode} />
          <Button label="Áp dụng mã" mode="secondary" disabled={!code.trim() || !!busy} onPress={applyCode} />
          <Copy tone="green" variant="small" accessibilityLiveRegion="polite">Hóa đơn giảm {money(chosenOrder?.actualDiscount ?? 0)} · Voucher giảm {money(chosenVoucher?.actualDiscount ?? 0)}</Copy>
        </>}
        <Button label="Xem voucher của tôi" mode="ghost" onPress={() => router.push("/vouchers")} />
      </Panel>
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
