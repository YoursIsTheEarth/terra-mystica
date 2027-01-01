import { fileURLToPath } from "node:url";
import { DEFAULT_PORT } from "@terra-mystica/protocol";
import { buildServer } from "./server.js";

// HOST defaults to loopback. Only a container sets it wider, and the container's port is then published on loopback.
const { HOST, PORT, DATA_PATH, ALLOWED_ORIGINS } = process.env;

const app = buildServer({
  dataPath: DATA_PATH ?? "./data/games.sqlite",
  allowedOrigins: ALLOWED_ORIGINS ? ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()) : undefined,
  clientDist: fileURLToPath(new URL("../../client/dist", import.meta.url)),
});
console.log(`Terra Mystica server on ${await app.listen({ host: HOST ?? "127.0.0.1", port: Number(PORT ?? DEFAULT_PORT) })}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => app.close());
