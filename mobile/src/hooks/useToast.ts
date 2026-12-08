import { useCallback } from "react";
import { useToastStore } from "@/stores/useToastStore";

export const useToast = () => {
  const toasts = useToastStore((state) => state.toasts);
  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      useToastStore.getState().showToast(message, type);
    },
    []
  );
  const dismissToast = useCallback((id: string) => {
    useToastStore.getState().dismissToast(id);
  }, []);
  return { toasts, showToast, dismissToast };
};
