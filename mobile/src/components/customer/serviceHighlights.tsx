import { StyleSheet, View } from "react-native";
import { Copy, Icon, Panel, styles, useColors, type IconName } from "./ui";

const services: { icon: IconName; title: string; description: string }[] = [
  { icon: "truck-fast-outline", title: "Giao hàng nhanh", description: "Giao hàng trong 30 phút" },
  { icon: "shield-check-outline", title: "An toàn vệ sinh", description: "Đảm bảo chất lượng" },
  { icon: "clock-outline", title: "Mở cửa 7/7", description: "Phục vụ 7:00 – 22:00" },
  { icon: "headset", title: "Hỗ trợ 24/7", description: "Đội ngũ chuyên nghiệp" },
];

export const ServiceHighlights = () => {
  const colors = useColors();
  return <View style={serviceStyles.grid}>
    {services.map(({ icon, title, description }) => <Panel key={title} style={serviceStyles.card}>
      <Icon name={icon} color={colors.primary} />
      <View style={styles.flex}>
        <Copy variant="label">{title}</Copy>
        <Copy variant="small" tone="muted">{description}</Copy>
      </View>
    </Panel>)}
  </View>;
};

const serviceStyles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { flexBasis: "47%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 8, padding: 10 },
});
