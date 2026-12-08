import { router } from "expo-router";
import { Linking, View } from "react-native";
import { Button, Copy, Panel, Photo, Screen } from "@/components/customer/ui";

const About = () => <Screen title="Về chúng tôi">
  <View style={{ borderRadius: 18, overflow: "hidden" }}>
    <Photo source={require("@/assets/images/quan_an_dac_san_ba_mien.png")} label="Quán ăn Đặc Sản Ba Miền" ratio={16 / 9} />
  </View>
  <Copy variant="title">Đặc Sản Ba Miền</Copy>
  <Copy tone="muted">Món ngon từ miền Bắc, miền Trung và miền Nam.</Copy>
  <Panel>
    <Copy variant="heading">Hương vị Việt trong từng món</Copy>
    <Copy>Từ phở và bún chả miền Bắc, bún bò và mì Quảng miền Trung đến bánh xèo và cơm tấm miền Nam, thực đơn giới thiệu những món ăn quen thuộc của ba miền Việt Nam.</Copy>
    <Button label="Khám phá thực đơn" onPress={() => router.navigate("/products")} />
  </Panel>
  <Panel>
    <Copy variant="heading">Liên hệ</Copy>
    <Button label="Chat với cửa hàng" icon="chat-outline" mode="secondary" onPress={() => router.push("/chat")} />
    <Button label="Gọi 078 546 8567" icon="phone-outline" mode="ghost" onPress={() => { void Linking.openURL("tel:0785468567").catch(console.error); }} />
  </Panel>
</Screen>;
export default About;
