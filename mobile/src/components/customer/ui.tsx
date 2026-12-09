import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Image, type ImageSource } from "expo-image";
import { router } from "expo-router";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View, type ColorValue, type TextInputProps, type TextProps, type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { palettes } from "@/constants/customerTheme";
import { webUrl } from "@/services/client";
import { localPhoto } from "./localPhoto";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
export const useColors = () => palettes[useColorScheme() === "dark" ? "dark" : "light"];
export const money = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + " ₫";
export const date = (value: string) => new Date(value).toLocaleDateString("vi-VN");
export const logo = require("@/assets/images/customer-icon.png");
export const banner = require("@/assets/images/customer-hero.webp");

export const Icon = ({ name, color, size = 22 }: { name: IconName; color?: ColorValue; size?: number }) => {
  const colors = useColors();
  return <MaterialCommunityIcons name={name} size={size} color={typeof color === "number" ? colors.ink : color ?? colors.ink} accessible={false} importantForAccessibility="no" />;
};

export const Copy = ({ variant = "body", tone = "ink", style, ...props }: TextProps & {
  variant?: "display" | "title" | "heading" | "body" | "small" | "label";
  tone?: "ink" | "muted" | "primary" | "green" | "gold" | "heroInk" | "heroGold";
}) => {
  const colors = useColors();
  const heading = ["display", "title", "heading"].includes(variant);
  return <Text accessibilityRole={heading ? "header" : undefined} {...props} style={[styles[variant], { color: colors[tone] }, style]} />;
};

export const Button = ({ label, onPress, icon, mode = "primary", busy, disabled, iconOnly, selected }: {
  label: string; onPress: () => void; icon?: IconName; mode?: "primary" | "secondary" | "ghost";
  busy?: boolean; disabled?: boolean; iconOnly?: boolean; selected?: boolean;
}) => {
  const c = useColors();
  const bg = mode === "primary" ? c.primary : mode === "secondary" || selected ? c.tint : "transparent";
  const fg = mode === "primary" ? c.onPrimary : c.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy, selected }}
    disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, iconOnly && styles.square,
      { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.72 : 1 }]}>
    {busy ? <ActivityIndicator color={fg} /> : icon && <Icon name={icon} color={fg} />}
    {!iconOnly && <Copy variant="label" style={{ color: fg, flexShrink: 1, textAlign: "center" }}>{label}</Copy>}
  </Pressable>;
};

export const Header = ({ title, right }: { title: string; right?: ReactNode }) => {
  const goBack = () => router.canGoBack() ? router.back() : router.replace("/");
  return <View style={styles.header}>
    <Button label="Quay lại" icon="arrow-left" mode="ghost" iconOnly onPress={goBack} />
    <Copy variant="heading" style={styles.flex}>{title}</Copy>
    {right}
  </View>;
};

