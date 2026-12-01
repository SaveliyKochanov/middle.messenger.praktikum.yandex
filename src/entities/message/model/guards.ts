import type { MessageDTO } from "../api";

export function isMessageDTO(data: unknown): data is MessageDTO {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const message = data as Record<string, unknown>;

  return (
    (message.type === "message" || message.type === "file") &&
    typeof message.id === "number" &&
    typeof message.user_id === "number" &&
    typeof message.time === "string" &&
    typeof message.content === "string"
  );
}
