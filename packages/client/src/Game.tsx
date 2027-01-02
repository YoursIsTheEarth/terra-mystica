import type { Command, GameState } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { useEffect, useRef, useState } from "react";
import { connect, type Status } from "./connection";
import type { GameRoute } from "./route";
import { cuesForUpdate, playBest, playCue, unlockAudio } from "./sound";
import { Table } from "./Table";
import { waitingSeat } from "./tray";

export function Game({ gameId, tokens }: GameRoute) {
  const [status, setStatus] = useState<Status>("connecting");
  const [seats, setSeats] = useState<number[]>([]);
  const [view, setView] = useState<TableView | null>(null);
  const [reject, setReject] = useState<string | null>(null);
  const connection = useRef<ReturnType<typeof connect>>(null);
  const previous = useRef<GameState | null>(null);
  const seatsRef = useRef<number[]>([]);
  seatsRef.current = seats;

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const opened = connect(gameId, tokens, {
      onStatus: setStatus,
      onSeats: setSeats,
      onView: setView,
      onReject: (reason) => { setReject(reason); playCue("invalid-action"); },
      onState: (next, command) => {
        const before = previous.current;
        playBest(cuesForUpdate(before, next.state, command, seatsRef.current));
        const wasWaiting = before ? waitingSeat(before) : null;
        const nowWaiting = waitingSeat(next.state);
        if (nowWaiting !== null && nowWaiting !== wasWaiting && seatsRef.current.includes(nowWaiting)) playCue("your-turn-alert");
        previous.current = next.state;
      },
    });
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
