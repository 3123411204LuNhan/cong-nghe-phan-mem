import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ProductGrid, ReviewCard } from "@/components/customer/catalog";
import { ArticleContent } from "@/components/customer/articleContent";
import { ServiceHighlights } from "@/components/customer/serviceHighlights";
import { Button, Chip, Chips, Copy, Loading, money, Notice, Panel, Photo, Screen, styles, useColors } from "@/components/customer/ui";
import { useAddProduct } from "@/hooks/useAddProduct";
import { useRequest } from "@/hooks/useRequest";
import { productService } from "@/services/productService";
import { reviewService } from "@/services/reviewService";

const loadNotable = () => productService.list({ limit: 4, sortKey: "averageRating", sortValue: "-1" });

const ProductDetail = ({ slug }: { slug: string }) => {
  const [photo, setPhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviewPage, setReviewPage] = useState(1);
  const [tab, setTab] = useState<"details" | "reviews">("details");
  const colors = useColors();
  const product = useRequest(useCallback(() => productService.detail(slug), [slug]));
  const id = product.data?._id;
  const reviews = useRequest(useCallback(() => id ? reviewService.listByProduct(id, reviewPage) : Promise.resolve(undefined), [id, reviewPage]));
  const { add, busy, feedback, failed } = useAddProduct();
  const item = product.data;
  const category = item?.categoryId?.slug;
  const related = useRequest(useCallback(() => category ? productService.list({ categorySlug: category, limit: 5, sortKey: "averageRating", sortValue: "-1" }) : Promise.resolve(undefined), [category]));
  const notable = useRequest(loadNotable);
  const suggestions = related.data?.data.filter((entry) => entry.slug !== slug).slice(0, 4) ?? [];
  const price = item?.discountedPrice ?? item?.price ?? 0;
  const featured = notable.data?.data.filter((entry) => entry.slug !== slug).slice(0, 3) ?? [];

  return <Screen title="Chi tiết món" footer={item && !product.loading && !product.error && <Button label={item.stock > 0 ? `Thêm vào giỏ · ${money(price * quantity)}` : "Hết hàng"}
    icon="shopping-outline" busy={!!busy} disabled={item.stock <= 0 || quantity > item.stock} onPress={() => void add(item, quantity)} />}>
    {product.loading ? <Loading /> : product.error || !item ? <Notice title="Không mở được món" text={product.error} action="Thử lại" onPress={product.reload} /> : <>
      <View style={detailStyles.image}><Photo source={item.images?.[photo]} label={item.name} /></View>
      {(item.images?.length ?? 0) > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={detailStyles.gallery}>
        {item.images.map((url, index) => <Pressable key={`${url}-${index}`} accessibilityRole="button"
          accessibilityLabel={`Xem ảnh ${index + 1}`} accessibilityState={{ selected: index === photo }}
          onPress={() => setPhoto(index)} style={[detailStyles.thumbnail, { borderColor: index === photo ? colors.primary : colors.border }]}>
          <Photo source={url} ratio={1} />
        </Pressable>)}
      </ScrollView>}
      <Copy variant="title">{item.name}</Copy>
      <View style={styles.row}><Copy variant="heading" tone="primary">{money(price)}</Copy><Copy tone="gold">{item.averageRating?.toFixed(1) ?? "0.0"}/5 · {item.numReviews ?? 0} đánh giá</Copy></View>
      {price < (item.originalPrice ?? item.price) && <Copy tone="muted" style={detailStyles.strike}>{money(item.originalPrice ?? item.price)}</Copy>}
      <Copy tone={item.stock > 0 ? "green" : "primary"} variant="label">{item.stock > 0 ? "Còn hàng" : "Hết hàng"}</Copy>
      {!!feedback && <View style={styles.row}><Copy tone={failed ? "primary" : "green"} accessibilityLiveRegion="polite" style={styles.flex}>{feedback}</Copy>
        {!failed && <Button label="Xem giỏ" mode="secondary" onPress={() => router.navigate("/cart")} />}</View>}
      {item.stock > 0 && <Panel style={styles.row}>
        <Copy variant="label">Số lượng</Copy>
        <View style={styles.row}>
          <Button label="Giảm số lượng" icon="minus" iconOnly mode="secondary" disabled={quantity <= 1} onPress={() => setQuantity(quantity - 1)} />
          <Copy accessibilityLiveRegion="polite">{quantity}</Copy>
          <Button label="Tăng số lượng" icon="plus" iconOnly mode="secondary" disabled={quantity >= item.stock} onPress={() => setQuantity(quantity + 1)} />
        </View>
      </Panel>}
      <Chips>
        <Chip title="Mô tả món" selected={tab === "details"} onPress={() => setTab("details")} />
        <Chip title={`Đánh giá (${item.numReviews ?? 0})`} selected={tab === "reviews"} onPress={() => setTab("reviews")} />
      </Chips>
      {tab === "details" ? <>
        {!!item.description && <Panel><Copy variant="heading">Giới thiệu món</Copy><ArticleContent html={item.description} /></Panel>}
        {!!item.ingredients && <Panel><Copy variant="heading">Thành phần</Copy><ArticleContent html={item.ingredients} /></Panel>}
        {!item.description && !item.ingredients && <Copy tone="muted">Thông tin món đang được cập nhật.</Copy>}
      </> : <>
      {reviews.loading ? <Loading /> : reviews.error ? <Notice title="Chưa tải được đánh giá" text={reviews.error} action="Thử lại" onPress={reviews.reload} />
        : reviews.data?.data.length ? reviews.data.data.map((review) => <Panel key={review._id}><ReviewCard review={review} /></Panel>) : <Copy tone="muted">Món này chưa có đánh giá.</Copy>}
      {(reviews.data?.totalPages ?? 0) > 1 && <View style={styles.row}>
        <Button label="Trang trước" mode="secondary" disabled={reviewPage <= 1} onPress={() => setReviewPage(reviewPage - 1)} />
        <Copy>{reviewPage}/{reviews.data?.totalPages}</Copy>
        <Button label="Trang sau" mode="secondary" disabled={reviewPage >= (reviews.data?.totalPages ?? 1)} onPress={() => setReviewPage(reviewPage + 1)} />
      </View>}
      </>}
      {!related.loading && !related.error && suggestions.length > 0 && <>
        <Copy variant="heading">Món ăn liên quan</Copy>
        <ProductGrid products={suggestions} onAdd={add} busy={busy} />
      </>}
      {!notable.loading && !notable.error && featured.length > 0 && <>
        <Copy variant="heading">Món nổi bật</Copy>
        <ProductGrid products={featured} onAdd={add} busy={busy} />
      </>}
      <ServiceHighlights />
    </>}
  </Screen>;
};
const detailStyles = StyleSheet.create({
  image: { borderRadius: 18, overflow: "hidden" },
  strike: { textDecorationLine: "line-through" },
  gallery: { gap: 8 },
  thumbnail: { width: 58, alignSelf: "flex-start", borderWidth: 2, borderRadius: 10, overflow: "hidden" },
});
const ProductDetailPage = () => {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <ProductDetail key={slug} slug={slug} />;
};

export default ProductDetailPage;
