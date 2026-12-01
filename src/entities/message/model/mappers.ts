import type { Indexed } from "@/shared/lib";
import type { MessageDTO } from "../api";

export interface MessageItem {
  text: string;
  time: string;
  my: boolean;
  checked: boolean;
}

export interface MessageGroup {
  date: string;
  messages: MessageItem[];
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function toMessageGroups(messages: MessageDTO[], userId?: number): MessageGroup[] {
  return messages.reduce<MessageGroup[]>((groups, message) => {
    const date = new Date(message.time);
    const groupDate = formatDate(date);
    const item: MessageItem = {
      text: message.content,
      time: formatTime(date),
      my: message.user_id === userId,
      checked: Boolean(message.is_read),
    };

    const lastGroup = groups.at(-1);

    if (lastGroup?.date === groupDate) {
      lastGroup.messages.push(item);
      return groups;
    }

    return [...groups, { date: groupDate, messages: [item] }];
  }, []);
}

export function selectMessageGroups(state: Indexed): MessageGroup[] {
  const messagesByChat = (state.messages ?? {}) as Record<string, MessageDTO[]>;
  const chatId = state.activeChatId;
  const user = state.user as { id: number } | null | undefined;

  if (typeof chatId !== "number") {
    return [];
  }

  return toMessageGroups(messagesByChat[chatId] ?? [], user?.id);
}

export function selectConnectionError(state: Indexed): string {
  return typeof state.chatConnectionError === "string" ? state.chatConnectionError : "";
}
