import { useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { useCallback } from "react";
import { Platform, Share, View } from "react-native";
import { ArticleContent } from "@/components/customer/articleContent";
import { ProductGrid } from "@/components/customer/catalog";
import { Button, Copy, date, Loading, Notice, Photo, Screen } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useToast } from "@/hooks/useToast";
import { useAddProduct } from "@/hooks/useAddProduct";
import { useRequest } from "@/hooks/useRequest";
import { blogService } from "@/services/blogService";
import { webUrl } from "@/services/client";

const Article = () => {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const article = useRequest(useCallback(() => blogService.detail(slug), [slug]));
  const { add, busy, feedback, failed } = useAddProduct();
  const share = useAction();
  const { showToast } = useToast();
  const content = article.data;

  return <Screen title="Cẩm nang ẩm thực">
    {article.loading ? <Loading /> : article.error || !content ? <Notice title="Không mở được bài viết" text={article.error} action="Thử lại" onPress={article.reload} /> : <>
      {!!content.blogCategoryId && <Copy variant="label" tone="primary">{content.blogCategoryId.name}</Copy>}
      <Copy variant="title">{content.title}</Copy>
      <Copy variant="small" tone="muted">{content.authorId?.userId?.displayName ?? "Ban biên tập"} · {date(content.publishedAt ?? content.createdAt)}</Copy>
      <Button label="Chia sẻ bài viết" icon="share-variant-outline" mode="secondary" busy={!!share.busy} onPress={() => void share.run("share", async () => {
        const url = new URL(`/blog/${encodeURIComponent(content.slug)}`, webUrl).href;
        if (Platform.OS !== "web") {
          try {
            await Share.share({ message: `${content.title}\n${url}` });
          } catch {
            if (!await Clipboard.setStringAsync(url)) throw new Error("Không thể sao chép liên kết bài viết.");
            showToast("Đã sao chép liên kết bài viết", "success");
          }
        } else if (navigator.share) {
          await navigator.share({ title: content.title, url });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          showToast("Đã sao chép liên kết bài viết", "success");
        } else {
          throw new Error("Thiết bị chưa hỗ trợ chia sẻ liên kết.");
        }
      })} />
      {!!share.error && <Copy tone="primary" accessibilityRole="alert">{share.error}</Copy>}
      <View style={{ borderRadius: 16, overflow: "hidden" }}><Photo source={content.imageUrl} label={content.title} ratio={16 / 9} /></View>
      <ArticleContent html={content.content} />
      {!!content.relatedProducts?.length && <>
        <Copy variant="heading">Món ăn liên quan</Copy>
        {!!feedback && <Copy tone={failed ? "primary" : "green"} accessibilityLiveRegion="polite">{feedback}</Copy>}
        <ProductGrid products={content.relatedProducts} onAdd={add} busy={busy} />
      </>}
    </>}
  </Screen>;
};
export default Article;
