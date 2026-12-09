import { router } from "expo-router";
import { Linking, View } from "react-native";
import { Button, Copy, Panel, Photo, Screen } from "@/components/customer/ui";
import { ServiceHighlights } from "@/components/customer/serviceHighlights";

const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE || "0785468567";

const About = () => <Screen title="Về chúng tôi">
  <View style={{ borderRadius: 18, overflow: "hidden" }}>
    <Photo source={require("@/assets/images/quan_an_dac_san_ba_mien.png")} label="Quán ăn Đặc Sản Ba Miền" ratio={16 / 9} />
  </View>
  <Copy variant="title">Đặc Sản Ba Miền</Copy>
  <Copy tone="muted">Món ngon từ miền Bắc, miền Trung và miền Nam.</Copy>
  <Panel>
    <Copy variant="heading">Câu chuyện của chúng tôi</Copy>
    <Copy>Đặc Sản Ba Miền bắt đầu từ mong muốn giúp mọi người dễ dàng thưởng thức một bữa ăn nóng hổi dù bận rộn. Dự án kết nối những người yêu ẩm thực với những món quen từ Bắc, Trung và Nam.</Copy>
  </Panel>
  <Copy variant="heading">Giá trị cốt lõi</Copy>
  <ServiceHighlights />
  <Panel>
    <Copy variant="heading">Khám phá món ngon ba miền</Copy>
    <Copy>Từ bún chả Hà Nội, bún bò Huế đến cơm tấm Sài Gòn, xem thực đơn hoặc tìm hiểu câu chuyện đằng sau từng món.</Copy>
    <Button label="Khám phá thực đơn" onPress={() => router.navigate("/products")} />
    <Button label="Đọc cẩm nang ẩm thực" mode="secondary" onPress={() => router.push("/blogs")} />
  </Panel>
  <Panel>
    <Copy variant="heading">Liên hệ</Copy>
    <Button label="Chat với cửa hàng" icon="chat-outline" mode="secondary" onPress={() => router.push("/chat")} />
    <Button label={`Gọi ${supportPhone}`} icon="phone-outline" mode="ghost" onPress={() => { void Linking.openURL(`tel:${supportPhone}`).catch(console.error); }} />
  </Panel>
</Screen>;
export default About;
