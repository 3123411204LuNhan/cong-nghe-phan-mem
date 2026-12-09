import { create } from "zustand";
import { adminStatisticService } from "@/services/adminStatisticService";
import { toast } from "sonner";
import type { AdminStatisticState } from "@/types/store";

let productRequestId = 0;
let customerRequestId = 0;

export const useAdminStatisticStore = create<AdminStatisticState>((set) => ({
  // 1. Thu - Chi - Lợi nhuận
  revenueStats: {
    revenueByMonth: [],
    revenueByQuarter: [],
    revenueByYear: [],
  },
  revenueLoading: false,

  fetchRevenueStats: async () => {
    try {
      set({ revenueLoading: true });
      const response = await adminStatisticService.getRevenueStats();
      set({ revenueStats: response.data, revenueLoading: false });
    } catch (error) {
      console.error("Lỗi khi tải thống kê thu chi:", error);
      set({ revenueLoading: false });
      toast.error("Không thể tải thống kê thu chi");
    }
  },

  // 2. Top 5 Sản phẩm
  productStats: null,
  productsLoading: false,

  fetchProductStats: async (
    mode: "month" | "quarter" | "year",
    year: number,
  ) => {
    const requestId = ++productRequestId;
    try {
      set({ productsLoading: true });
      const response = await adminStatisticService.getProductStats(mode, year);
      if (requestId !== productRequestId) return;
      set({ productStats: response.data, productsLoading: false });
    } catch (error) {
      if (requestId !== productRequestId) return;
      console.error("Lỗi khi tải thống kê sản phẩm:", error);
      toast.error("Không thể tải thống kê sản phẩm");
      set({ productStats: null, productsLoading: false });
    }
  },

  // 3. Doanh thu theo Nhân viên
  staffStats: [],
  staffLoading: false,

  fetchStaffStats: async () => {
    try {
      set({ staffLoading: true });
      const response = await adminStatisticService.getStaffStats();
      set({ staffStats: response.data || [], staffLoading: false });
    } catch (error) {
      console.error("Lỗi khi tải thống kê nhân viên:", error);
      set({ staffLoading: false });
      toast.error("Không thể tải thống kê nhân viên");
    }
  },

  // 4. Top 10 Khách hàng
  customerStats: null,
  customersLoading: false,

  fetchCustomerStats: async (mode: "year" | "quarter", year: number) => {
    const requestId = ++customerRequestId;
    try {
      set({ customersLoading: true });
      const response = await adminStatisticService.getCustomerStats(mode, year);
      if (requestId !== customerRequestId) return;
      set({ customerStats: response.data, customersLoading: false });
    } catch (error) {
      if (requestId !== customerRequestId) return;
      console.error("Lỗi khi tải thống kê khách hàng:", error);
      toast.error("Không thể tải thống kê khách hàng");
      set({ customerStats: null, customersLoading: false });
    }
  },
}));
