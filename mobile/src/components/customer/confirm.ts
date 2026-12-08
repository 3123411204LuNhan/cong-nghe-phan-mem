import { Alert, Platform } from "react-native";

export const confirmAction = (title: string, action: () => void) => {
  if (Platform.OS === "web") {
    if (window.confirm(title)) action();
    return;
  }
  Alert.alert(title, undefined, [
    { text: "Quay lại", style: "cancel" },
    { text: "Xác nhận", style: "destructive", onPress: action },
  ]);
};
