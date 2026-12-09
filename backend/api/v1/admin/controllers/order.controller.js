import Order from "../../../../models/order.model.js";
import Product from "../../../../models/product.model.js";
import logger from "../../../../config/logger.js";

const ALLOWED_ADVANCED_FIELDS = {
  totalAmount: "number",
  discountAmount: "number",
  shippingFee: "number",
  orderStatus: "string",
  paymentStatus: "string",
  paymentMethod: "string",
  "shippingAddress.recipient": "string",
  "shippingAddress.phone": "string",
  "shippingAddress.address": "string",
  createdAt: "date",
};

const escapeRegex = (str) =>
  String(str)
    .normalize("NFC")
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildAdvancedCondition = (condition) => {
  if (!condition || typeof condition !== "object") return null;

  const { field, operator, value } = condition;
  const fieldType = ALLOWED_ADVANCED_FIELDS[field];
  if (!fieldType || value === undefined || value === null) return null;

  if (fieldType === "number") {
    if (String(value).trim() === "") return null;
    const num = Number(value);
    if (Number.isNaN(num)) return null;

    switch (operator) {
      case "eq":
        return { [field]: num };
      case "ne":
        return { [field]: { $ne: num } };
      case "gt":
        return { [field]: { $gt: num } };
      case "gte":
        return { [field]: { $gte: num } };
      case "lt":
        return { [field]: { $lt: num } };
      case "lte":
        return { [field]: { $lte: num } };
      default:
        return null;
    }
  }

  if (fieldType === "date") {
    if (!String(value).trim()) return null;
    const start = new Date(value);
    if (Number.isNaN(start.getTime())) return null;
    start.setHours(0, 0, 0, 0);

    const end = new Date(value);
    end.setHours(23, 59, 59, 999);

    switch (operator) {
      case "eq":
        return { [field]: { $gte: start, $lte: end } };
      case "ne":
        return {
          $or: [{ [field]: { $lt: start } }, { [field]: { $gt: end } }],
        };
      case "gt":
        return { [field]: { $gt: end } };
      case "gte":
        return { [field]: { $gte: start } };
      case "lt":
        return { [field]: { $lt: start } };
      case "lte":
        return { [field]: { $lte: end } };
      default:
        return null;
    }
  }

  const strVal = String(value).trim().normalize("NFC");
  if (!strVal) return null;

  switch (operator) {
    case "eq":
      return { [field]: strVal };
    case "ne":
      return { [field]: { $ne: strVal } };
    case "contains":
      return { [field]: new RegExp(escapeRegex(strVal), "i") };
    default:
      return null;
  }
};

// [GET] /api/v1/admin/order
export const list = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const baseConditions = [];

    if (req.query.orderStatus) {
      baseConditions.push({ orderStatus: req.query.orderStatus });
    }

    if (req.query.paymentStatus) {
      baseConditions.push({ paymentStatus: req.query.paymentStatus });
    }

    if (req.query.startDate || req.query.endDate) {
      const createdAtFilter = {};
      if (req.query.startDate) {
        createdAtFilter.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const endDate = new Date(req.query.endDate);
        endDate.setHours(23, 59, 59, 999);
        createdAtFilter.$lte = endDate;
      }
      baseConditions.push({ createdAt: createdAtFilter });
    }

    if (req.query.search) {
      const sanitizedSearch = escapeRegex(req.query.search);
      const searchRegex = new RegExp(sanitizedSearch, "i");

      baseConditions.push({
        $or: [
          {
            $expr: {
              $regexMatch: {
                input: { $toString: "$_id" },
                regex: sanitizedSearch,
                options: "i",
              },
            },
          },
          { "shippingAddress.recipient": searchRegex },
          { "shippingAddress.phone": searchRegex },
        ],
      });
    }

    // Tìm kiếm nâng cao kết hợp AND / OR
    if (req.query.advancedConditions) {
      try {
        const parsedConditions = JSON.parse(
          String(req.query.advancedConditions),
        );
        if (Array.isArray(parsedConditions)) {
          const advQueries = parsedConditions
            .map(buildAdvancedCondition)
            .filter(Boolean);

          if (advQueries.length > 0) {
            const logicOperator =
              req.query.advancedLogic === "OR" ? "$or" : "$and";
            baseConditions.push({ [logicOperator]: advQueries });
          }
        }
      } catch {
        return res.status(400).json({
          message: "Dữ liệu bộ lọc nâng cao không hợp lệ",
        });
      }
    }

    const filter = baseConditions.length > 0 ? { $and: baseConditions } : {};

    const [data, totalItems] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "customerId",
          select: "userId address",
          populate: {
            path: "userId",
            select: "displayName email phone",
          },
        })
        .populate({
          path: "updatedBy",
          select: "userId",
          populate: {
            path: "userId",
            select: "displayName",
          },
        }),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      message: "Lấy danh sách đơn hàng thành công",
      data: data,
      totalItems: totalItems,
      totalPages: Math.ceil(totalItems / limit),
    });
  } catch (error) {
    logger.logError("Lỗi khi lấy danh sách đơn hàng (admin)", error, {
      adminId: req.user?._id,
      endpoint: req.originalUrl,
    });
    res.status(500).json({
      message: "Lỗi hệ thống",
    });
  }
};

