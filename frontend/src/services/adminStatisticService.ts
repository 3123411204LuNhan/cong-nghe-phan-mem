import api from "@/lib/adminAxios";

export const adminStatisticService = {
  getRevenueStats: async () => {
    const response = await api.get("/admin/statistic/revenue");
    return response.data;
  },

  getProductStats: async (mode: "month" | "quarter" | "year", year: number) => {
    const response = await api.get("/admin/statistic/products", {
      params: { mode, year },
    });
    return response.data;
  },

  getStaffStats: async () => {
    const response = await api.get("/admin/statistic/staff");
    return response.data;
  },

  getCustomerStats: async (mode: "year" | "quarter", year: number) => {
    const response = await api.get("/admin/statistic/customers", {
      params: { mode, year },
    });
    return response.data;
  },
};
