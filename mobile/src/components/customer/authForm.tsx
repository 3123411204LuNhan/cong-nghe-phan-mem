import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Copy, Field, Panel, Screen, logo } from "./ui";
import { errorMessage } from "@/services/client";
import { customerService } from "@/services/customerService";
import { googleCredential } from "@/services/googleCredential";
import { useCustomerStore } from "@/stores/useCustomerStore";

type Step = "signin" | "signup" | "forgot";
export const phonePattern = /^(03|05|07|08|09)\d{8}$/;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^.{6,}$/;
const titles = { signin: "Đăng nhập", signup: "Tạo tài khoản", forgot: "Quên mật khẩu", verify: "Xác nhận OTP", reset: "Đặt lại mật khẩu" };
const safeNext = (value?: string): Href => {
  if (value && (/^\/(cart|checkout|account|orders|profile|vouchers|products|chat)$/.test(value) ||
    /^\/(product|orders|order-success)\/[\p{L}\d-]+(\/reviews?)?$/u.test(value))) return value as Href;
  return "/account";
};

export const AuthForm = ({ initial }: { initial: Step }) => {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [step, setStep] = useState<keyof typeof titles>(initial);
  const [fields, setFields] = useState({ firstName: "", lastName: "", phone: "", email: "", password: "", confirm: "", otp: "" });
  const [show, setShow] = useState(false);
  const [issuedToken, setIssuedToken] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof typeof fields, string>>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState<"submit" | "google" | "resend" | "">("");
  const lock = useRef(false);
  const accept = useCustomerStore((state) => state.accept);
  const set = (key: keyof typeof fields) => (value: string) => { setFields((old) => ({ ...old, [key]: value })); setErrors((old) => ({ ...old, [key]: undefined })); };

  const run = async (kind: typeof busy, action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setFailure("");
    try { await action(); } catch (error) { setFailure(errorMessage(error)); }
    finally { lock.current = false; setBusy(""); }
  };

  const submit = () => {
    const { firstName, lastName, phone, email, password, confirm, otp } = fields;
    const issues: typeof errors = {};
    if (step === "signup") {
      if (!firstName.trim()) issues.firstName = "Nhập tên của bạn.";
      if (!lastName.trim()) issues.lastName = "Nhập họ của bạn.";
    }
    if ((step === "signin" || step === "signup") && !phonePattern.test(phone.trim())) issues.phone = "Nhập số điện thoại Việt Nam gồm 10 chữ số.";
    if ((step === "signup" || step === "forgot") && !emailPattern.test(email.trim())) issues.email = "Nhập email hợp lệ.";
    if (step === "verify" && !/^\d{6}$/.test(otp.trim())) issues.otp = "Nhập 6 chữ số trong email.";
    if (step === "signin" && !password) issues.password = "Nhập mật khẩu.";
    if ((step === "signup" || step === "reset") && !passwordPattern.test(password)) issues.password = "Dùng ít nhất 6 ký tự.";
    if ((step === "signup" || step === "reset") && password !== confirm) issues.confirm = "Mật khẩu nhập lại chưa khớp.";
    setErrors(issues);
    if (Object.keys(issues).length) return;

    void run("submit", async () => {
      if (step === "signin") {
        await accept((await customerService.signIn(phone.trim(), password)).accessToken);
        router.replace(safeNext(next));
      } else if (step === "signup") {
        await customerService.signUp({ firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim(), email: email.trim(), password });
        router.replace({ pathname: "/signin", params: { next } });
      } else if (step === "forgot") {
        await customerService.forgot(email.trim());
        setStep("verify");
      } else if (step === "verify") {
        setIssuedToken(await customerService.verify(email.trim(), otp.trim()));
        setFields((old) => ({ ...old, password: "", confirm: "" }));
        router.replace({ pathname: "/reset-password/[resetToken]", params: { resetToken: issuedToken } });
      } else if (step === "reset") {
        // Kept for backward compatibility if opened directly without token
      } else {
        await customerService.reset(issuedToken, password, confirm);
        router.replace({ pathname: "/signin", params: { next } });
      }
    });
  };

  const showPassword = step === "signin" || step === "signup" || step === "reset";
  return <Screen title={titles[step]}>
    <View style={authStyles.heading}>
      <Image source={logo} style={authStyles.logo} contentFit="contain" />
      <Copy variant="title">{titles[step]}</Copy>
      {step === "verify" && <Copy tone="muted">Nhập mã 6 số được gửi đến {fields.email}.</Copy>}
      {step === "forgot" && <Copy tone="muted">Nhập email đã đăng ký để nhận mã xác nhận.</Copy>}
    </View>
    <Panel>
      {Object.keys(errors).length > 1 && <Copy tone="primary" accessibilityLiveRegion="assertive">Kiểm tra các trường được đánh dấu bên dưới.</Copy>}
      {step === "signup" && <>
        <Field label="Họ *" value={fields.lastName} onChangeText={set("lastName")} error={errors.lastName} autoComplete="family-name" />
        <Field label="Tên *" value={fields.firstName} onChangeText={set("firstName")} error={errors.firstName} autoComplete="given-name" />
      </>}
      {(step === "signin" || step === "signup") && <Field label="Số điện thoại *" keyboardType="phone-pad" autoComplete="tel" value={fields.phone} onChangeText={set("phone")} error={errors.phone} />}
      {(step === "signup" || step === "forgot") && <Field label="Email *" keyboardType="email-address" autoComplete="email" autoCapitalize="none" value={fields.email} onChangeText={set("email")} error={errors.email} />}
      {step === "verify" && <Field label="Mã OTP *" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} value={fields.otp} onChangeText={set("otp")} error={errors.otp} />}
      {showPassword && <>
        <Field label="Mật khẩu *" autoComplete={step === "signin" ? "current-password" : "new-password"} secureTextEntry={!show}
          autoCapitalize="none" value={fields.password} onChangeText={set("password")} error={errors.password} />
        {step !== "signin" && <Field label="Nhập lại mật khẩu *" secureTextEntry={!show} autoComplete="new-password" value={fields.confirm} onChangeText={set("confirm")} error={errors.confirm} />}
        <Button label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"} mode="ghost" onPress={() => setShow(!show)} />
      </>}
      {!!failure && <Copy tone="primary" accessibilityRole="alert">{failure}</Copy>}
      <Button label={step === "forgot" ? "Gửi mã OTP" : titles[step]} onPress={submit} busy={busy === "submit"} disabled={!!busy && busy !== "submit"} />
      {step === "verify" && <>
        <Button label="Gửi lại mã" busy={busy === "resend"} disabled={!!busy} mode="secondary" onPress={() => void run("resend", async () => { await customerService.forgot(fields.email.trim()); setFields((old) => ({ ...old, otp: "" })); })} />
        <Button label="Đổi địa chỉ email" mode="ghost" disabled={!!busy} onPress={() => { setFailure(""); setErrors({}); setStep("forgot"); }} />
      </>}
      {step === "signin" && <>
        <Button label="Tiếp tục với Google" icon="google" mode="secondary" busy={busy === "google"} disabled={!!busy && busy !== "google"} onPress={() => void run("google", async () => {
          const token = await googleCredential();
          if (!token) return;
          await accept((await customerService.google(token)).accessToken);
          router.replace(safeNext(next));
        })} />
        <Button label="Quên mật khẩu?" mode="ghost" onPress={() => router.push({ pathname: "/forgot-password", params: { next } })} />
        <Button label="Tạo tài khoản" mode="ghost" onPress={() => router.push({ pathname: "/signup", params: { next } })} />
      </>}
      {step !== "signin" && <Button label="Quay lại đăng nhập" mode="ghost" onPress={() => router.replace({ pathname: "/signin", params: { next } })} />}
    </Panel>
  </Screen>;
};

const authStyles = StyleSheet.create({
  heading: { gap: 8, alignItems: "flex-start", paddingTop: 8 },
  logo: { width: 64, height: 64, borderRadius: 16 },
});
