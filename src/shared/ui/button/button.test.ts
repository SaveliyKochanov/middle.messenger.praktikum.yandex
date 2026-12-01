import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";

function createButton(props: Partial<ConstructorParameters<typeof Button>[0]> = {}) {
  return new Button({ text: "Отправить", ...props });
}

describe("Button", () => {
  it("выводит текст кнопки", () => {
    const button = createButton();

    expect(button.element()?.textContent?.trim()).toBe("Отправить");
  });

  it("по умолчанию имеет тип button", () => {
    const button = createButton();

    expect(button.element()?.getAttribute("type")?.trim()).toBe("button");
  });

  it("применяет модификатор варианта", () => {
    const button = createButton({ variant: "primary" });

    expect(button.element()?.classList.contains("button_primary")).toBe(true);
  });

  it("вызывает onClick при клике", () => {
    const onClick = vi.fn();
    const button = createButton({ onClick });

    (button.element() as HTMLButtonElement).click();

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
