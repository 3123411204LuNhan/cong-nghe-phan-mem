import { router, usePathname } from "expo-router";
import { useRef, useState } from "react";
import { errorMessage } from "@/services/client";
import { customerService } from "@/services/customerService";
import { useCustomerStore } from "@/stores/useCustomerStore";
import type { Product } from "@/types/customer";

export const useAddProduct = () => {
  const pathname = usePathname();
  const user = useCustomerStore((state) => state.user);
  const ready = useCustomerStore((state) => state.ready);
  const loadCart = useCustomerStore((state) => state.loadCart);
  const lock = useRef(false);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);

  const add = async (product: Product, quantity = 1) => {
    if (lock.current || !ready) return;
    if (!user) {
      router.push({ pathname: "/signin", params: { next: pathname } });
      return;
    }
    lock.current = true;
    setBusy(product._id);
    setFeedback("");
    setFailed(false);
    try {
      await customerService.add(product._id, quantity);
      setFeedback(`Đã thêm ${product.name} vào giỏ`);
      try { await loadCart(); } catch (error) { console.error("Tải giỏ hàng", error); }
    } catch (error) {
      setFailed(true);
      setFeedback(errorMessage(error));
    } finally {
      lock.current = false;
      setBusy("");
    }
  };

  return { add, busy, feedback, failed };
};
