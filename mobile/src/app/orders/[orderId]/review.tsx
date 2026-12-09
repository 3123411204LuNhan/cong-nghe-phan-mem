import type { ImagePickerAsset } from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { Button, Chip, Chips, Copy, Field, Loading, Notice, Panel, Photo, Screen, SignInRequired, styles } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useRequest } from "@/hooks/useRequest";
import { orderService } from "@/services/orderService";
import { reviewService } from "@/services/reviewService";
import { appendPhoto, pickPhotos } from "@/services/photoUpload";
import { useCustomerStore } from "@/stores/useCustomerStore";

interface Draft { rating: number; comment: string; images: ImagePickerAsset[] }
const initial: Draft = { rating: 5, comment: "", images: [] };

const OrderReview = () => {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { user, ready } = useCustomerStore();
  const request = useRequest(useCallback(() => user ? orderService.reviews(orderId) : Promise.resolve(undefined), [user, orderId]));
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [submitted, setSubmitted] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  const already = request.data?.reviews.map((review) => review.productId?._id) ?? [];
  const remaining = request.data?.order.items.filter((row) => row.productId?._id && !already.includes(row.productId._id) && !submitted.includes(row.productId._id)) ?? [];
  const update = (id: string, patch: Partial<Draft>) => setDrafts((old) => ({ ...old, [id]: { ...(old[id] ?? initial), ...patch } }));

  const submit = () => void run("submit", async () => {
    for (const { productId } of remaining) {
      const id = productId._id;
      const draft = drafts[id] ?? initial;
      const form = new FormData();
      form.append("productId", id);
      form.append("orderId", orderId);
      form.append("rating", String(draft.rating));
      form.append("comment", draft.comment.trim());
      draft.images.forEach((image) => appendPhoto(form, "images", image));
      await reviewService.create(form);
      setSubmitted((old) => [...old, id]);
    }
    router.replace({ pathname: "/orders/[orderId]/reviews", params: { orderId } });
  });

  return <Screen title="Đánh giá món ăn" footer={remaining.length > 0 && request.data?.order.orderStatus === "Delivered" &&
    <Button label="Gửi đánh giá" onPress={submit} disabled={!!busy} busy={busy === "submit"} />}>
    {!ready ? <Loading /> : !user ? <SignInRequired next={`/orders/${orderId}/review`} /> : request.loading ? <Loading />
      : request.error ? <Notice title="Không mở được đơn hàng" text={request.error} action="Thử lại" onPress={request.reload} />
      : request.data?.order.orderStatus !== "Delivered" ? <Notice title="Đơn hàng chưa được giao" text="Bạn có thể đánh giá sau khi nhận món." />
      : !remaining.length ? <Notice title="Bạn đã hoàn tất đánh giá" action="Xem đánh giá" onPress={() => router.replace({ pathname: "/orders/[orderId]/reviews", params: { orderId } })} />
      : remaining.map(({ productId }) => {
        const id = productId._id;
        const draft = drafts[id] ?? initial;
        return <Panel key={id}>
          <Copy variant="heading">{productId.name}</Copy>
          <Chips>{[1, 2, 3, 4, 5].map((rating) => <Chip key={rating} title={`${rating} sao`} selected={rating === draft.rating} onPress={() => update(id, { rating })} />)}</Chips>
          <Field label="Nhận xét (không bắt buộc)" multiline value={draft.comment} onChangeText={(comment) => update(id, { comment })} maxLength={1000} />
          {draft.images.map((image, index) => <View key={`${image.uri}-${index}`} style={styles.row}>
            <View style={{ width: 64 }}><Photo source={image.uri} ratio={1} label={`Ảnh đánh giá ${index + 1}`} /></View>
            <Button label={`Xóa ảnh ${index + 1}`} mode="ghost" disabled={!!busy} onPress={() => update(id, { images: draft.images.filter((_, i) => i !== index) })} />
          </View>)}
          <Button label={`Thêm ảnh (${draft.images.length}/5)`} icon="image-outline" mode="secondary" disabled={draft.images.length >= 5 || !!busy} onPress={() => void run(id, async () => {
            const images = await pickPhotos(5 - draft.images.length);
            if (images.some((image) => (image.fileSize ?? image.file?.size ?? 0) > 5 * 1024 * 1024)) throw new Error("Mỗi ảnh phải nhỏ hơn 5 MB.");
            update(id, { images: [...draft.images, ...images] });
          })} />
        </Panel>;
      })}
    {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
  </Screen>;
};
export default OrderReview;
