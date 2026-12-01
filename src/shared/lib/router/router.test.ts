import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROUTES } from "../../config";
import { Block } from "../block";
import { store } from "../store";
import { Router, router } from "./router";

function createPage(name: string) {
  return class extends Block<object> {
    protected override template = `<main data-page="${name}"></main>`;
  };
}

function currentPage() {
  return document.querySelector("#app [data-page]")?.getAttribute("data-page");
}

function waitForPopState() {
  return new Promise((resolve) => {
    window.addEventListener("popstate", resolve, { once: true });
  });
}

describe("Router", () => {
  beforeAll(() => {
    router
      .use(ROUTES.LOGIN, createPage("login"), { access: "guest" })
      .use(ROUTES.MESSENGER, createPage("messenger"), { access: "private" })
      .use(ROUTES.SETTINGS, createPage("settings"), { access: "private" })
      .use(ROUTES.NOT_FOUND, createPage("not-found"));
  });

  beforeEach(() => {
    document.body.innerHTML = `<div id="app"></div>`;
    store.set("user", { id: 1 });
    router.start();
  });

  it("является синглтоном", () => {
    expect(new Router("#other")).toBe(router);
  });

  it("go добавляет запись в history и меняет адрес", () => {
    const initialLength = window.history.length;

    router.go(ROUTES.SETTINGS);

    expect(window.history.length).toBe(initialLength + 1);
    expect(window.location.pathname).toBe(ROUTES.SETTINGS);
  });

  it("go рендерит страницу маршрута", () => {
    router.go(ROUTES.MESSENGER);

    expect(currentPage()).toBe("messenger");
  });

  it("при переходе размонтирует предыдущую страницу", () => {
    router.go(ROUTES.MESSENGER);
    router.go(ROUTES.SETTINGS);

    expect(document.querySelectorAll("#app [data-page]")).toHaveLength(1);
    expect(currentPage()).toBe("settings");
  });

  it("неизвестный адрес ведёт на страницу 404", () => {
    router.go("/unknown");

    expect(window.location.pathname).toBe(ROUTES.NOT_FOUND);
    expect(currentPage()).toBe("not-found");
  });

  it("перенаправляет неавторизованного пользователя с приватной страницы на вход", () => {
    store.set("user", null);

    router.go(ROUTES.SETTINGS);

    expect(window.location.pathname).toBe(ROUTES.LOGIN);
    expect(currentPage()).toBe("login");
  });

  it("перенаправляет авторизованного пользователя со страницы входа в мессенджер", () => {
    router.go(ROUTES.LOGIN);

    expect(window.location.pathname).toBe(ROUTES.MESSENGER);
    expect(currentPage()).toBe("messenger");
  });

  it("редирект заменяет запись в history, а не добавляет новую", () => {
    const initialLength = window.history.length;

    router.go("/unknown");

    expect(window.history.length).toBe(initialLength + 1);
  });

  it("back возвращает на предыдущую страницу", async () => {
    router.go(ROUTES.MESSENGER);
    router.go(ROUTES.SETTINGS);

    const popState = waitForPopState();
    router.back();
    await popState;

    expect(window.location.pathname).toBe(ROUTES.MESSENGER);
    expect(currentPage()).toBe("messenger");
  });

  it("forward возвращает на следующую страницу", async () => {
    router.go(ROUTES.MESSENGER);
    router.go(ROUTES.SETTINGS);

    const back = waitForPopState();
    router.back();
    await back;

    const forward = waitForPopState();
    router.forward();
    await forward;

    expect(window.location.pathname).toBe(ROUTES.SETTINGS);
    expect(currentPage()).toBe("settings");
  });

  it("getRoute находит зарегистрированный маршрут", () => {
    expect(router.getRoute(ROUTES.MESSENGER)).toBeDefined();
    expect(router.getRoute("/unknown")).toBeUndefined();
  });
});
