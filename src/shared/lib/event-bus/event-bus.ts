type Handler<Args extends unknown[]> = (...args: Args) => void;

export class EventBus<Events extends Record<string, unknown[]>> {
  private listeners: { [E in keyof Events]?: Set<Handler<Events[E]>> } = {};

  public on<E extends keyof Events>(event: E, handler: Handler<Events[E]>) {
    (this.listeners[event] ??= new Set()).add(handler);
  }

  public off<E extends keyof Events>(event: E, handler: Handler<Events[E]>) {
    this.listeners[event]?.delete(handler);
  }

  protected emit<E extends keyof Events>(event: E, ...args: Events[E]) {
    [...(this.listeners[event] ?? [])].forEach((handler) => handler(...args));
  }
}
