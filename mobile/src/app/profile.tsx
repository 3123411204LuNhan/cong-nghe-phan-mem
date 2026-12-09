import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { emailPattern, phonePattern } from "@/components/customer/authForm";
import { Button, Copy, Field, Loading, Panel, Screen, SignInRequired, logo, styles } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { userService } from "@/services/userService";
import { appendPhoto, pickPhotos } from "@/services/photoUpload";
import { useCustomerStore } from "@/stores/useCustomerStore";

type ProfileFields = { displayName: string; email: string; phone: string; address: string };
const passwords = { current: "", next: "", repeat: "" };

const Profile = () => {
  const { user, ready, refreshProfile } = useCustomerStore();
  const [draft, setForm] = useState<Partial<ProfileFields>>({});
  const form = {
    displayName: draft.displayName ?? user?.displayName ?? "",
    email: draft.email ?? user?.email ?? "",
    phone: draft.phone ?? (user?.phone && !user.phone.startsWith("GOOGLE_") ? user.phone : ""),
    address: draft.address ?? user?.address ?? "",
  };
  const [password, setPassword] = useState(passwords);
  const [issues, setIssues] = useState<Partial<ProfileFields & typeof passwords>>({});
  const [show, setShow] = useState(false);
  const action = useAction();

  const set = (key: keyof ProfileFields) => (value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };
  const setPass = (key: keyof typeof passwords) => (value: string) => {
    setPassword((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };

  const save = () => {
    const data = { displayName: form.displayName.trim(), phone: form.phone.trim(), email: form.email.trim(), address: form.address.trim() };
    const next: typeof issues = {};
    if (data.displayName.length < 2) next.displayName = "Nhập ít nhất 2 ký tự.";
    if (!emailPattern.test(data.email)) next.email = "Nhập email hợp lệ.";
    if (!phonePattern.test(data.phone)) next.phone = "Nhập số điện thoại Việt Nam gồm 10 chữ số.";
    setIssues(next);
    if (!Object.keys(next).length) void action.run("save", async () => {
      await userService.updateProfile(data);
      await refreshProfile();
      setForm({});
    }, "Đã cập nhật hồ sơ.");
  };

  const changePassword = () => {
    const next: typeof issues = {};
    if (password.current.length < 6) next.current = "Nhập mật khẩu hiện tại.";
    if (password.next.length < 6) next.next = "Dùng ít nhất 6 ký tự.";
    if (password.next !== password.repeat) next.repeat = "Mật khẩu nhập lại chưa khớp.";
    setIssues(next);
    if (!Object.keys(next).length) void action.run("password", async () => {
      await userService.changePassword(password.current, password.next, password.repeat);
      setPassword(passwords);
    }, "Đã đổi mật khẩu.");
  };

  return <Screen title="Hồ sơ cá nhân">
    {!ready ? <Loading /> : !user ? <SignInRequired next="/profile" /> : <>
      <Panel>
        <View style={styles.row}>
          <Image source={user.avatarUrl || logo} style={profileStyles.avatar} contentFit="cover" accessibilityLabel="Ảnh đại diện" accessible />
          <Button label="Đổi ảnh đại diện" icon="image-outline" mode="secondary" busy={action.busy === "avatar"} disabled={!!action.busy} onPress={() => void action.run("avatar", async () => {
            const [image] = await pickPhotos();
            if (!image) return;
            const data = new FormData();
            appendPhoto(data, "avatar", image);
            await userService.uploadAvatar(data);
            await refreshProfile();
          })} />
        </View>
        <Field label="Họ và tên *" autoComplete="name" value={form.displayName} onChangeText={set("displayName")} error={issues.displayName} />
        <Field label="Email *" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={form.email} onChangeText={set("email")} error={issues.email} />
        <Field label="Số điện thoại *" keyboardType="phone-pad" autoComplete="tel" value={form.phone} onChangeText={set("phone")} error={issues.phone} />
        <Field label="Địa chỉ giao hàng" autoComplete="street-address" multiline value={form.address} onChangeText={set("address")} />
        <Button label="Lưu hồ sơ" busy={action.busy === "save"} disabled={!!action.busy} onPress={save} />
      </Panel>
      <Panel>
        <Copy variant="heading">Đổi mật khẩu</Copy>
        <Field label="Mật khẩu hiện tại *" secureTextEntry={!show} autoComplete="current-password" value={password.current} onChangeText={setPass("current")} error={issues.current} />
        <Field label="Mật khẩu mới *" secureTextEntry={!show} autoComplete="new-password" value={password.next} onChangeText={setPass("next")} error={issues.next} />
        <Field label="Nhập lại mật khẩu mới *" secureTextEntry={!show} autoComplete="new-password" value={password.repeat} onChangeText={setPass("repeat")} error={issues.repeat} />
        <Button label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"} mode="ghost" onPress={() => setShow(!show)} />
        <Button label="Đổi mật khẩu" mode="secondary" busy={action.busy === "password"} disabled={!!action.busy} onPress={changePassword} />
      </Panel>
      {!!action.error && <Copy tone="primary" accessibilityRole="alert">{action.error}</Copy>}
      {!!action.notice && <Copy tone="green" accessibilityLiveRegion="polite">{action.notice}</Copy>}
    </>}
  </Screen>;
};
const profileStyles = StyleSheet.create({ avatar: { width: 72, height: 72, borderRadius: 36 } });
export default Profile;