// [GET] /api/v1/admin/order/detail/:orderId
export const detail = async (req, res) => {
  try {
    const orderId = req.params.orderId;

    const order = await Order.findOne({ _id: orderId })
      .populate({
        path: "customerId",
        select: "userId address",
        populate: {
          path: "userId",
          select: "displayName email phone avatarUrl",
        },
      })
      .populate("items.productId", "name images price")
      .populate({
        path: "orderPromotionId",
        populate: {
          path: "promotionId",
          select: "title code discountType discountValue",
        },
      })
      .populate({
        path: "customerVoucherId",
        populate: {
          path: "promotionId",
          select: "title code discountType discountValue",
        },
      })
      .populate({
        path: "updatedBy",
        select: "userId",
        populate: {
          path: "userId",
          select: "displayName",
        },
      });

    if (!order) {
      return res.status(404).json({
        message: "Đơn hàng không tồn tại",
      });
    }

    res.status(200).json({
      message: "Lấy chi tiết đơn hàng thành công",
      data: order,
    });
  } catch (error) {
    logger.logError("Lỗi khi lấy chi tiết đơn hàng (admin)", error, {
      adminId: req.user?._id,
      orderId: req.params?.orderId,
      endpoint: req.originalUrl,
    });
    res.status(500).json({
      message: "Lỗi hệ thống",
    });
  }
};

// [PATCH] /api/v1/admin/order/update/:orderId
export const updateStatus = async (req, res) => {
  try {
    const orderId = req.params.orderId;
    const { orderStatus, paymentStatus } = req.body;

    if (!orderStatus && !paymentStatus) {
      return res.status(400).json({
        message: "Không có dữ liệu để cập nhật",
      });
    }

    if (
      paymentStatus &&
      !["Pending", "Paid", "Failed", "Refunded"].includes(paymentStatus)
    ) {
      return res.status(400).json({
        message: "Trạng thái thanh toán không hợp lệ",
      });
    }

    const existedOrder = await Order.findOne({ _id: orderId });
    if (!existedOrder) {
      return res.status(404).json({
        message: "Đơn hàng không tồn tại",
      });
    }

    if (
      existedOrder.orderStatus == "Delivered" ||
      existedOrder.orderStatus == "Cancelled"
    ) {
      return res.status(409).json({
        message: `Không thể cập nhật đơn hàng đã ${existedOrder.orderStatus == "Delivered" ? "giao thành công" : "hủy"}`,
      });
    }

    const validTransitions = {
      Pending: ["Processing", "Cancelled"],
      Processing: ["Shipped", "Cancelled"],
      Shipped: ["Delivered"],
    };

    if (orderStatus && orderStatus != existedOrder.orderStatus) {
      const allowedStatuses = validTransitions[existedOrder.orderStatus];
      if (!allowedStatuses || !allowedStatuses.includes(orderStatus)) {
        return res.status(409).json({
          message: `Không thể chuyển từ trạng thái ${existedOrder.orderStatus} sang ${orderStatus}`,
        });
      }
    }

    const updatePayload = {
      updatedBy: req.staffId || null,
    };

    if (orderStatus) {
      updatePayload.orderStatus = orderStatus;
    }

    if (paymentStatus) {
      updatePayload.paymentStatus = paymentStatus;
    }

    if (
      orderStatus === "Delivered" &&
      existedOrder.paymentMethod === "COD" &&
      existedOrder.paymentStatus === "Pending"
    ) {
      updatePayload.paymentStatus = "Paid";
    }

    const updateFilter = {
      _id: orderId,
      orderStatus: existedOrder.orderStatus,
      paymentStatus: existedOrder.paymentStatus,
    };

    const result = await Order.updateOne(updateFilter, updatePayload);
    if (!result.matchedCount) {
      return res
        .status(409)
        .json({ message: "Đơn hàng vừa được cập nhật. Vui lòng tải lại" });
    }
    if (orderStatus === "Cancelled") {
      for (const item of existedOrder.items) {
        await Product.updateOne(
          { _id: item.productId, deleted: false },
          { $inc: { stock: item.quantity } },
        );
      }
    }

    const updatedOrder = await Order.findOne({ _id: orderId })
      .populate({
        path: "customerId",
        select: "userId address",
        populate: {
          path: "userId",
          select: "displayName email",
        },
      })
      .populate("items.productId", "name images price");

    res.status(200).json({
      message: "Cập nhật trạng thái đơn hàng thành công",
      data: updatedOrder,
    });
  } catch (error) {
    logger.logError("Lỗi khi cập nhật trạng thái đơn hàng (admin)", error, {
      adminId: req.user?._id,
      orderId: req.params?.orderId,
      orderStatus: req.body?.orderStatus,
      paymentStatus: req.body?.paymentStatus,
      endpoint: req.originalUrl,
    });
    res.status(500).json({
      message: "Lỗi hệ thống",
    });
  }
};
