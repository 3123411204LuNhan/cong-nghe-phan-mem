import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { emailPattern, phonePattern } from "@/components/customer/authForm";
import { Button, Copy, Field, Loading, Panel, Screen, SignInRequired, logo, styles } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { customerService } from "@/services/customerService";
import { appendPhoto, pickPhotos } from "@/services/photoUpload";
import { useCustomerStore } from "@/stores/useCustomerStore";

const initial = { displayName: "", email: "", phone: "", address: "" };
const passwords = { current: "", next: "", repeat: "" };

const Profile = () => {
  const { user, ready } = useCustomerStore();
  const [form, setForm] = useState(initial);
  const [password, setPassword] = useState(passwords);
  const [issues, setIssues] = useState<Partial<typeof initial & typeof passwords>>({});
  const [show, setShow] = useState(false);
  const action = useAction();

  useEffect(() => {
    if (user) setForm({ displayName: user.displayName ?? "", email: user.email ?? "", phone: /^GOOGLE_/.test(user.phone ?? "") ? "" : user.phone ?? "", address: user.address ?? "" });
  }, [user]);

  const set = (key: keyof typeof initial) => (value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };
  const setPass = (key: keyof typeof passwords) => (value: string) => {
    setPassword((old) => ({ ...old, [key]: value }));
    setIssues((old) => ({ ...old, [key]: undefined }));
  };

  const refreshProfile = async () => {
    const next = await customerService.user();
    if (useCustomerStore.getState().user?._id === next._id) useCustomerStore.setState({ user: next });
  };

  const save = () => {
    const data = { displayName: form.displayName.trim(), phone: form.phone.trim(), email: form.email.trim(), address: form.address.trim() };
    const next: typeof issues = {};
    if (data.displayName.length < 2) next.displayName = "Nhập ít nhất 2 ký tự.";
    if (!emailPattern.test(data.email)) next.email = "Nhập email hợp lệ.";
    if (!phonePattern.test(data.phone)) next.phone = "Nhập số điện thoại Việt Nam gồm 10 chữ số.";
    setIssues(next);
    if (!Object.keys(next).length) void action.run("save", async () => { await customerService.profile(data); await refreshProfile(); }, "Đã cập nhật hồ sơ.");
  };

  const changePassword = () => {
    const next: typeof issues = {};
    if (password.current.length < 6) next.current = "Nhập mật khẩu hiện tại.";
    if (password.next.length < 6) next.next = "Dùng ít nhất 6 ký tự.";
    if (password.next !== password.repeat) next.repeat = "Mật khẩu nhập lại chưa khớp.";
    setIssues(next);
    if (!Object.keys(next).length) void action.run("password", async () => {
      await customerService.password(password.current, password.next, password.repeat);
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
            await customerService.avatar(data);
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
