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
