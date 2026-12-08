import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Button, Copy, Field, Loading, Panel, Screen, SignInRequired } from "@/components/customer/ui";
import { useAction } from "@/hooks/useAction";
import { customerService } from "@/services/customerService";
import { useCustomerStore } from "@/stores/useCustomerStore";

const passwordPattern = /^.{6,}$/;

const ResetPassword = () => {
  const { resetToken } = useLocalSearchParams<{ resetToken?: string }>();
  const { ready, user } = useCustomerStore();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [issues, setIssues] = useState<Partial<{ newPassword: string; confirmPassword: string }>>({});
  const { busy, error, run } = useAction();

  if (!ready) return <Loading />;
  if (!user) return <SignInRequired next={`/reset-password/${resetToken}`} />;

  const set = (key: "newPassword" | "confirmPassword") => (value: string) => {
    if (key === "newPassword") setNewPassword(value);
    else setConfirmPassword(value);
    setIssues((old) => ({ ...old, [key]: undefined }));
  };

  const submit = () => {
    const next: Partial<{ newPassword: string; confirmPassword: string }> = {};
    if (!newPassword || !passwordPattern.test(newPassword)) next.newPassword = "Mật khẩu phải có ít nhất 6 ký tự.";
    if (!confirmPassword || !passwordPattern.test(confirmPassword)) next.confirmPassword = "Xác nhận mật khẩu phải có ít nhất 6 ký tự.";
    if (newPassword && confirmPassword && newPassword !== confirmPassword) next.confirmPassword = "Mật khẩu xác nhận không khớp.";
    setIssues(next);
    if (Object.keys(next).length) return;

    if (!resetToken) {
      router.replace("/signin");
      return;
    }

    void run("reset", async () => {
      await customerService.reset(resetToken, newPassword, confirmPassword);
      router.replace("/signin");
    }, "Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại.");
  };

  return <Screen title="Đặt lại mật khẩu">
    {!resetToken ? <Panel>
      <Copy variant="heading">Không tìm thấy mã xác nhận</Copy>
      <Copy tone="muted">Vui lòng quay lại trang quên mật khẩu để nhận mã mới.</Copy>
      <Button label="Quay lại đăng nhập" onPress={() => router.replace("/signin")} />
    </Panel> : <>
      <Copy variant="title">Đặt lại mật khẩu</Copy>
      <Panel>
        <Field label="Mật khẩu mới *" secureTextEntry value={newPassword} onChangeText={set("newPassword")} error={issues.newPassword} autoComplete="new-password" />
        <Field label="Nhập lại mật khẩu mới *" secureTextEntry value={confirmPassword} onChangeText={set("confirmPassword")} error={issues.confirmPassword} autoComplete="new-password" />
        {!!error && <Copy tone="primary" accessibilityRole="alert">{error}</Copy>}
        <Button label="Đổi mật khẩu" busy={busy === "reset"} disabled={!!busy} onPress={submit} />
      </Panel>
      <Button label="Quay lại đăng nhập" mode="ghost" onPress={() => router.replace("/signin")} />
    </>}
  </Screen>;
};

export default ResetPassword;
