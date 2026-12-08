import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { useColors } from "@/components/customer/ui";
import { ToastContainer } from "@/components/customer/ui";
import { useCustomerStore } from "@/stores/useCustomerStore";
import { useToastStore } from "@/stores/useToastStore";

const RootLayout = () => {
  const c = useColors();
  const restore = useCustomerStore((state) => state.restore);
  const { toasts, dismissToast } = useToastStore();
  useEffect(() => { void restore(); }, [restore]);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }} />
      <ToastContainer toasts={toasts} dismissToast={dismissToast} />
    </>
  );
};

export default RootLayout;
