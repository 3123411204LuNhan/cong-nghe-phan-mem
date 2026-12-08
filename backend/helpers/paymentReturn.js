export const paymentClient = (req) => {
  if (req.get("X-Client-Platform") === "mobile") return "mobile";
  if (process.env.MOBILE_WEB_URL && req.get("Origin") === process.env.MOBILE_WEB_URL) return "mobile-web";
  return "web";
};

export const paymentReturn = (order, client = "web") => {
  const id = order._id.toString();
  if (client === "mobile" && process.env.SERVER_URL?.startsWith("https://")) {
    return new URL(`/api/v1/order/mobile-return/${id}`, process.env.SERVER_URL).href;
  }
  const base = client === "mobile-web" ? process.env.MOBILE_WEB_URL : process.env.CLIENT_URL;
  return new URL(`/order-success/${id}`, base).href;
};
