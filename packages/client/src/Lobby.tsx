import type { GameConfig } from "@terra-mystica/engine";
import { API_PREFIX, type CreateGameRequest, type CreateGameResponse, type ErrorResponse } from "@terra-mystica/protocol";
import { useState, type FormEvent } from "react";
import { joinLink, storeTokens } from "./route";

export function Lobby() {
  const [playerCount, setPlayerCount] = useState(2);
  const [setupMode, setSetupMode] = useState<GameConfig["setupMode"]>("variable");
  const [names, setNames] = useState(["", "", "", "", ""]);
  const [created, setCreated] = useState<CreateGameResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nameOf = (seat: number) => names[seat].trim() || `Player ${seat + 1}`;

  async function create(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const body: CreateGameRequest = {
      playerCount, config: { setupMode }, names: names.slice(0, playerCount).map((_, seat) => nameOf(seat)),
    };
    try {
      const response = await fetch(`${API_PREFIX}/games`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(((await response.json()) as ErrorResponse).error);
      setCreated(await response.json());
    } catch (cause) {
      setError(`Could not create the game: ${(cause as Error).message}`);
    }
  }

  if (created) {
    const { gameId, seatTokens, spectatorToken } = created;
    const playHotSeat = () => {
      storeTokens(gameId, seatTokens);
      location.hash = `#/game/${gameId}`;
    };
    return (
      <main className="lobby">
        <h1>Game created</h1>
        <p>Send each player their own link. These links are shown only once.</p>
        <ul>
          {seatTokens.map((token, seat) => <JoinLink key={token} label={nameOf(seat)} href={joinLink(gameId, token)} />)}
          <JoinLink label="Spectators" href={joinLink(gameId, spectatorToken)} />
        </ul>
        <button onClick={playHotSeat}>Play hot-seat in this browser</button>
      </main>
    );
  }

  return (
    <main className="lobby">
      <h1>Terra Mystica table</h1>
      <form onSubmit={create}>
        <label>Players{" "}
          <select value={playerCount} onChange={(event) => setPlayerCount(Number(event.target.value))}>
            {[2, 3, 4, 5].map((count) => <option key={count}>{count}</option>)}
          </select>
        </label>
        <label>Setup{" "}
          <select value={setupMode} onChange={(event) => setSetupMode(event.target.value as GameConfig["setupMode"])}>
            <option value="variable">Variable: choose factions and place dwellings</option>
            <option value="intro">Introductory: fixed factions and dwellings</option>
          </select>
        </label>
        {names.slice(0, playerCount).map((name, seat) => (
          <label key={seat}>Seat {seat + 1}{" "}
            <input
              value={name} placeholder={`Player ${seat + 1}`} maxLength={40}
              onChange={(event) => setNames(names.map((old, i) => (i === seat ? event.target.value : old)))}
            />
          </label>
        ))}
        <button type="submit">Create game</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

function JoinLink({ label, href }: { label: string; href: string }) {
  return <li>{label}: <a href={href} target="_blank" rel="noopener noreferrer">{href}</a></li>;
}
