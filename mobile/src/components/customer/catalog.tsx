import { router } from "expo-router";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Button, Copy, Icon, Photo, money, styles, useColors } from "./ui";
import type { Product, Review } from "@/types/customer";

export const ProductGrid = ({ products, onAdd, busy }: {
  products: Product[]; onAdd?: (product: Product) => void; busy?: string;
}) => {
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 350 || fontScale > 1.3 ? 1 : width >= 760 ? 3 : 2;
  return <View style={catalogStyles.grid}>
    {products.map((product) => <View key={product._id} style={{ width: columns === 1 ? "100%" : columns === 2 ? "48.5%" : "32%" }}>
      <ProductCard product={product} onAdd={onAdd} busy={busy === product._id} />
    </View>)}
  </View>;
};

export const ProductCard = ({ product, busy, onAdd }: { product: Product; busy?: boolean; onAdd?: (product: Product) => void }) => {
  const c = useColors();
  const price = product.discountedPrice ?? product.price;
  const original = product.originalPrice ?? product.price;
  const inStock = product.stock > 0;
  const discountPercent = original > price ? Math.round(((original - price) / original) * 100) : 0;
  return <View style={[catalogStyles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
    {discountPercent > 0 && <View style={catalogStyles.badge}>
      <Copy variant="small" tone="primary">- {discountPercent}%</Copy>
    </View>}
    <Pressable accessibilityRole="link" accessibilityLabel={product.name} onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: product.slug } })}
      style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }, styles.flex]}>
      <Photo source={product.images?.[0]} />
      <View style={catalogStyles.details}>
        <Copy variant="label">{product.name}</Copy>
        <View style={catalogStyles.rating}>
          <Icon name="star" color={c.gold} size={16} />
          <Copy variant="small" tone="muted">{product.averageRating?.toFixed(1) ?? "0.0"}</Copy>
          {!inStock && <Copy variant="small" tone="primary">Hết hàng</Copy>}
        </View>
      </View>
    </Pressable>
    <View style={catalogStyles.pricing}>
      <View style={catalogStyles.price}>
        <Copy variant="label" tone="primary">{money(price)}</Copy>
        {price < original && <Copy variant="small" tone="muted" style={catalogStyles.strike}>{money(original)}</Copy>}
        {discountPercent > 0 && <Copy variant="small" tone="muted">SALE</Copy>}
      </View>
      {!!onAdd && <Button label={`Thêm ${product.name} vào giỏ`} icon="plus" iconOnly mode="secondary" busy={busy} disabled={!inStock} onPress={() => onAdd(product)} />}
    </View>
  </View>;
};

export const ReviewCard = ({ review }: { review: Review }) => <View style={catalogStyles.review}>
  <Copy variant="label">{review.customerId?.userId?.displayName ?? review.productId?.name ?? "Khách hàng"}</Copy>
  <Copy tone="gold" variant="small">{review.rating}/5 sao</Copy>
  {!!review.comment && <Copy>{review.comment}</Copy>}
  {review.images?.map((url) => <Photo key={url} source={url} label="Ảnh đánh giá món ăn" />)}
  {!!review.adminReply?.content && <View style={catalogStyles.reply}><Copy variant="label">Phản hồi từ cửa hàng</Copy><Copy tone="muted">{review.adminReply.content}</Copy></View>}
</View>;

const catalogStyles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  card: { flex: 1, borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  details: { padding: 10, gap: 4 },
  rating: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 },
  pricing: { paddingHorizontal: 10, paddingBottom: 8, alignItems: "center", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 4 },
  price: { flexShrink: 1 },
  strike: { textDecorationLine: "line-through" },
  review: { gap: 8 },
  reply: { paddingStart: 12, gap: 4 },
  badge: { position: "absolute", top: 8, left: 8, backgroundColor: "rgba(181,28,0,0.95)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 12 },
});
