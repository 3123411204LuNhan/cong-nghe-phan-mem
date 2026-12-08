import axios, { isAxiosError } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

const host = Constants.expoConfig?.hostUri?.split(":")[0];
export const apiUrl = (process.env.EXPO_PUBLIC_API_URL ||
  `http://${Platform.OS === "web" ? "localhost" : host ?? (Platform.OS === "android" ? "10.0.2.2" : "localhost")}:3000/api/v1`).replace(/\/$/, "");
export const socketUrl = process.env.EXPO_PUBLIC_SOCKET_URL || apiUrl.replace(/\/api\/v1$/, "");

export const webUrl = (process.env.EXPO_PUBLIC_WEB_URL || `http://${host ?? "localhost"}:5173`).replace(/\/$/, "");
const options = {
  baseURL: apiUrl, withCredentials: true, timeout: 15000,
  headers: Platform.OS === "web" ? undefined : { "X-Client-Platform": "mobile" },
};
const sessionApi = axios.create(options);
export const api = axios.create(options);
let accessToken: string | null = null;
let epoch = 0;
let pendingRefresh: Promise<string> | null = null;
let onExpired = () => {};
type SessionRequest = { sessionEpoch?: number; retried?: boolean };

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  epoch += 1;
  accessToken = token;
  pendingRefresh = null;
};
export const onSessionExpired = (listener: () => void) => { onExpired = listener; };

export const refreshAccess = () => {
  if (!pendingRefresh) {
    const current = epoch;
    pendingRefresh = sessionApi.post<{ accessToken: string }>("/auth/refresh").then(({ data }) => {
      if (current !== epoch) throw new Error("Phiên đăng nhập đã thay đổi");
      accessToken = data.accessToken;
      return data.accessToken;
    }).catch((error: unknown) => {
      if (current === epoch && isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
        accessToken = null;
        onExpired();
      }
      throw error;
    }).finally(() => { if (current === epoch) pendingRefresh = null; });
  }
  return pendingRefresh;
};

api.interceptors.request.use((config) => {
  (config as SessionRequest).sessionEpoch = epoch;
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) throw error;
  const config = error.config as (NonNullable<typeof error.config> & SessionRequest) | undefined;
  if (!config || config.sessionEpoch !== epoch || config.retried || !config.headers.get("Authorization") || config.url?.startsWith("/auth/")) throw error;
  config.retried = true;
  if (config.headers.get("Authorization") === `Bearer ${accessToken}`) await refreshAccess();
  if (!accessToken || config.sessionEpoch !== epoch) throw error;
  return api(config);
});

export const errorMessage = (error: unknown) => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? (error.response ? "Yêu cầu chưa hoàn tất. Vui lòng thử lại." : "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  return error instanceof Error ? error.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
};
