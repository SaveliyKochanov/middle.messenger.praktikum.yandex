import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NetworkError } from "./errors";
import { WSTransport } from "./ws-transport";

class FakeWebSocket extends EventTarget {
  static readonly OPEN = 1;

  static last: FakeWebSocket;

  readonly url: string;

  readyState = 0;

  sent: string[] = [];

  close = vi.fn();

  constructor(url: string) {
    super();
    this.url = url;
    FakeWebSocket.last = this;
  }

  send(data: string) {
    this.sent.push(data);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  receive(data: string) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }

  fail() {
    this.dispatchEvent(new Event("error"));
  }

  drop() {
    this.readyState = 3;
    this.dispatchEvent(new CloseEvent("close", { wasClean: false, code: 1006 }));
  }
}

const URL = "wss://example.com/ws/chats/1/2/token";

async function createConnectedTransport() {
  const transport = new WSTransport(URL, 1000);
  const connecting = transport.connect();
  FakeWebSocket.last.open();
  await connecting;

  return transport;
}

describe("WSTransport", () => {
  beforeEach(() => {
    vi.stubGlobal("WebSocket", FakeWebSocket);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("подключается по переданному адресу", async () => {
    await createConnectedTransport();

    expect(FakeWebSocket.last.url).toBe(URL);
  });

  it("отклоняет подключение NetworkError при ошибке сокета", async () => {
    const transport = new WSTransport(URL);
    const connecting = transport.connect();

    FakeWebSocket.last.fail();

    await expect(connecting).rejects.toBeInstanceOf(NetworkError);
  });

  it("отправляет данные в формате JSON", async () => {
    const transport = await createConnectedTransport();

    transport.send({ type: "message", content: "Привет" });

    expect(FakeWebSocket.last.sent).toEqual([JSON.stringify({ type: "message", content: "Привет" })]);
  });

  it("бросает NetworkError при отправке без соединения", () => {
    const transport = new WSTransport(URL);

    expect(() => transport.send({ type: "message" })).toThrow(NetworkError);
  });

  it("передаёт подписчикам распарсенные сообщения", async () => {
    const transport = await createConnectedTransport();
    const onMessage = vi.fn();
    transport.on("message", onMessage);

    FakeWebSocket.last.receive(JSON.stringify({ type: "message", content: "Привет" }));

    expect(onMessage).toHaveBeenCalledWith({ type: "message", content: "Привет" });
  });

  it("игнорирует невалидный JSON", async () => {
    const transport = await createConnectedTransport();
    const onMessage = vi.fn();
    transport.on("message", onMessage);

    FakeWebSocket.last.receive("not json");

    expect(onMessage).not.toHaveBeenCalled();
  });

  it("не передаёт подписчикам ответы pong", async () => {
    const transport = await createConnectedTransport();
    const onMessage = vi.fn();
    transport.on("message", onMessage);

    FakeWebSocket.last.receive(JSON.stringify({ type: "pong" }));

    expect(onMessage).not.toHaveBeenCalled();
  });

  it("периодически отправляет ping", async () => {
    vi.useFakeTimers();
    await createConnectedTransport();

    vi.advanceTimersByTime(1000);

    expect(FakeWebSocket.last.sent).toEqual([JSON.stringify({ type: "ping" })]);
  });

  it("сообщает подписчикам об обрыве соединения", async () => {
    const transport = await createConnectedTransport();
    const onClose = vi.fn();
    transport.on("close", onClose);

    FakeWebSocket.last.drop();

    expect(onClose).toHaveBeenCalledWith({ wasClean: false, code: 1006, reason: "" });
  });

  it("при закрытии клиентом закрывает сокет и не генерирует close", async () => {
    const transport = await createConnectedTransport();
    const socket = FakeWebSocket.last;
    const onClose = vi.fn();
    transport.on("close", onClose);

    transport.close();
    socket.drop();

    expect(socket.close).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
