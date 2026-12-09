import { router, usePathname } from "expo-router";
import { useRef, useState } from "react";
import { errorMessage } from "@/services/client";
import { useCustomerStore } from "@/stores/useCustomerStore";
import { useToastStore } from "@/stores/useToastStore";
import type { Product } from "@/types/customer";

export const useAddProduct = (returnTo?: string) => {
  const pathname = usePathname();
  const user = useCustomerStore((state) => state.user);
  const ready = useCustomerStore((state) => state.ready);
  const addItem = useCustomerStore((state) => state.addItem);
  const showToast = useToastStore((state) => state.showToast);
  const lock = useRef(false);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);

  const add = async (product: Product, quantity = 1) => {
    if (lock.current || !ready) return;
    if (!user) {
      router.push({ pathname: "/signin", params: { next: returnTo ?? pathname, back: "1" } });
      return;
    }
    lock.current = true;
    setBusy(product._id);
    setFeedback("");
    setFailed(false);
    try {
      await addItem(product._id, quantity);
      const message = `Đã thêm ${product.name} vào giỏ`;
      setFeedback(message);
      showToast(message, "success");
    } catch (error) {
      setFailed(true);
      const message = errorMessage(error);
      setFeedback(message);
      showToast(message, "error");
    } finally {
      lock.current = false;
      setBusy("");
    }
  };

  return { add, busy, feedback, failed };
};
