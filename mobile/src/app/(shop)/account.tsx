import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { confirmAction } from "@/components/customer/confirm";
import { Button, Copy, Icon, Loading, Panel, Screen, logo, styles, useColors, type IconName } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { useCustomerStore } from "@/stores/useCustomerStore";

const links: { path: Href; title: string; icon: IconName; member?: boolean }[] = [
  { path: "/orders", title: "Đơn hàng của tôi", icon: "receipt-text-outline", member: true },
  { path: "/vouchers", title: "Voucher của tôi", icon: "ticket-percent-outline", member: true },
  { path: "/profile", title: "Hồ sơ cá nhân", icon: "account-edit-outline", member: true },
  { path: "/blogs", title: "Cẩm nang ẩm thực", icon: "book-open-variant-outline" },
  { path: "/chat", title: "Hỗ trợ khách hàng", icon: "chat-outline" },
  { path: "/about", title: "Về Đặc Sản Ba Miền", icon: "information-outline" },
];

const Account = () => {
  const { user, ready, logout } = useCustomerStore();
  const { busy, error, run } = useAction();
  const c = useColors();

  return <Screen tab>
    <Copy variant="title">Tài khoản</Copy>
    {!ready ? <Loading /> : <Panel>
      <View style={accountStyles.profile}>
        <Image source={user?.avatarUrl || logo} style={accountStyles.avatar} contentFit="cover" />
        <View style={styles.flex}>
          <Copy variant="heading">{user?.displayName ?? "Chào bạn!"}</Copy>
          <Copy tone="muted" variant="small">{user?.email ?? "Đăng nhập để đặt món và theo dõi đơn hàng."}</Copy>
        </View>
      </View>
      {!user && <Button label="Đăng nhập" onPress={() => router.push("/signin")} />}
    </Panel>}
    <Panel style={accountStyles.menu}>
      {links.map((link) => <Pressable key={String(link.path)} accessibilityRole="link" onPress={() => router.push(link.path)}
        style={({ pressed }) => [accountStyles.link, { borderBottomColor: c.border, opacity: pressed ? 0.65 : 1 }]}>
        <Icon name={link.icon} color={c.primary} />
        <Copy variant="label" style={styles.flex}>{link.title}</Copy>
        {link.member && !user && <Icon name="lock-outline" color={c.muted} size={18} />}
        <Icon name="chevron-right" color={c.muted} />
      </Pressable>)}
    </Panel>
    {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
    {!!user && <Button label="Đăng xuất" icon="logout" mode="ghost" busy={!!busy}
      onPress={() => confirmAction("Đăng xuất khỏi tài khoản?", () => void run("logout", logout))} />}
  </Screen>;
};

const accountStyles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  menu: { gap: 0, paddingVertical: 4 },
  link: { flexDirection: "row", minHeight: 54, alignItems: "center", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
export default Account;
