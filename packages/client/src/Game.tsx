import type { Command } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { useEffect, useRef, useState } from "react";
import { connect, type Status } from "./connection";
import type { GameRoute } from "./route";
import { Table } from "./Table";

export function Game({ gameId, tokens }: GameRoute) {
  const [status, setStatus] = useState<Status>("connecting");
  const [seats, setSeats] = useState<number[]>([]);
  const [view, setView] = useState<TableView | null>(null);
  const [reject, setReject] = useState<string | null>(null);
  const connection = useRef<ReturnType<typeof connect>>(null);

  useEffect(() => {
    const opened = connect(gameId, tokens, { onStatus: setStatus, onSeats: setSeats, onView: setView, onReject: setReject });
    connection.current = opened;
    return opened.stop;
  }, [gameId, tokens]);

  const send = (command: Command) => {
    setReject(null);
    connection.current?.send(command);
  };

  return (
    <>
      {reject && (
        <div className="notice" role="alert">
          The server refused: {reject} <button onClick={() => setReject(null)}>Dismiss</button>
        </div>
      )}
      {status === "connecting" && <div className="notice" role="status">Connecting…</div>}
      {status === "refused" && <div className="notice" role="status">Could not join this game. <a href="#/">Lobby</a></div>}
      {view && <Table view={view} seats={seats} connected={status === "open"} onCommand={send} onReset={(vote) => connection.current?.reset(vote)} />}
    </>
  );
}
