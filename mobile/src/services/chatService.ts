import { io } from "socket.io-client";
import { getAccessToken, refreshAccess, socketUrl } from "./client";

export const chatService = {
  connect: async (guest?: { name: string; phone: string }) => {
    const token = guest ? undefined : getAccessToken() ?? await refreshAccess();
    return io(socketUrl, {
      autoConnect: false,
      auth: token ? { token } : undefined,
      query: guest ? { guestName: guest.name, guestPhone: guest.phone } : undefined,
      transports: ["websocket", "polling"],
    });
  },
};
