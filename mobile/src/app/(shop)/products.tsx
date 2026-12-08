import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { ProductGrid } from "@/components/customer/catalog";
import { Button, Chip, Chips, Copy, Field, Loading, Notice, Screen, styles, useColors } from "@/components/customer/ui";
import { useAddProduct } from "@/hooks/useAddProduct";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";

const sorts = [
  { label: "Đánh giá cao", key: "averageRating", value: "-1" },
  { label: "Mới nhất", key: "createdAt", value: "-1" },
  { label: "Giá tăng dần", key: "price", value: "1" },
  { label: "Giá giảm dần", key: "price", value: "-1" },
];
const initial = { sort: 0, min: "", max: "", promo: false };

const Products = () => {
  const { category = "", search, promotion, keyword = "" } = useLocalSearchParams<{ category?: string; search?: string; promotion?: string; keyword?: string }>();
  const c = useColors();
  const [query, setQuery] = useState(keyword);
  const [term, setTerm] = useState(keyword);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState({ ...initial, promo: promotion === "1" });
  const [draft, setDraft] = useState(initial);
  const [open, setOpen] = useState(false);
  const [filterError, setFilterError] = useState("");
  const { add, busy, feedback, failed } = useAddProduct();

  useEffect(() => { setQuery(keyword); }, [keyword]);
  useEffect(() => {
    const timeout = setTimeout(() => { setTerm(query.trim()); setPage(1); }, 280);
    return () => clearTimeout(timeout);
  }, [query]);
  useEffect(() => { setPage(1); }, [category]);
  useEffect(() => {
    if (promotion === "1") {
      setFilter((current) => ({ ...current, promo: true }));
      setPage(1);
      router.setParams({ promotion: "" });
    }
  }, [promotion]);

  const load = useCallback(() => customerService.products({ keyword: term, categorySlug: category, page,
    sortKey: sorts[filter.sort].key, sortValue: sorts[filter.sort].value, minPrice: filter.min, maxPrice: filter.max, hasPromotion: filter.promo ? "true" : "" }), [term, category, page, filter]);
  const menu = useRequest(load);
  const categories = useRequest(customerService.categories);

  const apply = () => {
    if ([draft.min, draft.max].some((value) => value && !/^\d+$/.test(value)) || (draft.min && draft.max && Number(draft.min) > Number(draft.max))) {
      setFilterError("Nhập giá hợp lệ. Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.");
      return;
    }
    setPage(1);
    setFilter(draft);
    setOpen(false);
  };

  return <Screen tab>
    <Copy variant="title">Thực đơn</Copy>
    <Field label="Tìm món" placeholder="Ví dụ: bún bò, bánh xèo" value={query} onChangeText={setQuery} autoFocus={search === "1"} returnKeyType="search" />
    <Chips>
      <Chip title="Tất cả" selected={!category} onPress={() => router.setParams({ category: "" })} />
      {categories.data?.map((item) => <Chip key={item._id} title={item.name} selected={category === item.slug}
        onPress={() => router.setParams({ category: item.slug })} />)}
    </Chips>
    <View style={styles.row}>
      <Copy tone="muted" variant="small">{sorts[filter.sort].label}{filter.promo ? " · Đang ưu đãi" : ""}{filter.min || filter.max ? " · Có lọc giá" : ""}</Copy>
      <Button label="Bộ lọc" icon="tune-variant" mode="secondary" onPress={() => { setDraft(filter); setFilterError(""); setOpen(true); }} />
    </View>
    {!!feedback && <Copy tone={failed ? "primary" : "green"} accessibilityLiveRegion="polite">{feedback}</Copy>}
    {menu.loading ? <Loading /> : menu.error ? <Notice title="Không tải được món" text={menu.error} action="Thử lại" onPress={menu.reload} />
      : menu.data?.data.length ? <ProductGrid products={menu.data.data} onAdd={add} busy={busy} />
      : <Notice title="Không tìm thấy món" text="Hãy thử từ khóa khác hoặc bỏ bộ lọc." action="Xóa bộ lọc" onPress={() => { setQuery(""); setFilter(initial); router.setParams({ category: "", keyword: "" }); }} />}
    {!menu.loading && (menu.data?.totalPages ?? 0) > 1 && <View style={styles.row}>
      <Button label="Trang trước" mode="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
      <Copy variant="small">{page}/{menu.data?.totalPages}</Copy>
      <Button label="Trang sau" mode="secondary" disabled={page >= (menu.data?.totalPages ?? 1)} onPress={() => setPage(page + 1)} />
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
