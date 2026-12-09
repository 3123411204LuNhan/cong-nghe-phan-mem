import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { ProductGrid } from "@/components/customer/catalog";
import { Button, Chip, Chips, Copy, Field, Loading, Notice, Screen, styles, useColors } from "@/components/customer/ui";
import { useAddProduct } from "@/hooks/useAddProduct";
import { useCategoryList } from "@/hooks/useCategoryList";
import { useRequest } from "@/hooks/useRequest";
import { productService } from "@/services/productService";

const sorts = [
  { label: "Đánh giá cao", key: "averageRating", value: "-1" },
  { label: "Mới nhất", key: "createdAt", value: "-1" },
  { label: "Giá tăng dần", key: "price", value: "1" },
  { label: "Giá giảm dần", key: "price", value: "-1" },
];
const initial = { sort: 0, min: "", max: "", promo: false };

const Products = () => {
  const { category = "", search, promotion, keyword = "", sortKey, sortValue, minPrice = "", maxPrice = "", page: pageParam } = useLocalSearchParams<{
    category?: string; search?: string; promotion?: string; keyword?: string; sortKey?: string;
    sortValue?: string; minPrice?: string; maxPrice?: string; page?: string;
  }>();
  const c = useColors();
  const [input, setInput] = useState({ keyword, value: keyword });
  const query = input.keyword === keyword ? input.value : keyword;
  const requestedPage = Number(pageParam);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const filter = {
    sort: Math.max(0, sorts.findIndex((sort) => sort.key === sortKey && sort.value === sortValue)),
    min: minPrice, max: maxPrice, promo: promotion === "1",
  };
  const [draft, setDraft] = useState(initial);
  const [open, setOpen] = useState(false);
  const [filterError, setFilterError] = useState("");
  const returnParams = new URLSearchParams({
    keyword: query.trim(), category, sortKey: sortKey ?? "", sortValue: sortValue ?? "",
    minPrice, maxPrice, promotion: promotion ?? "", page: String(page),
  });
  const { add, busy } = useAddProduct(`/products?${returnParams.toString()}`);

  useEffect(() => {
    if (query.trim() === keyword) return;
    const timeout = setTimeout(() => router.setParams({ keyword: query.trim(), page: "1" }), 280);
    return () => clearTimeout(timeout);
  }, [query, keyword]);

  const sort = sorts[filter.sort];
  const load = useCallback(() => productService.list({ keyword, categorySlug: category, page,
    sortKey: sort.key, sortValue: sort.value, minPrice, maxPrice, hasPromotion: promotion === "1" ? "true" : "" }), [keyword, category, page, sort, minPrice, maxPrice, promotion]);
  const menu = useRequest(load);
  const categories = useCategoryList("products");

  const apply = () => {
    if ([draft.min, draft.max].some((value) => value && !/^\d+$/.test(value)) || (draft.min && draft.max && Number(draft.min) > Number(draft.max))) {
      setFilterError("Nhập giá hợp lệ. Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.");
      return;
    }
    router.setParams({
      page: "1", sortKey: sorts[draft.sort].key, sortValue: sorts[draft.sort].value,
      minPrice: draft.min, maxPrice: draft.max, promotion: draft.promo ? "1" : "",
    });
    setOpen(false);
  };

  const clear = () => {
    setInput({ keyword: "", value: "" });
    router.setParams({ category: "", keyword: "", page: "1", sortKey: "", sortValue: "", minPrice: "", maxPrice: "", promotion: "" });
  };

  return <Screen tab>
    <Copy variant="title">Thực đơn</Copy>
    <Field label="Tìm món" placeholder="Ví dụ: bún bò, bánh xèo" value={query}
      onChangeText={(value) => setInput({ keyword, value })} autoFocus={search === "1"} returnKeyType="search"
      onSubmitEditing={() => router.setParams({ keyword: query.trim(), page: "1" })} />
    {!!categories.error && <Notice title="Không tải được danh mục" action="Thử lại" onPress={categories.reload} />}
    <Chips>
      <Chip title="Tất cả" selected={!category} onPress={() => router.setParams({ category: "", page: "1" })} />
      {categories.data?.map((item) => <Chip key={item._id} title={item.name} selected={category === item.slug}
        onPress={() => router.setParams({ category: item.slug, page: "1" })} />)}
    </Chips>
    <View style={styles.row}>
      <Copy tone="muted" variant="small">{sorts[filter.sort].label}{filter.promo ? " · Đang ưu đãi" : ""}{filter.min || filter.max ? " · Có lọc giá" : ""}</Copy>
      <Button label="Bộ lọc" icon="tune-variant" mode="secondary" onPress={() => { setDraft(filter); setFilterError(""); setOpen(true); }} />
    </View>
    {!!(keyword || category || filter.sort !== 0 || filter.promo || filter.min || filter.max) && <Chips>
      {filter.promo && <Chip title="Ưu đãi · Bỏ lọc" selected onPress={() => router.setParams({ promotion: "", page: "1" })} />}
      {!!(filter.min || filter.max) && <Chip title="Giá · Bỏ lọc" selected onPress={() => router.setParams({ minPrice: "", maxPrice: "", page: "1" })} />}
      <Button label="Xóa bộ lọc" mode="ghost" onPress={clear} />
    </Chips>}
    {!menu.loading && !menu.error && menu.data?.totalItems !== undefined && <Copy variant="small" tone="muted">{menu.data.totalItems} món</Copy>}
    {menu.loading ? <Loading /> : menu.error ? <Notice title="Không tải được món" text={menu.error} action="Thử lại" onPress={menu.reload} />
      : menu.data?.data.length ? <ProductGrid products={menu.data.data} onAdd={add} busy={busy} />
      : <Notice title="Không tìm thấy món" text="Hãy thử từ khóa khác hoặc bỏ bộ lọc." action="Xóa bộ lọc" onPress={clear} />}
    {!menu.loading && (page > 1 || (menu.data?.totalPages ?? 0) > 1) && <View style={styles.row}>
      <Button label="Trang trước" mode="secondary" disabled={page <= 1} onPress={() => router.setParams({ page: String(page - 1) })} />
      <Copy variant="small">{page}/{menu.data?.totalPages}</Copy>
      <Button label="Trang sau" mode="secondary" disabled={page >= (menu.data?.totalPages ?? 1)} onPress={() => router.setParams({ page: String(page + 1) })} />
    </View>}
    <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
      <View style={[filterStyles.modal, { backgroundColor: c.scrim }]}>
        <View accessibilityViewIsModal style={filterStyles.sheet}>
          <Screen footer={<Button label="Áp dụng bộ lọc" onPress={apply} />}>
            <View style={styles.row}><Copy variant="heading">Bộ lọc</Copy><Button label="Đóng" icon="close" iconOnly mode="ghost" onPress={() => setOpen(false)} /></View>
            <Chips>{sorts.map((sort, index) => <Chip key={sort.label} title={sort.label} selected={draft.sort === index} onPress={() => setDraft({ ...draft, sort: index })} />)}</Chips>
            <Field label="Giá tối thiểu (₫)" keyboardType="number-pad" value={draft.min} onChangeText={(min) => setDraft({ ...draft, min })} />
            <Field label="Giá tối đa (₫)" keyboardType="number-pad" value={draft.max} onChangeText={(max) => setDraft({ ...draft, max })} error={filterError} />
            <Chip title="Chỉ món đang ưu đãi" selected={draft.promo} onPress={() => setDraft({ ...draft, promo: !draft.promo })} />
            <Button label="Đặt lại bộ lọc" mode="ghost" onPress={() => { setDraft(initial); setFilterError(""); }} />
          </Screen>
        </View>
      </View>
    </Modal>
  </Screen>;
};

const filterStyles = StyleSheet.create({
  modal: { flex: 1, justifyContent: "flex-end" },
  sheet: { height: "85%", width: "100%", maxWidth: 620, alignSelf: "center", borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: "hidden" },
});
export default Products;
