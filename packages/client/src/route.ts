/** Join links keep the token in the URL fragment, which browsers never send to a server. */
export function joinLink(gameId: string, token: string): string {
  return `${location.origin}${location.pathname}#/game/${gameId}/${token}`;
}

export interface GameRoute {
  gameId: string;
  /** Empty when this tab has never been given a token for the game. */
  tokens: string[];
}

const storageKey = (gameId: string) => `terra-mystica:${gameId}`;

export function storeTokens(gameId: string, tokens: string[]) {
  sessionStorage.setItem(storageKey(gameId), JSON.stringify(tokens));
}

/** Reads the fragment. A token in it moves to sessionStorage and is removed from the address bar. */
export function readRoute(): GameRoute | null {
  const match = /^#\/game\/([^/]+)(?:\/([^/]+))?$/.exec(location.hash);
  if (!match) return null;
  const [, gameId, token] = match;
  if (token) {
    storeTokens(gameId, [token]);
    history.replaceState(null, "", `#/game/${gameId}`);
  }
  return { gameId, tokens: JSON.parse(sessionStorage.getItem(storageKey(gameId)) ?? "[]") };
}
