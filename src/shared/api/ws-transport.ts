import { EventBus } from "../lib/event-bus";
import { NetworkError } from "./errors";

const PING_INTERVAL = 30_000;

export interface WSCloseInfo {
  wasClean: boolean;
  code: number;
  reason: string;
}

type WSEvents = {
  message: [data: unknown];
  close: [info: WSCloseInfo];
};

function isPong(data: unknown): boolean {
  return typeof data === "object" && data !== null && "type" in data && data.type === "pong";
}

export class WSTransport extends EventBus<WSEvents> {
  private readonly url: string;

  private readonly pingInterval: number;

  private socket: WebSocket | null = null;

  private pingTimer: ReturnType<typeof setInterval> | null = null;

  constructor(url: string, pingInterval = PING_INTERVAL) {
    super();
    this.url = url;
    this.pingInterval = pingInterval;
  }

  public connect(): Promise<void> {
    if (this.socket) {
      throw new Error("Соединение уже открыто");
    }

    const socket = new WebSocket(this.url);
    this.socket = socket;

    socket.addEventListener("message", this.handleMessage);
    socket.addEventListener("close", this.handleClose);

    return new Promise((resolve, reject) => {
      socket.addEventListener(
        "open",
        () => {
          this.startPing();
          resolve();
        },
        { once: true },
      );

      socket.addEventListener(
        "error",
        () => reject(new NetworkError("Не удалось подключиться к чату")),
        { once: true },
      );
    });
  }

  public send(data: unknown) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw new NetworkError("Нет соединения с чатом");
    }

    this.socket.send(JSON.stringify(data));
  }

  public close() {
    this.stopPing();

    if (!this.socket) {
      return;
    }

    this.socket.removeEventListener("message", this.handleMessage);
    this.socket.removeEventListener("close", this.handleClose);
    this.socket.close();
    this.socket = null;
  }

  private startPing() {
    this.pingTimer = setInterval(() => this.send({ type: "ping" }), this.pingInterval);
  }

  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private handleMessage = (event: MessageEvent) => {
    let data: unknown;

    try {
      data = JSON.parse(String(event.data));
    } catch {
      return;
    }

    if (!isPong(data)) {
      this.emit("message", data);
    }
  };

  private handleClose = (event: CloseEvent) => {
    this.stopPing();
    this.socket = null;
    this.emit("close", { wasClean: event.wasClean, code: event.code, reason: event.reason });
  };
}
