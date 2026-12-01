import { chatsAPI } from "@/entities/chat/api";
import { chatController } from "@/entities/chat/model";
import type { UserDTO } from "@/entities/user/api";
import { redirectOnFatalError, NetworkError, WSTransport } from "@/shared/api";
import { WS_URL } from "@/shared/config";
import { store } from "@/shared/lib";
import type { MessageDTO } from "../api";
import { isMessageDTO } from "./guards";

const MAX_RECONNECT_ATTEMPTS = 3;
const RECONNECT_DELAY = 2000;

const RECONNECTING_MESSAGE = "Соединение потеряно, переподключаемся…";
const CONNECTION_FAILED_MESSAGE = "Не удалось подключиться к чату. Обновите страницу";

class MessagesController {
  private transport: WSTransport | null = null;

  private chatId: number | null = null;

  private reconnectAttempts = 0;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  public async connect(chatId: number) {
    this.disconnect();

    this.chatId = chatId;
    this.reconnectAttempts = 0;
    store.set("chatConnectionError", null);

    await this.open(chatId);
  }

  public sendMessage(content: string) {
    if (!this.transport) {
      throw new NetworkError("Нет соединения с чатом");
    }

    this.transport.send({ type: "message", content });
  }

  public disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.transport?.close();
    this.transport = null;
    this.chatId = null;
  }

  private async open(chatId: number) {
    const user = store.getState().user as UserDTO | null;

    if (!user) {
      return;
    }

    try {
      const { token } = await chatsAPI.getToken(chatId);

      if (this.chatId !== chatId) {
        return;
      }

      const transport = new WSTransport(`${WS_URL}/chats/${user.id}/${chatId}/${token}`);
      this.transport = transport;

      transport.on("message", (data) => this.handleMessage(chatId, user.id, data));
      transport.on("close", () => this.scheduleReconnect(chatId));

      await transport.connect();

      this.reconnectAttempts = 0;
      store.set("chatConnectionError", null);
      transport.send({ type: "get old", content: "0" });
    } catch (error) {
      if (redirectOnFatalError(error)) {
        return;
      }

      this.scheduleReconnect(chatId);
    }
  }

  private handleMessage(chatId: number, userId: number, data: unknown) {
    if (Array.isArray(data)) {
      store.set(`messages.${chatId}`, data.filter(isMessageDTO).reverse());
      return;
    }

    if (!isMessageDTO(data)) {
      return;
    }

    store.set(`messages.${chatId}`, [...this.getMessages(chatId), data]);

    if (data.user_id === userId) {
      void chatController.fetchChats();
    }
  }

  private scheduleReconnect(chatId: number) {
    this.transport?.close();
    this.transport = null;

    if (this.reconnectTimer || this.chatId !== chatId) {
      return;
    }

    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      store.set("chatConnectionError", CONNECTION_FAILED_MESSAGE);
      return;
    }

    this.reconnectAttempts += 1;
    store.set("chatConnectionError", RECONNECTING_MESSAGE);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.open(chatId);
    }, RECONNECT_DELAY * this.reconnectAttempts);
  }

  private getMessages(chatId: number): MessageDTO[] {
    const messages = store.getState().messages as Record<string, MessageDTO[]> | undefined;

    return messages?.[chatId] ?? [];
  }
}

export const messagesController = new MessagesController();
