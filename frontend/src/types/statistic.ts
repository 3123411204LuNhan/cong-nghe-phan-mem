export interface RevenuePeriodItem {
  month?: string;
  quarter?: string;
  year?: string;
  revenue: number;
  cost: number;
  profit: number;
}

export interface ProductStatItem {
  productId: string;
  productName: string;
  periods: Record<string, { quantity: number; revenue: number }>;
  totalQuantity: number;
  totalRevenue: number;
}

export interface ProductStatsData {
  mode: "month" | "quarter" | "year";
  year: number;
  periods: string[];
  availableYears: number[];
  products: ProductStatItem[];
}

export interface StaffStatItem {
  staffId: string;
  staffName: string;
  years: Record<number, number>;
}

export interface CustomerStatItem {
  customerId: string;
  customerName: string;
  years?: Record<number, number>;
  quarters?: Record<string, number>;
}

export interface CustomerStatsData {
  mode: "year" | "quarter";
  year: number;
  customers: CustomerStatItem[];
}
