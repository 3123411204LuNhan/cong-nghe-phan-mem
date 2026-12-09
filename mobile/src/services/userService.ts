import { api } from "./client";
import type { User } from "@/types/customer";

export const userService = {
  detail: async () => (await api.get<{ user: User }>("/user/detail")).data.user,
  updateProfile: async (data: {
    displayName: string;
    email: string;
    phone: string;
    address: string;
  }) => api.patch("/user/profile", data),
  changePassword: async (
    currentPassword: string,
    newPassword: string,
    confirmNewPassword: string,
  ) =>
    api.patch("/user/change-password", {
      currentPassword,
      newPassword,
      confirmNewPassword,
    }),
  uploadAvatar: async (data: FormData) =>
    api.patch("/user/uploadAvatar", data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};
