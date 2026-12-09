import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { plainText } from "@/components/customer/richText";
import { Button, Chip, Chips, Copy, date, Field, Loading, Notice, Panel, Photo, Screen, styles } from "@/components/customer/ui";
import { useRequest } from "@/hooks/useRequest";
import { useAction } from "@/hooks/useAction";
import { useCategoryList } from "@/hooks/useCategoryList";
import { blogService } from "@/services/blogService";
import type { Blog } from "@/types/customer";

const Blogs = () => {
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const categories = useCategoryList("blogs");
  return <Screen title="Cẩm nang ẩm thực">
    <Copy variant="title">Chuyện món Việt</Copy>
    <Field label="Tìm bài viết" value={query} onChangeText={setQuery} placeholder="Nhập tên món hoặc chủ đề" returnKeyType="search" onSubmitEditing={() => setKeyword(query.trim())} />
    <Button label="Tìm bài viết" icon="magnify" mode="secondary" onPress={() => setKeyword(query.trim())} />
    <Chips>
      <Chip title="Tất cả" selected={!category} onPress={() => setCategory("")} />
      {categories.data?.map((topic) => <Chip key={topic._id} title={topic.name} selected={category === topic.slug} onPress={() => setCategory(topic.slug)} />)}
    </Chips>
    {!!categories.error && <Notice title="Không tải được chuyên mục" action="Thử lại" onPress={categories.reload} />}
    <BlogFeed key={JSON.stringify([category, keyword])} category={category} keyword={keyword} onClear={() => {
      setQuery(""); setKeyword(""); setCategory("");
    }} />
  </Screen>;
};

const BlogFeed = ({ keyword, category, onClear }: { keyword: string; category: string; onClear: () => void }) => {
  const filtered = !!(category || keyword);
  const [page, setPage] = useState(1);
  const [extra, setExtra] = useState<{ page: number; totalPages: number; posts: Blog[] }>();
  const { busy, error, run } = useAction();
  const articles = useRequest(useCallback(() => blogService.list(keyword, category, page), [keyword, category, page]));
  const posts = articles.data?.data ?? [];
  const visiblePosts = filtered ? posts : [...posts, ...(extra?.posts ?? [])]
    .sort((first, second) => Number(second.featured) - Number(first.featured));
  const uniquePosts = [...new Map(visiblePosts.map((post) => [post._id, post])).values()];
  const hasMore = (extra?.page ?? 1) < (extra?.totalPages ?? articles.data?.totalPages ?? 1);
  const loadMore = () => void run("load", async () => {
    const nextPage = (extra?.page ?? 1) + 1;
    const result = await blogService.list("", "", nextPage);
    setExtra({ page: nextPage, totalPages: result.totalPages, posts: [...(extra?.posts ?? []), ...result.data] });
  });

  return <>
    {articles.loading ? <Loading /> : articles.error ? <Notice title="Không tải được bài viết" text={articles.error} action="Thử lại" onPress={articles.reload} />
      : uniquePosts.length ? uniquePosts.map((article) => <Pressable key={article._id} accessibilityRole="link" accessibilityLabel={article.title}
        style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })} onPress={() => router.push({ pathname: "/blog/[slug]", params: { slug: article.slug } })}>
        <Panel style={blogStyles.card}><Photo source={article.imageUrl} ratio={16 / 9} />
          <View style={blogStyles.body}>
            {(article.featured || article.blogCategoryId) && <Copy variant="label" tone="primary">{article.featured ? "Nổi bật" : article.blogCategoryId?.name}</Copy>}
            <Copy variant="heading">{article.title}</Copy>
            <Copy numberOfLines={2} tone="muted">{plainText(article.content)}</Copy>
            <Copy variant="small" tone="muted">{date(article.publishedAt ?? article.createdAt)}</Copy>
          </View>
        </Panel>
      </Pressable>) : <Notice title="Chưa tìm thấy bài viết" action={filtered ? "Xóa tìm kiếm" : undefined} onPress={onClear} />}
    {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
    {!filtered && hasMore && <View style={{ alignSelf: "center", marginTop: 12 }}>
      <Button label="Xem thêm bài viết" mode="secondary" busy={!!busy} onPress={loadMore} />
    </View>}
    {filtered && (page > 1 || (articles.data?.totalPages ?? 0) > 1) && <View style={styles.row}>
      <Button label="Trang trước" mode="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
      <Copy>{page}/{articles.data?.totalPages ?? "…"}</Copy>
      <Button label="Trang sau" mode="secondary" disabled={page >= (articles.data?.totalPages ?? 1)} onPress={() => setPage(page + 1)} />
    </View>}
  </>;
};
const blogStyles = StyleSheet.create({ card: { padding: 0, gap: 0, overflow: "hidden" }, body: { padding: 14, gap: 6 } });
export default Blogs;
