import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ReviewCard } from "@/components/customer/catalog";
import { Loading, Notice, Panel, Screen, SignInRequired } from "@/components/customer/ui";
import { useRequest } from "@/hooks/useRequest";
import { customerService } from "@/services/customerService";
import { useCustomerStore } from "@/stores/useCustomerStore";

const OrderReviews = () => {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { user, ready } = useCustomerStore();
  const request = useRequest(useCallback(() => user ? customerService.orderReviews(orderId) : Promise.resolve(undefined), [user, orderId]));
  return <Screen title="Đánh giá của tôi">
    {!ready ? <Loading /> : !user ? <SignInRequired next={`/orders/${orderId}/reviews`} /> : request.loading ? <Loading />
      : request.error ? <Notice title="Không tải được đánh giá" text={request.error} action="Thử lại" onPress={request.reload} />
      : request.data?.reviews.length ? request.data.reviews.map((review) => <Panel key={review._id}><ReviewCard review={review} /></Panel>)
      : <Notice title="Bạn chưa đánh giá đơn hàng này" />}
  </Screen>;
};
export default OrderReviews;
