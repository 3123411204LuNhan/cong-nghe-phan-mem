import Order from "../models/order.model.js";
import Customer from "../models/customer.model.js";
import Staff from "../models/staff.model.js";

// Doanh thu theo Nhân viên (2024 - 2026)
export const calculateRevenueByStaff = async () => {
  const years = [2024, 2025, 2026];
  const staffList = await Staff.find({})
    .populate({ path: "userId", select: "displayName" })
    .lean();

  const result = [];

  for (const staff of staffList) {
    const staffData = {
      staffId: staff._id.toString(),
      staffName: staff.userId?.displayName || "Nhân viên",
      years: {},
    };

    for (const year of years) {
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

      const orders = await Order.find({
        updatedBy: staff._id,
        paymentStatus: "Paid",
        createdAt: { $gte: startOfYear, $lte: endOfYear },
      })
        .select("totalAmount")
        .lean();

      staffData.years[year] = orders.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );
    }

    result.push(staffData);
  }

  return result;
};

// Top 10 Khách hàng theo Năm (2024 - 2026)
export const calculateRevenueByCustomerYear = async () => {
  const years = [2024, 2025, 2026];

  const topCustomersAgg = await Order.aggregate([
    {
      $match: {
        orderStatus: "Delivered",
        paymentStatus: "Paid",
      },
    },
    {
      $group: {
        _id: "$customerId",
        totalSpent: { $sum: "$totalAmount" },
      },
    },
    { $sort: { totalSpent: -1 } },
    { $limit: 10 },
  ]);

  const topCustomerIds = topCustomersAgg.map((item) => item._id);
  const customersDetails = await Customer.find({
    _id: { $in: topCustomerIds },
  })
    .populate("userId", "displayName")
    .select("userId")
    .lean();

  const customerMap = {};
  customersDetails.forEach((customer) => {
    customerMap[customer._id.toString()] =
      customer.userId?.displayName || "Khách hàng";
  });

  const result = [];

  for (const customer of topCustomersAgg) {
    const customerData = {
      customerId: customer._id.toString(),
      customerName:
        customerMap[customer._id.toString()] || "Khách hàng không xác định",
      years: {},
    };

    for (const year of years) {
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

      const orders = await Order.find({
        customerId: customer._id,
        orderStatus: "Delivered",
        paymentStatus: "Paid",
        createdAt: { $gte: startOfYear, $lte: endOfYear },
      })
        .select("totalAmount")
        .lean();

      customerData.years[year] = orders.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );
    }

    result.push(customerData);
  }

  return result;
};

// Top 10 Khách hàng theo 4 Quý của 1 năm
export const calculateRevenueByCustomerQuarter = async (year) => {
  const quarters = [
    { label: "Q1", months: [0, 1, 2] },
    { label: "Q2", months: [3, 4, 5] },
    { label: "Q3", months: [6, 7, 8] },
    { label: "Q4", months: [9, 10, 11] },
  ];

  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

  const topCustomersAgg = await Order.aggregate([
    {
      $match: {
        orderStatus: "Delivered",
        paymentStatus: "Paid",
        createdAt: { $gte: startOfYear, $lte: endOfYear },
      },
    },
    {
      $group: {
        _id: "$customerId",
        totalSpent: { $sum: "$totalAmount" },
      },
    },
    { $sort: { totalSpent: -1 } },
    { $limit: 10 },
  ]);

  const topCustomerIds = topCustomersAgg.map((item) => item._id);
  const customersDetails = await Customer.find({
    _id: { $in: topCustomerIds },
  })
    .populate("userId", "displayName")
    .select("userId")
    .lean();

  const customerMap = {};
  customersDetails.forEach((customer) => {
    customerMap[customer._id.toString()] =
      customer.userId?.displayName || "Khách hàng";
  });

  const result = [];

  for (const customer of topCustomersAgg) {
    const customerData = {
      customerId: customer._id.toString(),
      customerName:
        customerMap[customer._id.toString()] || "Khách hàng không xác định",
      quarters: {},
    };

    for (const quarter of quarters) {
      const startOfQuarter = new Date(year, quarter.months[0], 1);
      const endOfQuarter = new Date(
        year,
        quarter.months[2] + 1,
        0,
        23,
        59,
        59,
        999,
      );

      const orders = await Order.find({
        customerId: customer._id,
        orderStatus: "Delivered",
        paymentStatus: "Paid",
        createdAt: { $gte: startOfQuarter, $lte: endOfQuarter },
      })
        .select("totalAmount")
        .lean();

      customerData.quarters[quarter.label] = orders.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );
    }

    result.push(customerData);
  }

  return result;
};
