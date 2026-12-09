import { api } from "./client";

export const authService = {
  signIn: async (phone: string, password: string) =>
    (
      await api.post<{ accessToken: string; refreshToken?: string }>(
        "/auth/signin",
        { phone, password },
      )
    ).data,
  google: async (credential: string) =>
    (
      await api.post<{ accessToken: string; refreshToken?: string }>(
        "/auth/google",
        { credential },
      )
    ).data,
  signUp: async (data: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    password: string;
  }) => api.post("/auth/signup", data),
  forgotPassword: async (email: string) => api.post("/auth/forgot-password", { email }),
  verifyOtp: async (email: string, otp: string) =>
    (await api.post<{ resetToken: string }>("/auth/verify-otp", { email, otp }))
      .data.resetToken,
  resetPassword: async (
    resetToken: string,
    newPassword: string,
    confirmPassword: string,
  ) =>
    api.post("/auth/reset-password", {
      resetToken,
      newPassword,
      confirmPassword,
    }),
};
