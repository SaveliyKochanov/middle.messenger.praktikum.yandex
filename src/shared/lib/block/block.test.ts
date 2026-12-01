import { describe, expect, it, vi } from "vitest";
import { Block } from "./block";

interface Props {
  title: string;
  onClick?: () => void;
  shouldUpdate?: boolean;
}

class TestBlock extends Block<Props> {
  protected override template = `<div class="test-block"><h1 ref="title">{{title}}</h1></div>`;

  public mountSpy = vi.fn();

  protected override events = {
    click: () => this.props.onClick?.(),
  };

  protected override componentDidMount() {
    this.mountSpy();
  }

  protected override componentDidUpdate(_oldProps: Props, newProps: Props): boolean {
    return newProps.shouldUpdate ?? true;
  }
}

function createBlock(props: Partial<Props> = {}) {
  return new TestBlock({ title: "Заголовок", ...props });
}

describe("Block", () => {
  it("рендерит шаблон с переданными props", () => {
    const block = createBlock();

    expect(block.element()?.textContent).toContain("Заголовок");
  });

  it("экранирует HTML в props", () => {
    const block = createBlock({ title: "<img src=x onerror=alert(1)>" });

    expect(block.element()?.querySelector("img")).toBeNull();
  });

  it("убирает атрибут ref из разметки", () => {
    const block = createBlock();

    expect(block.element()?.querySelector("[ref]")).toBeNull();
  });

  it("вызывает componentDidMount после рендера", () => {
    const block = createBlock();

    block.element();

    expect(block.mountSpy).toHaveBeenCalledTimes(1);
  });

  it("перерисовывается при setProps", () => {
    const block = createBlock();
    document.body.append(block.element() as Element);

    block.setProps({ title: "Новый заголовок" });

    expect(document.body.querySelector("h1")?.textContent).toBe("Новый заголовок");
  });

  it("не перерисовывается, если componentDidUpdate вернул false", () => {
    const block = createBlock();
    const element = block.element();

    block.setProps({ title: "Новый заголовок", shouldUpdate: false });

    expect(block.element()).toBe(element);
    expect(element?.textContent).toContain("Заголовок");
  });

  it("навешивает обработчики событий на корневой элемент", () => {
    const onClick = vi.fn();
    const block = createBlock({ onClick });

    (block.element() as HTMLElement).click();

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("снимает обработчики событий при destroy", () => {
    const onClick = vi.fn();
    const block = createBlock({ onClick });
    const element = block.element() as HTMLElement;

    block.destroy();
    element.click();

    expect(onClick).not.toHaveBeenCalled();
  });
});
