import { beforeEach, describe, expect, it, vi } from "vitest";
import { Block } from "../block";
import { Route } from "./route";

class PageBlock extends Block<object> {
  protected override template = `<main class="page-block">Страница</main>`;
}

function createRoute(pathname = "/page") {
  const block = new PageBlock();
  const route = new Route(pathname, () => block, { rootQuery: "#app", access: "public" });

  return { route, block };
}

describe("Route", () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="app"></div>`;
  });

  it("совпадает только со своим путём", () => {
    const { route } = createRoute("/page");

    expect(route.match("/page")).toBe(true);
    expect(route.match("/other")).toBe(false);
  });

  it("отдаёт уровень доступа", () => {
    const { route } = createRoute();

    expect(route.access).toBe("public");
  });

  it("рендерит блок в корневой элемент", () => {
    const { route } = createRoute();

    route.render();

    expect(document.querySelector("#app .page-block")).not.toBeNull();
  });

  it("при уходе удаляет страницу из DOM и уничтожает блок", () => {
    const { route, block } = createRoute();
    const destroySpy = vi.spyOn(block, "destroy");
    route.render();

    route.leave();

    expect(document.querySelector(".page-block")).toBeNull();
    expect(destroySpy).toHaveBeenCalledTimes(1);
  });
});
