import { useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import type { Socket } from "socket.io-client";
import { phonePattern } from "@/components/customer/authForm";
import { Button, Copy, Field, Loading, Notice, Panel, Screen, styles, useColors } from "@/components/customer/ui";
import { errorMessage, getAccessToken, refreshAccess } from "@/services/client";
import { chatService } from "@/services/chatService";
import { useCustomerStore } from "@/stores/useCustomerStore";
import type { Conversation, Message } from "@/types/customer";

const stateNames: Record<Conversation["status"], string> = {
  bot: "Trợ lý Đặc Sản Ba Miền", waiting_human: "Đang chờ nhân viên", human_active: "Nhân viên hỗ trợ", closed: "Cuộc trò chuyện đã kết thúc",
};

const Chat = () => {
  const { user, ready } = useCustomerStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guest, setGuest] = useState<{ name: string; phone: string }>();
  const [issue, setIssue] = useState("");
  const userId = user?._id;

  if (ready && (userId || guest)) {
    return <ChatConversation key={userId ?? guest?.phone} userId={userId} guest={guest} />;
  }

  return <Screen title="Hỗ trợ khách hàng">
    {!ready ? <Loading /> : <Panel>
      <Copy variant="heading">Bắt đầu trò chuyện</Copy>
      <Copy tone="muted">Hỏi về món ăn, đơn hàng hoặc yêu cầu nhân viên tư vấn.</Copy>
      <Field label="Tên của bạn" value={name} onChangeText={setName} />
      <Field label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      {!!issue && <Copy tone="primary" accessibilityRole="alert">{issue}</Copy>}
      <Button label="Bắt đầu chat" onPress={() => {
        if (!name.trim() || !phonePattern.test(phone.trim())) { setIssue("Nhập tên và số điện thoại Việt Nam gồm 10 chữ số."); return; }
        setIssue("");
        setGuest({ name: name.trim(), phone: phone.trim() });
      }} />
    </Panel>}
  </Screen>;
};

const ChatConversation = ({ userId, guest }: { userId?: string; guest?: { name: string; phone: string } }) => {
  const c = useColors();
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<Message[]>([]);
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [issue, setIssue] = useState("");
  const [status, setStatus] = useState<Conversation["status"]>("bot");
  const [revision, setRevision] = useState(0);
  const socket = useRef<Socket | null>(null);
  const list = useRef<FlatList<Message>>(null);

  useEffect(() => {
    let disposed = false;
    let refreshed = false;
    let client: Socket | undefined;
    void chatService.connect(userId ? undefined : guest).then((connection) => {
      if (disposed) { connection.disconnect(); return; }
      client = connection;
      socket.current = connection;
      connection.on("connect", () => { setConnected(true); setIssue(""); connection.emit("client:loadHistory"); });
      connection.on("disconnect", () => { setConnected(false); setTyping(false); });
      connection.on("connect_error", () => {
        setIssue("Chưa kết nối được hỗ trợ. Vui lòng thử lại.");
        if (userId && !refreshed && !connection.active) {
          refreshed = true;
          void refreshAccess().then(() => {
            if (!disposed) { connection.auth = { token: getAccessToken() }; connection.connect(); }
          }).catch(() => undefined);
        }
      });
      connection.on("client:loadHistoryResponse", (payload: { messages?: Message[]; status?: Conversation["status"]; error?: string }) => {
        if (payload.error) { setIssue(payload.error); return; }
        setItems((current) => [...(payload.messages ?? []), ...current.filter((item) => !payload.messages?.some((past) => past._id === item._id))]);
        setStatus(payload.status ?? "bot");
      });
      connection.on("client:newMessage", (next: Message) => setItems((old) => old.some((item) => item._id === next._id) ? old : [...old, next]));
      connection.on("client:typing", ({ isTyping }: { isTyping: boolean }) => setTyping(isTyping));
      connection.on("client:conversationStatusChanged", ({ status: next }: { status: Conversation["status"] }) => setStatus(next));
      connection.on("client:sendMessageResponse", (payload: { error?: string }) => { if (payload.error) setIssue(payload.error); });
      connection.on("client:requestHumanResponse", (payload: { error?: string }) => {
        if (payload.error) setIssue(payload.error);
        else setStatus((old) => old === "human_active" ? old : "waiting_human");
      });
      connection.connect();
    }).catch((error: unknown) => { if (!disposed) setIssue(errorMessage(error)); });
    return () => { disposed = true; client?.removeAllListeners(); client?.disconnect(); socket.current = null; };
  }, [userId, guest, revision]);

  const send = () => {
    const content = message.trim();
    if (!socket.current?.connected || !content) return;
    setIssue("");
    if (status === "closed") setStatus("bot");
    socket.current.emit("client:sendMessage", { message: content });
    setMessage("");
  };

  return <Screen title="Hỗ trợ khách hàng" scroll={false} footer={<>
    {!!issue && <Copy variant="small" tone="primary" accessibilityRole="alert">{issue}</Copy>}
    {typing && <Copy variant="small" tone="muted" accessibilityLiveRegion="polite">Đang soạn tin nhắn...</Copy>}
    <View style={styles.row}>
      <Field label="Tin nhắn" value={message} onChangeText={(text) => { setMessage(text); socket.current?.volatile.emit("client:typing", { isTyping: !!text.trim() }); }}
        onBlur={() => socket.current?.volatile.emit("client:typing", { isTyping: false })} onSubmitEditing={send} maxLength={1500} style={chatStyles.input} />
      <Button label="Gửi tin nhắn" icon="send" iconOnly onPress={send} disabled={!connected || !message.trim()} />
    </View>
  </>}>
    <FlatList ref={list} data={items} keyExtractor={(item) => item._id} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
      onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
      ListHeaderComponent={<Panel><Copy variant="heading">{stateNames[status]}</Copy>
        <Copy tone="muted" variant="small">{connected ? "Đã kết nối" : "Đang kết nối..."}</Copy>
        {!connected && !!issue && <Button label="Kết nối lại" mode="secondary" onPress={() => setRevision((value) => value + 1)} />}
        {connected && status === "bot" && <Button label="Gặp nhân viên" mode="secondary" onPress={() => socket.current?.emit("client:requestHuman")} />}
      </Panel>}
      ListEmptyComponent={connected ? <Notice title="Bạn cần hỗ trợ gì?" text="Gửi tin nhắn để bắt đầu." icon="chat-outline" /> : undefined}
      renderItem={({ item }) => <View style={[chatStyles.bubble, {
        alignSelf: item.senderType === "client" ? "flex-end" : "flex-start",
        backgroundColor: item.senderType === "client" ? c.tint : c.surface, borderColor: c.border,
      }]}>
        <Copy variant="small" tone="muted">{item.senderType === "client" ? "Bạn" : item.senderType === "staff" ? "Nhân viên" : "Trợ lý"}</Copy>
        <Copy>{item.content}</Copy>
      </View>} />
  </Screen>;
};
const chatStyles = StyleSheet.create({
  bubble: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 4, maxWidth: "90%" },
  input: { minWidth: 210 },
});
export default Chat;
