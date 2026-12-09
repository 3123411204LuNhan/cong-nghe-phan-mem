import Order from "../models/order.model.js";
import StockReceipt from "../models/stockReceipt.model.js";

// Tính Thu - Chi - Lợi nhuận theo 12 Tháng trong năm
export const calculateRevenueByMonth = async (year) => {
  const result = [];

  for (let month = 1; month <= 12; month++) {
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const [orders, stockReceipts] = await Promise.all([
      Order.find({
        paymentStatus: "Paid",
        createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      })
        .select("totalAmount")
        .lean(),
      StockReceipt.find({
        status: "completed",
        createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      })
        .select("totalAmount")
        .lean(),
    ]);

    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );
    const totalCost = stockReceipts.reduce(
      (sum, receipt) => sum + receipt.totalAmount,
      0,
    );

    result.push({
      month: `T${month}`,
      revenue: totalRevenue,
      cost: totalCost,
      profit: totalRevenue - totalCost,
    });
  }

  return result;
};

// Tính Thu - Chi - Lợi nhuận theo 4 Quý trong năm
export const calculateRevenueByQuarter = async (year) => {
  const quarters = [
    { label: "Q1", months: [0, 1, 2] },
    { label: "Q2", months: [3, 4, 5] },
    { label: "Q3", months: [6, 7, 8] },
    { label: "Q4", months: [9, 10, 11] },
  ];

  const result = [];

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

    const [orders, stockReceipts] = await Promise.all([
      Order.find({
        paymentStatus: "Paid",
        createdAt: { $gte: startOfQuarter, $lte: endOfQuarter },
      })
        .select("totalAmount")
        .lean(),
      StockReceipt.find({
        status: "completed",
        createdAt: { $gte: startOfQuarter, $lte: endOfQuarter },
      })
        .select("totalAmount")
        .lean(),
    ]);

    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );
    const totalCost = stockReceipts.reduce(
      (sum, receipt) => sum + receipt.totalAmount,
      0,
    );

    result.push({
      quarter: quarter.label,
      revenue: totalRevenue,
      cost: totalCost,
      profit: totalRevenue - totalCost,
    });
  }

  return result;
};

// Tính Thu - Chi - Lợi nhuận theo Năm (2024 - 2026)
export const calculateRevenueByYear = async () => {
  const years = [2024, 2025, 2026];
  const result = [];

  for (const year of years) {
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

    const [orders, stockReceipts] = await Promise.all([
      Order.find({
        paymentStatus: "Paid",
        createdAt: { $gte: startOfYear, $lte: endOfYear },
      })
        .select("totalAmount")
        .lean(),
      StockReceipt.find({
        status: "completed",
        createdAt: { $gte: startOfYear, $lte: endOfYear },
      })
        .select("totalAmount")
        .lean(),
    ]);

    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );
    const totalCost = stockReceipts.reduce(
      (sum, receipt) => sum + receipt.totalAmount,
      0,
    );

    result.push({
      year: year.toString(),
      revenue: totalRevenue,
      cost: totalCost,
      profit: totalRevenue - totalCost,
    });
  }

  return result;
};
