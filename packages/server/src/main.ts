import { fileURLToPath } from "node:url";
import { DEFAULT_PORT } from "@terra-mystica/protocol";
import { buildServer } from "./server.js";

const { PORT, DATA_PATH, ALLOWED_ORIGINS } = process.env;

const app = buildServer({
  dataPath: DATA_PATH ?? "./data/games.sqlite",
  allowedOrigins: ALLOWED_ORIGINS?.split(",").map((origin) => origin.trim()),
  clientDist: fileURLToPath(new URL("../../client/dist", import.meta.url)),
});
console.log(`Terra Mystica server on ${await app.listen({ host: "127.0.0.1", port: Number(PORT ?? DEFAULT_PORT) })}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => app.close());
