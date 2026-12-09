import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { confirmAction } from "@/components/customer/confirm";
import { CheckoutPromotions } from "@/components/customer/checkoutPromotions";
import { Button, Copy, Loading, money, Notice, Panel, Photo, Row, Screen, SignInRequired, styles } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useCheckoutPromotions } from "@/hooks/useCheckoutPromotions";
import { useRequest } from "@/hooks/useRequest";
import { useCustomerStore } from "@/stores/useCustomerStore";

const Cart = () => {
  const { ready, user, cart, loadCart, updateQuantity, removeItem, clearCart } = useCustomerStore();
  const { voucher } = useLocalSearchParams<{ voucher?: string }>();
  const response = useRequest(useCallback(() => user ? loadCart() : Promise.resolve(), [user, loadCart]));
  const { busy, error, run } = useAction();
  const items = cart?.items ?? [];
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const promotions = useCheckoutPromotions(subtotal, voucher);
  const shipping = subtotal > 0 ? 30000 : 0;
  const invalid = items.some((item) => !item.productId || item.productId.deleted || item.productId.status !== "active" || item.quantity > item.productId.stock);

  useFocusEffect(useCallback(() => {
    if (user) void loadCart().catch((failure: unknown) => console.error("Tải giỏ hàng", failure));
  }, [user, loadCart]));

  return <Screen tab footer={!!user && items.length > 0 && <>
    <Row label="Tổng dự kiến" value={money(subtotal + shipping - promotions.discount)} strong />
    <Button label="Tiếp tục đặt hàng" icon="arrow-right" disabled={invalid || !!busy || response.loading || !!response.error || promotions.request.loading}
      onPress={() => router.push({ pathname: "/checkout", params: { voucher } })} />
  </>}>
    <Copy variant="title">Giỏ hàng</Copy>
    {!ready ? <Loading /> : !user ? <SignInRequired next="/cart" />
      : response.loading && !cart ? <Loading /> : response.error ? <Notice title="Không tải được giỏ hàng" text={response.error} action="Thử lại" onPress={response.reload} />
      : items.length === 0 ? <Notice title="Giỏ hàng còn trống" text="Khám phá thực đơn và thêm món bạn muốn thưởng thức." icon="shopping-outline" action="Xem thực đơn" onPress={() => router.navigate("/products")} />
      : <>
        {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
        {invalid && <Copy tone="primary">Một số món đã thay đổi. Hãy điều chỉnh số lượng hoặc xóa món trước khi đặt.</Copy>}
        {items.map((item, index) => {
          const product = item.productId;
          const id = product?._id;
          const available = id && !product.deleted && product.status === "active";
          return <Panel key={item._id ?? id ?? String(index)}>
            <View style={cartStyles.item}>
              <View style={cartStyles.thumb}><Photo source={product?.images?.[0]} ratio={1} /></View>
              <View style={styles.flex}>
                <Copy variant="label">{product?.name ?? "Món không còn trong thực đơn"}</Copy>
                <Copy tone="primary" variant="label">{money(item.price * item.quantity)}</Copy>
                {(!available || item.quantity > product.stock) && <Copy tone="primary" variant="small">Không đủ hàng</Copy>}
              </View>
            </View>
            {!!id && <View style={styles.row}>
              <View style={styles.row}>
                <Button label="Giảm số lượng" mode="secondary" icon="minus" iconOnly disabled={!!busy || item.quantity <= 1 || !available}
                  onPress={() => void run(id, () => updateQuantity(id, item.quantity - 1))} />
                <Copy accessibilityLiveRegion="polite">{item.quantity}</Copy>
                <Button label="Tăng số lượng" mode="secondary" icon="plus" iconOnly disabled={!!busy || !available || item.quantity >= product.stock}
                  onPress={() => void run(id, () => updateQuantity(id, item.quantity + 1))} />
              </View>
              <Button label="Xóa món" mode="ghost" disabled={!!busy} onPress={() => confirmAction("Xóa món khỏi giỏ hàng?", () => {
                void run(id, () => removeItem(id));
              })} />
            </View>}
          </Panel>;
        })}
        <CheckoutPromotions promotions={promotions} requestedCode={voucher} disabled={!!busy} />
        <Panel>
          <Row label="Tạm tính" value={money(subtotal)} />
          <Row label="Phí giao hàng" value={money(shipping)} />
          <Row label="Giảm giá" value={money(promotions.discount)} />
        </Panel>
        <Button label="Xóa giỏ hàng" mode="ghost" disabled={!!busy} busy={busy === "clear"} onPress={() => confirmAction("Xóa toàn bộ món trong giỏ?", () => {
          void run("clear", async () => {
            await clearCart();
            router.setParams({ voucher: "" });
          });
        })} />
      </>}
  </Screen>;
};

const cartStyles = StyleSheet.create({
  item: { flexDirection: "row", gap: 12, alignItems: "center" },
  thumb: { width: 64, borderRadius: 10, overflow: "hidden" },
});
export default Cart;
