import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ProductGrid } from "@/components/customer/catalog";
import { PromotionBanner } from "@/components/customer/promotionBanner";
import { ServiceHighlights } from "@/components/customer/serviceHighlights";
import {
  Button,
  Chip,
  Chips,
  Copy,
  Icon,
  Loading,
  Notice,
  Screen,
  banner,
  logo,
  styles,
  useColors,
} from "@/components/customer/ui";
import { useAddProduct } from "@/hooks/useAddProduct";
import { useCategoryList } from "@/hooks/useCategoryList";
import { useRequest } from "@/hooks/useRequest";
import { productService } from "@/services/productService";
import { promotionService } from "@/services/promotionService";

const Home = () => {
  const c = useColors();
  const [categorySlug, setCategorySlug] = useState("");
  const loadPopular = useCallback(
    () =>
      productService.list({
        categorySlug,
        sortKey: "averageRating",
        sortValue: "-1",
        limit: 8,
      }),
    [categorySlug],
  );
  const popular = useRequest(loadPopular);
  const categories = useCategoryList("products");
  const highlight = useRequest(promotionService.highlight);
  const { add, busy } = useAddProduct();
  const catalogueError = categories.error && popular.error;
  const reloadHome = () => {
    categories.reload();
    popular.reload();
    highlight.reload();
  };

  return (
    <Screen tab>
      <View style={homeStyles.top}>
        <View style={homeStyles.brand}>
          <Image source={logo} style={homeStyles.logo} contentFit="contain" />
          <View style={styles.flex}>
            <Copy variant="label">Đặc Sản Ba Miền</Copy>
            <Copy variant="small" tone="muted">
              Ẩm thực Việt Nam
            </Copy>
          </View>
        </View>
        <Button
          label="Hỗ trợ"
          icon="chat-outline"
          mode="secondary"
          iconOnly
          onPress={() => router.push("/chat")}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tìm món ăn"
        onPress={() =>
          router.navigate({ pathname: "/products", params: { search: "1" } })
        }
        style={({ pressed }) => [
          homeStyles.search,
          {
            backgroundColor: c.surface,
            borderColor: c.border,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Icon name="magnify" color={c.primary} />
        <Copy tone="muted">Tìm món bạn đang thèm...</Copy>
      </Pressable>

      <View style={[homeStyles.hero, { backgroundColor: c.hero }]}>
        <Image
          source={banner}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="right center"
        />
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: c.heroOverlay }]}
        />
        <View style={homeStyles.heroContent}>
          <Copy variant="label" tone="heroGold">
            BẮC · TRUNG · NAM
          </Copy>
          <Copy variant="display" tone="heroInk">
            Đậm vị quê nhà
          </Copy>
          <Copy tone="heroInk">Tìm món quen, thử vị mới từ ba miền.</Copy>
          {!!highlight.data && <PromotionBanner promotion={highlight.data} />}
          <View style={homeStyles.heroAction}>
            <Button
              label="Khám phá thực đơn"
              icon="arrow-right"
              onPress={() => router.navigate("/products")}
            />
          </View>
        </View>
      </View>

      <ServiceHighlights />
      {!!catalogueError && (
        <Notice
          title="Chưa tải được danh mục và thực đơn"
          text={catalogueError}
          action="Thử lại"
          onPress={reloadHome}
        />
      )}
      {!catalogueError && (
        <>
          <View style={homeStyles.section}>
            <View style={styles.row}>
              <Copy variant="heading">Danh mục món</Copy>
              <Button
                label="Xem tất cả"
                mode="ghost"
                onPress={() =>
                  router.navigate({
                    pathname: "/products",
                    params: { category: "", search: "" },
                  })
                }
              />
            </View>
            {!!categories.error && (
              <Notice
                title="Không tải được danh mục"
                action="Thử lại"
                onPress={categories.reload}
              />
            )}
            {categories.loading ? (
              <Loading />
            ) : (
              !categories.error && (
                <Chips>
                  <Chip
                    title="Tất cả"
                    selected={!categorySlug}
                    onPress={() => setCategorySlug("")}
                  />
                  {categories.data?.map((category) => (
                    <Chip
                      key={category._id}
                      title={category.name}
                      selected={categorySlug === category.slug}
                      onPress={() => setCategorySlug(category.slug)}
                    />
                  ))}
                </Chips>
              )
            )}
          </View>

          <View style={homeStyles.section}>
            <View style={styles.row}>
              <Copy variant="heading">Món được yêu thích</Copy>
              <Button
                label="Xem thực đơn"
                mode="ghost"
                onPress={() =>
                  router.navigate({
                    pathname: "/products",
                    params: { category: categorySlug, search: "" },
                  })
                }
              />
            </View>
            {popular.loading ? (
              <Loading />
            ) : popular.error ? (
              <Notice
                title="Chưa tải được thực đơn"
                text={popular.error}
                action="Thử lại"
                onPress={reloadHome}
              />
            ) : popular.data?.data.length ? (
              <ProductGrid
                products={popular.data.data}
                onAdd={add}
                busy={busy}
              />
            ) : (
              <Notice title="Danh mục chưa có món" />
            )}
          </View>
        </>
      )}
      <View style={homeStyles.section}>
        <Copy variant="heading">Khám phá thêm</Copy>
        <Chips>
          <Button
            label="Món đang ưu đãi"
            icon="tag-outline"
            mode="secondary"
            onPress={() =>
              router.navigate({
                pathname: "/products",
                params: { promotion: "1" },
              })
            }
          />
          <Button
            label="Cẩm nang ẩm thực"
            icon="book-open-variant-outline"
            mode="secondary"
            onPress={() => router.push("/blogs")}
          />
          <Button
            label="Về chúng tôi"
            mode="secondary"
            onPress={() => router.push("/about")}
          />
        </Chips>
      </View>
    </Screen>
  );
};

const homeStyles = StyleSheet.create({
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brand: { flexDirection: "row", gap: 10, alignItems: "center", flex: 1 },
  logo: { width: 48, height: 48, borderRadius: 12 },
  search: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  hero: { borderRadius: 22, overflow: "hidden" },
  heroContent: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 10,
    maxWidth: 440,
  },
  heroAction: { alignSelf: "flex-start", marginTop: 6 },
  section: { gap: 10 },
});
export default Home;
