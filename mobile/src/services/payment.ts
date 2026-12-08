import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

export const openPayment = async (url: string) => {
  const destination = new URL(url);
  if (destination.protocol !== "https:") throw new Error("Đường dẫn thanh toán không hợp lệ.");
  if (Platform.OS === "web") {
    window.location.assign(destination.href);
    return;
  }
  await WebBrowser.openBrowserAsync(destination.href);
};
