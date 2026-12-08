import { router } from "expo-router";
import { Notice, Screen } from "@/components/customer/ui";

const NotFound = () => <Screen title="Không tìm thấy">
  <Notice title="Trang này không có sẵn" text="Đường dẫn có thể đã thay đổi." action="Về trang chủ" onPress={() => router.replace("/")} />
</Screen>;
export default NotFound;
