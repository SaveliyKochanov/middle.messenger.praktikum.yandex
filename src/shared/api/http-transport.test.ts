import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "../config/api";
import { BadRequestError, NetworkError, ServerError, TimeoutError, UnauthorizedError } from "./errors";
import { HTTPTransport, queryStringify } from "./http-transport";

class FakeXHR {
  static last: FakeXHR;

  method = "";
  url = "";
  body: unknown;
  headers: Record<string, string> = {};
  responseHeaders: Record<string, string> = {};
  withCredentials = false;
  timeout = 0;
  responseType = "";
  status = 0;
  statusText = "";
  responseText = "";
  response: unknown;

  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  ontimeout: (() => void) | null = null;

  constructor() {
    FakeXHR.last = this;
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }

  getResponseHeader(name: string) {
    return this.responseHeaders[name] ?? null;
  }

  send(body?: unknown) {
    this.body = body;
  }

  respond(status: number, body: unknown, contentType = "application/json") {
    this.status = status;
    this.responseText = typeof body === "string" ? body : JSON.stringify(body);
    this.responseHeaders["Content-Type"] = contentType;
    this.onload?.();
  }
}

function createTransport() {
  return new HTTPTransport("/test");
}

describe("HTTPTransport", () => {
  beforeEach(() => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
  });

  describe("формирование запроса", () => {
    it("отправляет GET на адрес с префиксом и query string", () => {
      void createTransport().get("/items", { data: { limit: 10, title: "чат" } });

      expect(FakeXHR.last.method).toBe("GET");
      expect(FakeXHR.last.url).toBe(`${API_URL}/test/items?limit=10&title=%D1%87%D0%B0%D1%82`);
      expect(FakeXHR.last.body).toBeUndefined();
    });

    it("отправляет POST с JSON-телом и заголовком Content-Type", () => {
      void createTransport().post("/items", { data: { title: "Новый" } });

      expect(FakeXHR.last.method).toBe("POST");
      expect(FakeXHR.last.body).toBe(JSON.stringify({ title: "Новый" }));
      expect(FakeXHR.last.headers["Content-Type"]).toBe("application/json");
    });

    it("отправляет FormData без JSON-заголовка", () => {
      const formData = new FormData();

      void createTransport().put("/avatar", { data: formData });

      expect(FakeXHR.last.body).toBe(formData);
      expect(FakeXHR.last.headers["Content-Type"]).toBeUndefined();
    });

    it("использует методы PUT и DELETE", () => {
      const transport = createTransport();

      void transport.put("/items");
      expect(FakeXHR.last.method).toBe("PUT");

      void transport.delete("/items");
      expect(FakeXHR.last.method).toBe("DELETE");
    });

    it("передаёт cookie через withCredentials", () => {
      void createTransport().get("/items");

      expect(FakeXHR.last.withCredentials).toBe(true);
    });

    it("устанавливает переданный таймаут", () => {
      void createTransport().get("/items", { timeout: 1000 });

      expect(FakeXHR.last.timeout).toBe(1000);
    });
  });

  describe("обработка ответа", () => {
    it("возвращает распарсенный JSON", async () => {
      const request = createTransport().get("/items");

      FakeXHR.last.respond(200, [{ id: 1 }]);

      await expect(request).resolves.toEqual([{ id: 1 }]);
    });

    it("возвращает текст, если ответ не JSON", async () => {
      const request = createTransport().post("/logout");

      FakeXHR.last.respond(200, "OK", "text/plain");

      await expect(request).resolves.toBe("OK");
    });
  });

  describe("обработка ошибок", () => {
    it("400 отклоняется BadRequestError с причиной от сервера", async () => {
      const request = createTransport().post("/signin");

      FakeXHR.last.respond(400, { reason: "Login or password is incorrect" });

      await expect(request).rejects.toBeInstanceOf(BadRequestError);
      await expect(request).rejects.toMatchObject({ reason: "Login or password is incorrect" });
    });

    it("401 отклоняется UnauthorizedError", async () => {
      const request = createTransport().get("/user");

      FakeXHR.last.respond(401, { reason: "Cookie is not valid" });

      await expect(request).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it("5xx отклоняется ServerError", async () => {
      const request = createTransport().get("/items");

      FakeXHR.last.respond(500, "Internal Server Error", "text/plain");

      await expect(request).rejects.toBeInstanceOf(ServerError);
    });

    it("ошибка сети отклоняется NetworkError", async () => {
      const request = createTransport().get("/items");

      FakeXHR.last.onerror?.();

      await expect(request).rejects.toBeInstanceOf(NetworkError);
    });

    it("превышение таймаута отклоняется TimeoutError", async () => {
      const request = createTransport().get("/items");

      FakeXHR.last.ontimeout?.();

      await expect(request).rejects.toBeInstanceOf(TimeoutError);
    });
  });
});

describe("queryStringify", () => {
  it("преобразует объект в query string", () => {
    expect(queryStringify({ a: 1, b: "2" })).toBe("?a=1&b=2");
  });

  it("возвращает пустую строку для пустого объекта", () => {
    expect(queryStringify({})).toBe("");
  });

  it("пропускает null и undefined", () => {
    expect(queryStringify({ a: 1, b: null, c: undefined })).toBe("?a=1");
  });

  it("кодирует спецсимволы", () => {
    expect(queryStringify({ q: "a&b=c" })).toBe("?q=a%26b%3Dc");
  });
});
