import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import {
  Search,
  Loader2,
  Calendar,
  SlidersHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { useAdminOrderStore } from "@/stores/useAdminOrderStore";
import { useAdminAuthStore } from "@/stores/useAdminAuthStore";
import { toast } from "sonner";
import { hasPermission } from "@/lib/permissions";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminPagination from "@/components/admin/AdminPagination";
import NoPermissionScreen from "@/components/admin/NoPermissionScreen";
import OrderDetailDrawer from "@/components/admin/OrderDetailDrawer";

type AdvancedLogic = "AND" | "OR";
type AdvancedOperator = "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "contains";
type FieldInputType = "number" | "string" | "date" | "enum";

interface AdvancedCondition {
  id: string;
  field: string;
  operator: AdvancedOperator;
  value: string;
}

interface FieldDefinition {
  value: string;
  label: string;
  type: FieldInputType;
  placeholder?: string;
  options?: { value: string; label: string }[];
}

const ADVANCED_FIELDS: FieldDefinition[] = [
  {
    value: "orderStatus",
    label: "Trạng thái đơn hàng",
    type: "enum",
    options: [
      { value: "Pending", label: "Chờ xử lý" },
      { value: "Processing", label: "Đang xử lý" },
      { value: "Shipped", label: "Đang giao" },
      { value: "Delivered", label: "Đã giao" },
      { value: "Cancelled", label: "Đã hủy" },
    ],
  },
  {
    value: "paymentMethod",
    label: "Phương thức thanh toán",
    type: "enum",
    options: [
      { value: "COD", label: "Tiền mặt (COD)" },
      { value: "VNPAY", label: "Ví VNPAY" },
      { value: "MOMO", label: "Ví MoMo" },
    ],
  },
  {
    value: "totalAmount",
    label: "Tiền sau giảm (₫)",
    type: "number",
    placeholder: "VD: 200000",
  },
  {
    value: "discountAmount",
    label: "Tiền giảm giá (₫)",
    type: "number",
    placeholder: "VD: 30000",
  },
  {
    value: "shippingAddress.address",
    label: "Địa chỉ giao hàng",
    type: "string",
    placeholder: "VD: Quận 1, Bình Tân...",
  },
];

const OPERATORS_BY_TYPE: Record<
  FieldInputType,
  { value: AdvancedOperator; label: string }[]
> = {
  number: [
    { value: "eq", label: "= (Bằng)" },
    { value: "ne", label: "!= (Khác)" },
    { value: "gt", label: "> (Lớn hơn)" },
    { value: "gte", label: ">= (Lớn hơn hoặc bằng)" },
    { value: "lt", label: "< (Nhỏ hơn)" },
    { value: "lte", label: "<= (Nhỏ hơn hoặc bằng)" },
  ],
  enum: [
    { value: "eq", label: "= (Bằng)" },
    { value: "ne", label: "!= (Khác)" },
  ],
  string: [
    { value: "contains", label: "Chứa từ khóa" },
    { value: "eq", label: "= (Chính xác)" },
    { value: "ne", label: "!= (Khác)" },
  ],
};

const createDefaultCondition = (): AdvancedCondition => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  field: "orderStatus",
  operator: "eq",
  value: "Pending",
});

const parseInitialConditions = (raw: string | null): AdvancedCondition[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.field && item.operator)
      .map((item, idx) => ({
        id: `init-${idx}-${Date.now()}`,
        field: String(item.field),
        operator: item.operator as AdvancedOperator,
        value: String(item.value ?? ""),
      }));
  } catch {
    return [];
  }
};

const OrderManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("keyword") || "";
  const orderStatusFilter = searchParams.get("orderStatus") || "all";
  const paymentStatusFilter = searchParams.get("paymentStatus") || "all";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const advLogicParam: AdvancedLogic =
    searchParams.get("advLogic") === "OR" ? "OR" : "AND";
  const advRulesParam = searchParams.get("advRules") || "";
  const currentPage = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");

  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [localKeyword, setLocalKeyword] = useState(searchTerm);

  const [showAdvanced, setShowAdvanced] = useState<boolean>(() =>
    Boolean(searchParams.get("advRules")),
  );
  const [draftAdvLogic, setDraftAdvLogic] =
    useState<AdvancedLogic>(advLogicParam);
  const [draftConditions, setDraftConditions] = useState<AdvancedCondition[]>(
    () => {
      const initial = parseInitialConditions(searchParams.get("advRules"));
      return initial.length > 0 ? initial : [createDefaultCondition()];
    },
  );

  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null);
  const [pinnedOrderId, setPinnedOrderId] = useState<string | null>(null);

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinnedRef = useRef<string | null>(null);

  useEffect(() => {
    pinnedRef.current = pinnedOrderId;
  }, [pinnedOrderId]);

  const { user } = useAdminAuthStore();
  const {
    orders,
    totalPages,
    totalItems,
    loading,
    fetchOrders,
    updateOrderStatus,
  } = useAdminOrderStore();

  const showSkeleton = loading && orders.length === 0;
  const showOverlay = loading && orders.length > 0;
  const canView = hasPermission(user, "orders_view");
  const canEdit = hasPermission(user, "orders_edit");

  const clearTimers = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleRowEnter = (orderId: string) => {
    clearTimers();
    if (pinnedRef.current && pinnedRef.current !== orderId) return;

    openTimerRef.current = setTimeout(() => {
      setDrawerOrderId(orderId);
    }, 180);
  };

  const handleMasterLeave = () => {
    if (pinnedRef.current) return;
    clearTimers();
    closeTimerRef.current = setTimeout(() => {
      if (!pinnedRef.current) setDrawerOrderId(null);
    }, 280);
  };

  const handleMasterEnter = () => {
    clearTimers();
  };

  const handleRowClick = (orderId: string) => {
    clearTimers();
    if (pinnedOrderId === orderId) {
      setPinnedOrderId(null);
      setDrawerOrderId(orderId);
    } else {
      setPinnedOrderId(orderId);
      setDrawerOrderId(orderId);
    }
  };

  const handleCloseDrawer = () => {
    clearTimers();
    setPinnedOrderId(null);
    setDrawerOrderId(null);
  };

  const updateURL = (newParams: Record<string, string>) => {
    const params = Object.fromEntries(searchParams.entries());
    const mergedParams = { ...params, ...newParams };

    Object.keys(mergedParams).forEach((key) => {
      if (
        !mergedParams[key] ||
        (key === "page" && mergedParams[key] === "1") ||
        (key === "orderStatus" && mergedParams[key] === "all") ||
        (key === "paymentStatus" && mergedParams[key] === "all") ||
        (key === "limit" && mergedParams[key] === "10") ||
        (key === "keyword" && mergedParams[key] === "") ||
        (key === "startDate" && mergedParams[key] === "") ||
        (key === "endDate" && mergedParams[key] === "") ||
        (key === "advLogic" &&
          mergedParams[key] === "AND" &&
          !mergedParams.advRules) ||
        (key === "advRules" && mergedParams[key] === "")
      ) {
        delete mergedParams[key];
      }
    });
    setSearchParams(mergedParams);
  };

  useEffect(() => {
    setLocalKeyword(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localKeyword !== searchTerm) {
        updateURL({ keyword: localKeyword, page: "1" });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [localKeyword]);

  const refetchOrders = async () => {
    const filters: Record<string, string> = {};
    if (orderStatusFilter !== "all") filters.orderStatus = orderStatusFilter;
    if (paymentStatusFilter !== "all")
      filters.paymentStatus = paymentStatusFilter;
    if (searchTerm) filters.search = searchTerm;
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    if (advRulesParam) {
      filters.advancedLogic = advLogicParam;
      filters.advancedConditions = advRulesParam;
    }

    await fetchOrders(currentPage, limit, filters);
  };

  useEffect(() => {
    if (canView) {
      refetchOrders();
    }
  }, [
    currentPage,
    limit,
    searchTerm,
    orderStatusFilter,
    paymentStatusFilter,
    startDate,
    endDate,
    advLogicParam,
    advRulesParam,
    fetchOrders,
    canView,
  ]);

  const handleClearFilters = () => {
    setDraftAdvLogic("AND");
    setDraftConditions([createDefaultCondition()]);
    updateURL({
      keyword: "",
      orderStatus: "all",
      paymentStatus: "all",
      startDate: "",
      endDate: "",
      advLogic: "",
      advRules: "",
      page: "1",
    });
  };

  // ================= HANDLERS TÌM KIẾM NÂNG CAO (AND / OR) =================
  const handleAddCondition = () => {
    setDraftConditions((prev) => [...prev, createDefaultCondition()]);
  };

  const handleRemoveCondition = (id: string) => {
    setDraftConditions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      return next.length > 0 ? next : [createDefaultCondition()];
    });
  };

  const handleFieldChange = (id: string, newField: string) => {
    const fieldDef =
      ADVANCED_FIELDS.find((f) => f.value === newField) || ADVANCED_FIELDS[0];
    const defaultOperator = OPERATORS_BY_TYPE[fieldDef.type][0].value;
    const defaultValue =
      fieldDef.type === "enum" && fieldDef.options?.length
        ? fieldDef.options[0].value
        : "";

    setDraftConditions((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              field: newField,
              operator: defaultOperator,
              value: defaultValue,
            }
          : item,
      ),
    );
  };

  const handleConditionChange = (
    id: string,
    patch: Partial<AdvancedCondition>,
  ) => {
    setDraftConditions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleApplyAdvancedSearch = () => {
    const validRules = draftConditions
      .filter((c) => c.value.trim() !== "")
      .map(({ field, operator, value }) => ({
        field,
        operator,
        value: value.trim(),
      }));

    if (validRules.length === 0) {
      toast.error("Vui lòng nhập giá trị cho ít nhất 1 điều kiện lọc");
      return;
    }

    updateURL({
      advLogic: draftAdvLogic,
      advRules: JSON.stringify(validRules),
      page: "1",
    });
  };

  const handleResetAdvancedSearch = () => {
    setDraftAdvLogic("AND");
    setDraftConditions([createDefaultCondition()]);
    updateURL({
      advLogic: "",
      advRules: "",
      page: "1",
    });
  };

  const activeAdvancedCount = parseInitialConditions(advRulesParam).length;

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("vi-VN", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // ================= CẤU HÌNH TRẠNG THÁI =================
  const orderStatusConfig = {
    Pending: {
      bg: "bg-[#fef3c7]",
      text: "text-[#92400e]",
      border: "border-[#fcd34d]",
      label: "Chờ xử lý",
      next: ["Processing", "Cancelled"],
    },
    Processing: {
      bg: "bg-[#dbeafe]",
      text: "text-[#1e40af]",
      border: "border-[#bfdbfe]",
      label: "Đang xử lý",
      next: ["Shipped", "Cancelled"],
    },
    Shipped: {
      bg: "bg-[#f3e8ff]",
      text: "text-[#4338ca]",
      border: "border-[#e9d5ff]",
      label: "Đang giao",
      next: ["Delivered"],
    },
    Delivered: {
      bg: "bg-[#d1fae5]",
      text: "text-[#15803d]",
      border: "border-[#86efac]",
      label: "Đã giao",
      next: [],
    },
    Cancelled: {
      bg: "bg-[#fee2e2]",
      text: "text-[#b91c1c]",
      border: "border-[#fca5a5]",
      label: "Đã hủy",
      next: [],
    },
  };

  // ================= PAYMENT BADGE =================
  const getPaymentBadge = (status: string, method: string) => {
    const isPaid = status === "Paid";
    return (
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-md text-[12px] font-bold ${
          isPaid ? "bg-[#d1fae5] text-[#15803d]" : "bg-[#fef3c7] text-[#92400e]"
        }`}
      >
        {isPaid ? "Đã thanh toán" : "Chưa thanh toán"}{" "}
        <span className="ml-1 opacity-70">({method})</span>
      </span>
    );
  };

  // ================= STATUS UPDATE HANDLER =================
  const handleQuickStatusUpdate = async (
    orderId: string,
    newStatus: string,
    currentStatus: string,
  ) => {
    if (newStatus === currentStatus) {
      return;
    }

    if (!canEdit) {
      toast.error("Bạn không có quyền chỉnh sửa đơn hàng");
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      await updateOrderStatus(orderId, { orderStatus: newStatus });

      refetchOrders();
    } catch {
      // Error handled in store
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (!canView) {
    return (
      <NoPermissionScreen
        breadcrumbItems={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Quản lý đơn hàng", isCurrentPage: true },
        ]}
      />
    );
  }

  const panelOpen = Boolean(drawerOrderId);

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-12">
      <AdminHeader
        items={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Quản lý đơn hàng", isCurrentPage: true },
        ]}
      />

      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">
            Quản lý đơn hàng
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            Tổng số:{" "}
            <span className="font-bold text-gray-900">{totalItems}</span> đơn
          </p>

          {/* ================= BỘ LỌC ================= */}
          <div className="bg-white rounded-[12px] shadow-sm border border-gray-200 p-6 space-y-4">
            <div className="flex flex-col xl:flex-row gap-4">
              <div className="relative w-full xl:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Mã đơn, SĐT hoặc Tên khách..."
                  value={localKeyword}
                  onChange={(e) => setLocalKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#b51c00]/20 focus:border-[#b51c00] outline-none"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) =>
                  updateURL({ orderStatus: e.target.value, page: "1" })
                }
                className="w-full xl:w-48 px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#b51c00] cursor-pointer"
              >
                <option value="all">Mọi trạng thái đơn</option>
                <option value="Pending">Chờ xử lý</option>
                <option value="Processing">Đang xử lý</option>
                <option value="Shipped">Đang giao</option>
                <option value="Delivered">Đã giao</option>
                <option value="Cancelled">Đã hủy</option>
              </select>

              <select
                value={paymentStatusFilter}
                onChange={(e) =>
                  updateURL({ paymentStatus: e.target.value, page: "1" })
                }
                className="w-full xl:w-48 px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#b51c00] cursor-pointer"
              >
                <option value="all">Mọi TT thanh toán</option>
                <option value="Pending">Chưa thanh toán</option>
                <option value="Paid">Đã thanh toán</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-4 items-center pt-2">
              <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span>Từ ngày:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    updateURL({ startDate: e.target.value, page: "1" })
                  }
                  className="px-3 py-1.5 border border-gray-200 rounded-md text-sm outline-none focus:border-[#b51c00]"
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                <span>Đến ngày:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) =>
                    updateURL({ endDate: e.target.value, page: "1" })
                  }
                  className="px-3 py-1.5 border border-gray-200 rounded-md text-sm outline-none focus:border-[#b51c00]"
                />
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-4 py-1.5 text-sm font-bold rounded-md border transition-colors cursor-pointer ${
                    showAdvanced || activeAdvancedCount > 0
                      ? "bg-[#b51c00] text-white border-[#b51c00]"
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Tìm kiếm nâng cao</span>
                  {activeAdvancedCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-white text-[#b51c00] font-extrabold">
                      {advLogicParam} · {activeAdvancedCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-1.5 text-sm font-bold text-[#b51c00] bg-red-50 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            </div>

            {/* ================= PANEL TÌM KIẾM NÂNG CAO (AND / OR) ================= */}
            {showAdvanced && (
              <div className="mt-4 pt-4 border-t border-gray-200 bg-slate-50/80 rounded-xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      Bộ lọc điều kiện nâng cao
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Kết hợp nhiều tiêu chí theo toán tử logic AND (đúng tất
                      cả) hoặc OR (đúng ít nhất một điều kiện).
                    </p>
                  </div>

                  {/* Chọn chế độ AND / OR */}
                  <div className="inline-flex rounded-lg bg-gray-200/80 p-1 self-start">
                    <button
                      type="button"
                      onClick={() => setDraftAdvLogic("AND")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                        draftAdvLogic === "AND"
                          ? "bg-white text-[#b51c00] shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Thỏa TẤT CẢ (AND)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftAdvLogic("OR")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                        draftAdvLogic === "OR"
                          ? "bg-white text-[#b51c00] shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Thỏa BẤT KỲ (OR)
                    </button>
                  </div>
                </div>

                {/* Danh sách các dòng điều kiện */}
                <div className="space-y-2.5">
                  {draftConditions.map((cond, index) => {
                    const fieldDef =
                      ADVANCED_FIELDS.find((f) => f.value === cond.field) ||
                      ADVANCED_FIELDS[0];
                    const availableOperators = OPERATORS_BY_TYPE[fieldDef.type];

                    return (
                      <div key={cond.id} className="space-y-2">
                        {index > 0 && (
                          <div className="flex items-center gap-2 pl-2">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-extrabold rounded uppercase ${
                                draftAdvLogic === "OR"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {draftAdvLogic === "OR"
                                ? "HOẶC (OR)"
                                : "VÀ (AND)"}
                            </span>
                            <div className="h-px flex-1 bg-gray-200" />
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center bg-white p-2.5 rounded-lg border border-gray-200">
                          {/* Chọn trường dữ liệu */}
                          <select
                            value={cond.field}
                            onChange={(e) =>
                              handleFieldChange(cond.id, e.target.value)
                            }
                            className="md:col-span-4 px-3 py-2 border border-gray-200 rounded-md text-sm bg-white outline-none focus:border-[#b51c00]"
                          >
                            {ADVANCED_FIELDS.map((f) => (
                              <option key={f.value} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>

                          {/* Chọn toán tử */}
                          <select
                            value={cond.operator}
                            onChange={(e) =>
                              handleConditionChange(cond.id, {
                                operator: e.target.value as AdvancedOperator,
                              })
                            }
                            className="md:col-span-3 px-3 py-2 border border-gray-200 rounded-md text-sm bg-white outline-none focus:border-[#b51c00]"
                          >
                            {availableOperators.map((op) => (
                              <option key={op.value} value={op.value}>
                                {op.label}
                              </option>
                            ))}
                          </select>

                          {/* Nhập giá trị tương ứng kiểu dữ liệu */}
                          <div className="md:col-span-4">
                            {fieldDef.type === "enum" ? (
                              <select
                                value={cond.value}
                                onChange={(e) =>
                                  handleConditionChange(cond.id, {
                                    value: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm bg-white outline-none focus:border-[#b51c00]"
                              >
                                {fieldDef.options?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={fieldDef.type}
                                min={fieldDef.type === "number" ? 0 : undefined}
                                placeholder={fieldDef.placeholder}
                                value={cond.value}
                                onChange={(e) =>
                                  handleConditionChange(cond.id, {
                                    value: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleApplyAdvancedSearch();
                                  }
                                }}
                                className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm outline-none focus:border-[#b51c00]"
                              />
                            )}
                          </div>

                          {/* Nút xóa dòng */}
                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveCondition(cond.id)}
                              title="Xóa điều kiện"
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Thanh hành động dưới cùng */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleAddCondition}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#b51c00] bg-white border border-[#b51c00]/30 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm điều kiện
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetAdvancedSearch}
                      className="px-3.5 py-2 text-xs font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                    >
                      Đặt lại
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyAdvancedSearch}
                      className="px-4 py-2 text-xs font-bold text-white bg-[#b51c00] hover:bg-[#8e1400] rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                      Áp dụng lọc ({draftAdvLogic})
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* MASTER: bảng + panel */}
        <div
          className="flex gap-4 items-start"
          onMouseEnter={handleMasterEnter}
          onMouseLeave={handleMasterLeave}
        >
          <div
            className={`bg-white rounded-[12px] shadow-sm border border-gray-200 overflow-hidden min-w-0 transition-all duration-200 ${
              panelOpen ? "flex-1" : "w-full"
            }`}
          >
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-[18px] font-bold text-gray-900">
                Danh sách đơn hàng
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Tổng trước giảm đã gồm phí giao hàng. Tiền sau giảm = Tổng trước
                giảm − Tiền giảm.
              </p>
            </div>

            <div className="w-full relative overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 bg-gray-50 uppercase font-bold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-4 whitespace-nowrap">Mã đơn</th>
                    <th className="px-4 py-4 whitespace-nowrap">Ngày đặt</th>
                    {!panelOpen && <th className="px-4 py-4">Thanh toán</th>}
                    <th
                      scope="col"
                      className="px-4 py-4 text-right whitespace-nowrap"
                    >
                      Tổng trước giảm
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 text-right whitespace-nowrap"
                    >
                      Tiền giảm
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-4 text-right whitespace-nowrap"
                    >
                      Tiền sau giảm
                    </th>
                    {!panelOpen && (
                      <th className="px-4 py-4 hidden lg:table-cell">
                        Người cập nhật
                      </th>
                    )}
                    <th className="px-4 py-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {showSkeleton ? (
                    Array.from({ length: limit }).map((_, index) => (
                      <tr key={index} className="animate-pulse bg-white">
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-32"></div>
                        </td>
                        {!panelOpen && (
                          <td className="px-6 py-4">
                            <div className="h-6 bg-gray-200 rounded-md w-36"></div>
                          </td>
                        )}
                        <td className="px-6 py-4 text-right">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-28"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-28"></div>
                        </td>
                        {!panelOpen && (
                          <td className="px-6 py-4 hidden lg:table-cell">
                            <div className="h-4 bg-gray-200 rounded w-28"></div>
                          </td>
                        )}
                        <td className="px-6 py-4 text-center">
                          <div className="h-8 bg-gray-200 rounded-lg w-8 mx-auto"></div>
                        </td>
                      </tr>
                    ))
                  ) : orders.length > 0 ? (
                    orders.map((order) => {
                      const statusConfig = orderStatusConfig[order.orderStatus];
                      if (!statusConfig) return null;
                      const isUpdating = updatingOrderId === order._id;
                      const isEndState = statusConfig.next.length === 0;
                      const isActive = drawerOrderId === order._id;
                      const discountAmount = order.discountAmount ?? 0;
                      const amountBeforeDiscount =
                        order.totalAmount + discountAmount;

                      return (
                        <tr
                          key={order._id}
                          className={`transition-colors cursor-pointer ${
                            isActive
                              ? "bg-[#fef2f2] ring-1 ring-inset ring-[#b51c00]/20"
                              : "bg-white hover:bg-gray-50"
                          }`}
                          onMouseEnter={() => handleRowEnter(order._id)}
                          onClick={() => handleRowClick(order._id)}
                        >
                          <td className="px-4 py-3 font-mono text-[#b51c00] font-semibold whitespace-nowrap">
                            #{order._id.slice(-8).toUpperCase()}
                          </td>

                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                            {formatDate(order.createdAt)}
                          </td>

                          {!panelOpen && (
                            <td className="px-4 py-3">
                              {getPaymentBadge(
                                order.paymentStatus,
                                order.paymentMethod,
                              )}
                            </td>
                          )}
                          <td className="px-4 py-3 text-right tabular-nums text-gray-700 whitespace-nowrap">
                            {amountBeforeDiscount.toLocaleString("vi-VN")}₫
                          </td>
                          <td
                            className={`px-4 py-3 text-right tabular-nums whitespace-nowrap ${discountAmount > 0 ? "font-medium text-green-700" : "text-gray-400"}`}
                          >
                            {discountAmount.toLocaleString("vi-VN")}₫
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-bold text-gray-900 whitespace-nowrap">
                            {order.totalAmount.toLocaleString("vi-VN")}₫
                          </td>
                          {!panelOpen && (
                            <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">
                              {order.updatedBy?.userId?.displayName || "—"}
                            </td>
                          )}
                          <td
                            className="px-4 py-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isUpdating ? (
                              <div className="flex items-center justify-center">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />
                              </div>
                            ) : canEdit ? (
                              <select
                                value={order.orderStatus}
                                onChange={(e) =>
                                  handleQuickStatusUpdate(
                                    order._id,
                                    e.target.value,
                                    order.orderStatus,
                                  )
                                }
                                disabled={isEndState}
                                className={`w-full min-w-[110px] px-2 py-1.5 rounded-md border text-xs font-bold outline-none ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} ${
                                  isEndState
                                    ? "opacity-75 cursor-not-allowed"
                                    : "cursor-pointer"
                                }`}
                              >
                                <option value={order.orderStatus}>
                                  {statusConfig.label}
                                </option>
                                {statusConfig.next.map((n) => (
                                  <option key={n} value={n}>
                                    {orderStatusConfig[n].label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                className={`inline-flex px-2 py-1 rounded-md border text-xs font-bold ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                              >
                                {statusConfig.label}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={panelOpen ? 6 : 8}
                        className="px-6 py-16 text-center text-gray-500"
                      >
                        Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {showOverlay && (
                <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10">
                  <Loader2 className="w-7 h-7 animate-spin text-[#b51c00]" />
                </div>
              )}
            </div>

            {orders.length > 0 && (
              <AdminPagination
                currentPage={currentPage}
                totalPages={totalPages}
                limit={limit}
                onPageChange={(page) => updateURL({ page: page.toString() })}
                onLimitChange={(newLimit) =>
                  updateURL({ limit: newLimit.toString(), page: "1" })
                }
              />
            )}
          </div>

          {panelOpen && drawerOrderId && (
            <div className="w-[380px] xl:w-[400px] shrink-0 sticky top-4 self-start">
              <OrderDetailDrawer
                orderId={drawerOrderId}
                isPinned={pinnedOrderId === drawerOrderId}
                onClose={handleCloseDrawer}
                onUpdated={refetchOrders}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderManagement;
