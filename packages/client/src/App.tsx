import { useEffect, useState } from "react";
import { Game } from "./Game";
import { Lobby } from "./Lobby";
import { readRoute } from "./route";

export function App() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const update = () => setRoute(readRoute());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  if (!route) return <Lobby />;
  if (!route.tokens.length) {
    return <main className="lobby"><p>This tab has no seat token for the game. Open your join link again.</p><a href="#/">Lobby</a></main>;
  }
  return <Game key={[route.gameId, ...route.tokens].join("/")} {...route} />;
}
