type GoogleIdentity = {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: { theme: string; text: string; locale: string }) => void;
};

let loading: Promise<GoogleIdentity> | undefined;
export const googleCredential = async () => {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!clientId) throw new Error("Đăng nhập Google chưa được cấu hình.");
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const identity = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id;
      if (identity) resolve(identity);
      else reject(new Error("Không tải được đăng nhập Google."));
    };
    script.onerror = () => reject(new Error("Không tải được đăng nhập Google."));
    document.head.appendChild(script);
  }).catch((error: unknown) => { loading = undefined; throw error; });
  const identity = await loading;

  return new Promise<string | null>((resolve) => {
    const dialog = document.createElement("dialog");
    const button = document.createElement("div");
    const cancel = document.createElement("button");
    cancel.textContent = "Hủy";
    dialog.setAttribute("aria-label", "Đăng nhập Google");
    dialog.style.padding = "24px";
    dialog.style.borderRadius = "16px";
    cancel.style.marginTop = "16px";
    cancel.style.minHeight = "48px";
    dialog.append(button, cancel);
    document.body.append(dialog);
    dialog.onclose = () => { dialog.remove(); resolve(null); };
    cancel.onclick = () => dialog.close();
    identity.initialize({ client_id: clientId, callback: ({ credential }) => { resolve(credential); dialog.close(); } });
    identity.renderButton(button, { theme: "outline", text: "continue_with", locale: "vi" });
    dialog.showModal();
  });
};
