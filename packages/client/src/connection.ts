import type { Command } from "@terra-mystica/engine";
import { WS_PATH, type ClientMessage, type ServerMessage, type TableView } from "@terra-mystica/protocol";

const PING_MS = 25_000;
const MAX_BACKOFF_MS = 15_000;

/** "refused" is final: the server rejected the join, so retrying would not help. */
export type Status = "connecting" | "open" | "refused";

export interface Handlers {
  onStatus(status: Status): void;
  onSeats(seats: number[]): void;
  onView(view: TableView): void;
  onReject(reason: string): void;
  onState?(view: TableView, command: import("@terra-mystica/engine").Command): void;
}

/** Joins a game and keeps the socket alive, re-joining with backoff whenever it drops. */
export function connect(gameId: string, tokens: string[], handlers: Handlers) {
  let socket: WebSocket;
  let joined = false;
  let stopped = false;
  let attempts = 0;
  let clientSeq = 0;
  let ping: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const post = (message: ClientMessage) => socket.send(JSON.stringify(message));

  function stop() {
    stopped = true;
    clearInterval(ping);
    clearTimeout(retry);
    socket.close();
  }

  function receive(message: ServerMessage) {
    if (message.type === "welcome") {
      joined = true;
      attempts = 0;
      handlers.onSeats(message.seats);
      handlers.onView(message.view);
      handlers.onStatus("open");
    } else if (message.type === "state") {
      handlers.onView(message.view);
      handlers.onState?.(message.view, message.command);
    } else if (message.type === "reset") {
      handlers.onView(message.view);
    } else if (message.type === "reject") {
      handlers.onReject(message.reason);
      if (!joined) {
        handlers.onStatus("refused");
        stop();
      }
    }
  }

  function open() {
    joined = false;
    clientSeq = 0;
    handlers.onStatus("connecting");
    socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${WS_PATH}`);
    socket.onopen = () => {
      post({ type: "join", gameId, tokens });
      ping = setInterval(() => post({ type: "ping" }), PING_MS);
    };
    socket.onmessage = (event) => { if (!stopped) receive(JSON.parse(event.data)); };
    socket.onclose = () => {
      clearInterval(ping);
      if (stopped) return;
      handlers.onStatus("connecting");
      retry = setTimeout(open, Math.min(MAX_BACKOFF_MS, 500 * 2 ** attempts++));
    };
  }

  open();
  return {
    send(command: Command) {
      if (joined && socket.readyState === WebSocket.OPEN) post({ type: "command", clientSeq: ++clientSeq, command });
    },
    /** Sets the reset vote of every seat held here. */
    reset(vote: boolean) {
      if (joined && socket.readyState === WebSocket.OPEN) post({ type: "reset", vote });
    },
    stop,
  };
}
