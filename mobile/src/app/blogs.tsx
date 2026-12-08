import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { plainText } from "@/components/customer/richText";
import { Button, Chip, Chips, Copy, date, Field, Loading, Notice, Panel, Photo, Screen, styles } from "@/components/customer/ui";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";

const Blogs = () => {
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [displayed, setDisplayed] = useState<any[]>([]);
  const categories = useRequest(customerService.blogCategories);
  const articles = useRequest(useCallback(() => customerService.blogs(keyword, category, page), [keyword, category, page]));
  const posts = articles.data?.data ?? [];
  const visiblePosts = category || keyword ? posts : [...posts].sort((first, second) => Number(second.featured) - Number(first.featured));
  const select = (slug: string) => { setCategory(slug); setPage(1); setDisplayed([]); };
  const search = () => { setKeyword(query.trim()); setPage(1); setDisplayed([]); };

  useEffect(() => {
    setDisplayed(posts);
  }, [posts]);

  const loadMore = () => {
    if (page >= (articles.data?.totalPages ?? 1)) return;
    setPage((p) => p + 1);
  };

  useEffect(() => {
    const data = articles.data?.data;
    if (page > 1 && data) setDisplayed((prev) => [...prev, ...data]);
  }, [page, articles.data?.data]);

  const hasMore = page < (articles.data?.totalPages ?? 1);

  return <Screen title="Cẩm nang ẩm thực">
    <Copy variant="title">Chuyện món Việt</Copy>
    <Field label="Tìm bài viết" value={query} onChangeText={setQuery} placeholder="Nhập tên món hoặc chủ đề" returnKeyType="search" onSubmitEditing={search} />
    <Button label="Tìm bài viết" icon="magnify" mode="secondary" onPress={search} />
    <Chips>
      <Chip title="Tất cả" selected={!category} onPress={() => select("")} />
      {categories.data?.map((topic) => <Chip key={topic._id} title={topic.name} selected={category === topic.slug} onPress={() => select(topic.slug)} />)}
    </Chips>
    {articles.loading ? <Loading /> : articles.error ? <Notice title="Không tải được bài viết" text={articles.error} action="Thử lại" onPress={() => { articles.reload(); categories.reload(); }} />
      : (category || keyword ? visiblePosts : displayed).length ? (category || keyword ? visiblePosts : displayed).map((article) => <Pressable key={article._id} accessibilityRole="link" accessibilityLabel={article.title}
        style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })} onPress={() => router.push({ pathname: "/blog/[slug]", params: { slug: article.slug } })}>
        <Panel style={blogStyles.card}><Photo source={article.imageUrl} ratio={16 / 9} />
          <View style={blogStyles.body}>
            {(article.featured || article.blogCategoryId) && <Copy variant="label" tone="primary">{article.featured ? "Nổi bật" : article.blogCategoryId?.name}</Copy>}
            <Copy variant="heading">{article.title}</Copy>
            <Copy numberOfLines={2} tone="muted">{plainText(article.content)}</Copy>
            <Copy variant="small" tone="muted">{date(article.publishedAt ?? article.createdAt)}</Copy>
          </View>
        </Panel>
      </Pressable>) : <Notice title="Chưa tìm thấy bài viết" action="Xóa tìm kiếm" onPress={() => { setQuery(""); setKeyword(""); select(""); }} />}
    {!category && !keyword && hasMore && <View style={{ alignSelf: "center", marginTop: 12 }}>
      <Button label="Xem thêm bài viết" mode="secondary" onPress={loadMore} />
    </View>}
    {category || keyword ? (articles.data?.totalPages ?? 0) > 1 && <View style={styles.row}>
      <Button label="Trang trước" mode="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
      <Copy>{page}/{articles.data?.totalPages}</Copy>
      <Button label="Trang sau" mode="secondary" disabled={page >= (articles.data?.totalPages ?? 1)} onPress={() => setPage(page + 1)} />
    </View> : null}
  </Screen>;
};
const blogStyles = StyleSheet.create({ card: { padding: 0, gap: 0, overflow: "hidden" }, body: { padding: 14, gap: 6 } });
export default Blogs;
