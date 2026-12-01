import { describe, expect, it } from "vitest";
import type { MessageDTO } from "../api";
import { selectMessageGroups, toMessageGroups } from "./mappers";

function createMessage(overrides: Partial<MessageDTO> = {}): MessageDTO {
  return {
    id: 1,
    user_id: 1,
    time: "2026-12-01T10:00:00+00:00",
    type: "message",
    content: "Привет",
    is_read: false,
    ...overrides,
  };
}

describe("toMessageGroups", () => {
  it("объединяет сообщения одного дня в одну группу", () => {
    const groups = toMessageGroups([
      createMessage({ id: 1, time: "2026-12-01T10:00:00+00:00" }),
      createMessage({ id: 2, time: "2026-12-01T11:00:00+00:00" }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.messages).toHaveLength(2);
  });

  it("разносит сообщения разных дней по разным группам", () => {
    const groups = toMessageGroups([
      createMessage({ id: 1, time: "2026-11-30T10:00:00+00:00" }),
      createMessage({ id: 2, time: "2026-12-01T10:00:00+00:00" }),
    ]);

    expect(groups).toHaveLength(2);
  });

  it("помечает сообщения текущего пользователя", () => {
    const [group] = toMessageGroups([createMessage({ user_id: 7 })], 7);

    expect(group?.messages[0]?.my).toBe(true);
  });

  it("не помечает чужие сообщения", () => {
    const [group] = toMessageGroups([createMessage({ user_id: 8 })], 7);

    expect(group?.messages[0]?.my).toBe(false);
  });

  it("переносит статус прочтения", () => {
    const [group] = toMessageGroups([createMessage({ is_read: true })]);

    expect(group?.messages[0]?.checked).toBe(true);
  });
});

describe("selectMessageGroups", () => {
  it("возвращает сообщения активного чата", () => {
    const state = {
      activeChatId: 5,
      user: { id: 1 },
      messages: { 5: [createMessage({ content: "В активном" })], 6: [createMessage()] },
    };

    expect(selectMessageGroups(state)[0]?.messages[0]?.text).toBe("В активном");
  });

  it("возвращает пустой список, если чат не выбран", () => {
    expect(selectMessageGroups({ messages: { 5: [createMessage()] } })).toEqual([]);
  });
});
