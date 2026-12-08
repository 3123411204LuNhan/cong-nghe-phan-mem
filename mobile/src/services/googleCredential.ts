import { NativeModules, TurboModuleRegistry } from "react-native";

export const googleCredential = async () => {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) throw new Error("Đăng nhập Google chưa được cấu hình.");
  const native = NativeModules.RNGoogleSignin ?? TurboModuleRegistry.get("RNGoogleSignin");
  if (!native) throw new Error("Đăng nhập Google cần bản development build hoặc bản cài đặt của ứng dụng.");
  const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({ webClientId, iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  if (!isSuccessResponse(result)) return null;
  if (!result.data.idToken) throw new Error("Google chưa trả thông tin xác thực. Vui lòng thử lại.");
  return result.data.idToken;
};
