import { create, isAxiosError } from "axios";
import Constants from "expo-constants";
import { isDevice } from "expo-device";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { resolveConnection } from "./connection";

export const { apiUrl, socketUrl, webUrl } = resolveConnection({
  api: process.env.EXPO_PUBLIC_API_URL,
  socket: process.env.EXPO_PUBLIC_SOCKET_URL,
  web: process.env.EXPO_PUBLIC_WEB_URL,
  platform: Platform.OS,
  device: isDevice,
  development: __DEV__,
  metroAddress: Constants.expoConfig?.hostUri,
  browserHost: Platform.OS === "web" && typeof window !== "undefined" ? window.location?.hostname : undefined,
});
const native = Platform.OS !== "web";
const options = {
  baseURL: apiUrl, withCredentials: !native, timeout: 15000,
  headers: native ? { "X-Client-Platform": "mobile" } : undefined,
};
const sessionApi = create(options);
export const api = create(options);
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

const refreshKey = "customer.refreshToken";
export const saveRefreshToken = async (token: string | undefined) => {
  if (!native) return;
  if (!token) throw new Error("Máy chủ chưa cung cấp phiên đăng nhập cho ứng dụng.");
  await SecureStore.setItemAsync(refreshKey, token);
};

const sessionRequest = async (endpoint: "/auth/refresh" | "/auth/signout") => {
  const token = native ? await SecureStore.getItemAsync(refreshKey) : null;
  return sessionApi.post<{ accessToken: string }>(endpoint, {}, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
};

export const endSession = async () => {
  await sessionRequest("/auth/signout");
  if (native) await SecureStore.deleteItemAsync(refreshKey);
};

export const refreshAccess = () => {
  if (!pendingRefresh) {
    const current = epoch;
    pendingRefresh = sessionRequest("/auth/refresh").then(({ data }) => {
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
    if (error.response) return error.response.data?.message ?? "Yêu cầu chưa hoàn tất. Vui lòng thử lại.";
    if (__DEV__) return `Không kết nối được máy chủ tại ${apiUrl}. Kiểm tra backend và kết nối mạng rồi thử lại.`;
    return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  }
  return error instanceof Error ? error.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
};
