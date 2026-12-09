import type { Order } from "@/types/customer";

export const paymentNames = { COD: "Tiền mặt khi nhận hàng", VNPAY: "VNPAY", MOMO: "MoMo" };

export const orderStates = {
  Pending: "Chờ xác nhận",
  Processing: "Đang chuẩn bị",
  Shipped: "Đang giao",
  Delivered: "Đã giao",
  Cancelled: "Đã hủy",
};

export const paymentStates = {
  Pending: "Chờ thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán thất bại",
  Refunded: "Đã hoàn tiền",
};
export const canPayOrder = (order: Order) =>
  order.paymentMethod !== "COD" && order.orderStatus !== "Cancelled" &&
  ["Pending", "Failed"].includes(order.paymentStatus);

export const canCancelOrder = (order: Order) =>
  order.orderStatus === "Pending" && order.paymentStatus !== "Paid";

