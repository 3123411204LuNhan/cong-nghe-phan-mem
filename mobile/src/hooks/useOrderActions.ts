import { router } from "expo-router";
import { confirmAction } from "@/components/customer/confirm";
import { useAction } from "@/hooks/useAction";
import { useToast } from "@/hooks/useToast";
import { cartService } from "@/services/cartService";
import { orderService } from "@/services/orderService";
import { openPayment } from "@/services/payment";
import { useCustomerStore } from "@/stores/useCustomerStore";
import type { Order } from "@/types/customer";

export const useOrderActions = (reload: () => void) => {
  const { busy, error, run } = useAction();
  const { showToast } = useToast();
  const loadCart = useCustomerStore((state) => state.loadCart);

  const cancel = (orderId: string) => confirmAction("Bạn có muốn hủy đơn hàng này?", () => {
    void run(`cancel:${orderId}`, async () => {
      await orderService.cancel(orderId);
      reload();
      showToast("Đã hủy đơn hàng.", "success");
    });
  });

  const pay = (orderId: string) => void run(`pay:${orderId}`, async () => {
    await openPayment(await orderService.retryPayment(orderId));
    reload();
  });

  const reorder = (order: Order) => void run(`reorder:${order._id}`, async () => {
    let added = 0;
    for (const item of order.items) {
      if (!item.productId?._id) continue;
      try {
        await cartService.add(item.productId._id, item.quantity);
        added += 1;
      } catch (failure) {
        console.error("Thêm lại món", failure);
      }
    }
    if (!added) throw new Error("Các món trong đơn hiện chưa thể đặt lại.");
    void loadCart(true).catch((failure: unknown) => console.error("Tải giỏ hàng", failure));
    const complete = added === order.items.length;
    router.navigate("/cart");
    showToast(complete ? "Đã thêm các món vào giỏ." : `Đã thêm ${added}/${order.items.length} món còn khả dụng vào giỏ.`, complete ? "success" : "error");
  });

  return { busy, error, cancel, pay, reorder };
};
