import { describe, expect, it } from "vitest";
import { Message } from "./message";

function createMessage(props: Partial<ConstructorParameters<typeof Message>[0]> = {}) {
  return new Message({ text: "Привет", time: "12:00", ...props });
}

describe("Message", () => {
  it("выводит текст и время сообщения", () => {
    const element = createMessage().element();

    expect(element?.querySelector(".message__text")?.textContent?.trim()).toBe("Привет");
    expect(element?.querySelector(".message__time")?.textContent?.trim()).toBe("12:00");
  });

  it("помечает собственное сообщение модификатором", () => {
    const element = createMessage({ my: true }).element();

    expect(element?.classList.contains("message_my")).toBe(true);
  });

  it("выводит HTML из текста как строку, а не как разметку", () => {
    const text = "<script>alert('xss')</script>";
    const element = createMessage({ text }).element();

    expect(element?.querySelector("script")).toBeNull();
    expect(element?.querySelector(".message__text")?.textContent?.trim()).toBe(text);
  });
});