export const Screen = ({ children, title, footer, tab = false, scroll = true }: {
  children: ReactNode; title?: string; footer?: ReactNode; tab?: boolean; scroll?: boolean;
}) => {
  const c = useColors();
  return <SafeAreaView edges={tab ? ["top", "left", "right"] : ["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: c.background }]}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {title && <Header title={title} />}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>{children}</ScrollView> : children}
      {footer && <View style={[styles.footer, { backgroundColor: c.surface, borderColor: c.border }]}>{footer}</View>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
};

export const Panel = ({ style, ...props }: ViewProps) => {
  const c = useColors();
  return <View {...props} style={[styles.panel, { backgroundColor: c.surface, borderColor: c.border }, style]} />;
};

export const Photo = ({ source, label, ratio = 4 / 3 }: { source?: string | number | ImageSource; label?: string; ratio?: number }) => {
  const c = useColors();
  const [failed, setFailed] = useState<typeof source>();
  const isLocalPath = typeof source === "string" && source.startsWith("/") && !source.startsWith("//");
  const resolved = isLocalPath ? localPhoto(source) ?? `${webUrl}${source}` : source;
  const fallback = isLocalPath && Platform.OS === "web" && webUrl ? `${webUrl}${source}` : banner;
  return <Image source={(failed && failed === source ? fallback : resolved) || banner}
    onError={() => setFailed(source)} accessibilityLabel={label} accessible={!!label} contentFit="cover"
    style={{ width: "100%", aspectRatio: ratio, backgroundColor: c.tint }} cachePolicy="memory-disk" />;
};

export const Field = ({ label, error, style, ...props }: TextInputProps & { label: string; error?: string }) => {
  const c = useColors();
  return <View style={styles.field}>
    <Copy variant="label">{label}</Copy>
    <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} {...props}
      style={[styles.input, { color: c.ink, borderColor: error ? c.primary : c.border, backgroundColor: c.surface }, props.multiline && styles.multiline, style]} />
    {!!error && <Copy tone="primary" variant="small" accessibilityRole="alert">{error}</Copy>}
  </View>;
};

export const Notice = ({ title, text, icon = "information-outline", action, onPress }: {
  title: string; text?: string; icon?: IconName; action?: string; onPress?: () => void;
}) => (
  <Panel style={styles.notice}>
    <Icon name={icon} size={32} />
    <Copy variant="heading" style={styles.center}>{title}</Copy>
    {!!text && <Copy tone="muted" style={styles.center}>{text}</Copy>}
    {!!action && !!onPress && <Button label={action} mode="secondary" onPress={onPress} />}
  </Panel>
);

export const Loading = () => {
  const c = useColors();
  return <View accessibilityRole="progressbar" accessibilityLabel="Đang tải" style={styles.notice}>
    <ActivityIndicator color={c.primary} /><Copy tone="muted">Đang tải...</Copy>
  </View>;
};

export const Chips = ({ children }: { children: ReactNode }) => <View style={styles.chips}>{children}</View>;

export const ToastContainer = ({ toasts, dismissToast }: {
  toasts: { id: string; message: string; type: "success" | "error" }[];
  dismissToast: (id: string) => void;
}) => {
  const c = useColors();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 80, right: 16, left: 16, zIndex: 1000, alignItems: "flex-end" }}>
      {toasts.map((toast) => (
        <Panel key={toast.id} style={[styles.toast, { borderColor: toast.type === "success" ? c.green : c.primary, backgroundColor: toast.type === "success" ? "rgba(40,88,65,0.95)" : "rgba(181,28,0,0.95)" }]}>
          <Copy variant="small" style={{ color: toast.type === "success" ? "#A1D8B6" : "#FFAE99" }}>{toast.message}</Copy>
          <Button label="Đóng thông báo" icon="close" mode="ghost" iconOnly onPress={() => dismissToast(toast.id)} />
        </Panel>
      ))}
    </View>
  );
};

export const Chip = ({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) => {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed }) => [styles.chip, { backgroundColor: selected ? c.tint : c.surface, borderColor: selected ? c.primary : c.border, opacity: pressed ? 0.7 : 1 }]}>
    <Copy variant="label" tone={selected ? "primary" : "muted"}>{title}</Copy>
  </Pressable>;
};

export const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <View style={styles.row}>
    <Copy tone={strong ? "ink" : "muted"} variant={strong ? "label" : "body"} style={styles.flex}>{label}</Copy>
    <Copy tone={strong ? "primary" : "ink"} variant={strong ? "heading" : "label"} style={styles.numeric}>{value}</Copy>
  </View>
);

export const SignInRequired = ({ next }: { next: string }) => <Notice title="Đăng nhập để tiếp tục" text="Đăng nhập để xem thông tin và đặt món." icon="account-outline" action="Đăng nhập"
  onPress={() => router.push({ pathname: "/signin", params: { next } })} />;

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { alignSelf: "center", width: "100%", maxWidth: 850, gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  header: { width: "100%", maxWidth: 850, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, minHeight: 52 },
  display: { fontSize: 36, lineHeight: 42, fontWeight: "800", letterSpacing: -1 },
  title: { fontSize: 28, lineHeight: 35, fontWeight: "800", letterSpacing: -0.6 },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" },
  small: { fontSize: 13, lineHeight: 19, fontWeight: "500" },
  label: { fontSize: 14, lineHeight: 21, fontWeight: "700" },
  button: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, gap: 8, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  square: { width: 48, paddingHorizontal: 0 },
  panel: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  notice: { paddingVertical: 24, alignItems: "center", gap: 10 },
  center: { textAlign: "center" },
  field: { gap: 6 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  multiline: { minHeight: 96, textAlignVertical: "top" },
  footer: { borderTopWidth: 1, padding: 12, paddingHorizontal: 16, width: "100%", maxWidth: 850, alignSelf: "center", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 24, borderWidth: 1, paddingHorizontal: 14, minHeight: 48, paddingVertical: 8, justifyContent: "center", maxWidth: "100%" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
  numeric: { fontVariant: ["tabular-nums"] },
  toast: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, minHeight: 48, width: 260, marginBottom: 8, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 6 },
});
