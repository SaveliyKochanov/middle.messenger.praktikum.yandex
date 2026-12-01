import { beforeEach, describe, expect, it } from "vitest";
import { Input } from "./input";

function mountInput(props: Partial<ConstructorParameters<typeof Input>[0]> = {}) {
  const input = new Input({ name: "login", label: "Логин", id: "login", ...props });
  document.body.append(input.element() as Element);

  return input;
}

function getField() {
  return document.querySelector("input") as HTMLInputElement;
}

function blurWithValue(value: string) {
  const field = getField();
  field.value = value;
  field.dispatchEvent(new Event("blur"));
}

describe("Input", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("рендерит поле с переданным именем", () => {
    mountInput();

    expect(getField().name).toBe("login");
  });

  it("показывает ошибку валидации при потере фокуса", () => {
    mountInput();

    blurWithValue("1");

    expect(document.querySelector(".input__error")?.textContent).toContain("От 3 до 20 символов");
  });

  it("сохраняет введённое значение после перерисовки с ошибкой", () => {
    mountInput();

    blurWithValue("1");

    expect(getField().value).toBe("1");
  });

  it("не показывает ошибку для корректного значения", () => {
    mountInput();

    blurWithValue("valid_login");

    expect(document.querySelector(".input__error")).toBeNull();
  });

  it("validate возвращает false для некорректного значения", () => {
    const input = mountInput();
    getField().value = "1";

    expect(input.validate()).toBe(false);
  });
});
