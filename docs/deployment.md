# Running the table in a container

The game runs as one container: the server, the rules engine, and the built browser client. Saved games live in a Docker volume, so they survive rebuilding or replacing the container.

## Requirements

- Docker with the Compose plugin (Docker Desktop on Windows or macOS, Docker Engine on Linux).
- Git, to fetch the code.

## Start it

```bash
git clone https://github.com/YoursIsTheEarth/terra-mystica.git
cd terra-mystica
docker compose up -d --build
```

The first build takes a few minutes. Check that it is running:

```bash
docker compose ps
```

The status should read `healthy` after about ten seconds.

## Play on the same machine

Open http://localhost:8787 in a browser.

1. Choose the player count and setup, then **Create game**.
2. For one shared screen, press **Play hot-seat in this browser**.
3. For separate browsers, copy each seat's link to the person playing that seat. The links are shown only once, so copy them before leaving the page. A link holds that seat's secret token; anyone with the link can play that seat.

## Day-to-day commands

| Task | Command |
| --- | --- |
| Stop | `docker compose down` |
| Start again | `docker compose up -d` |
| Update to the latest code | `git pull`, then `docker compose up -d --build` |
| See the server log | `docker compose logs -f game` |
| Use another port | `PORT=9000 docker compose up -d` |
| Delete all saved games | `docker compose down -v` |

## Letting other people join

The container's port is published on `127.0.0.1` only. Nothing outside the machine can reach it, and that is deliberate: do not change the port mapping or forward a router port. Put one of these in front of it on the same machine instead.

### Tailscale Serve (recommended)

Every player installs Tailscale and is on your tailnet, or you share the machine with them. On the machine running the container:

```bash
tailscale serve --bg 8787
```

Tailscale prints an `https://<machine>.<tailnet>.ts.net` address. Players open that address. Only devices you have admitted can reach it.

### Cloudflare Tunnel with Access

For players who will not install anything. It needs a domain on Cloudflare. Create a tunnel that forwards a hostname to `http://localhost:8787`, and put a Cloudflare Access policy on that hostname that lists the players' email addresses. Do not run a tunnel without an Access policy: the address would be open to the internet.

### If the page loads but the game will not connect

The server refuses game connections from a web address it does not recognise. If the proxy in front of it changes the address the server sees, name the public address when starting:

```bash
ALLOWED_ORIGINS=https://terra.example.ts.net docker compose up -d
```

## What has been checked

Checked on Linux with Docker 29: the image builds, the container reports healthy, moves played through it are still there after the container is removed and recreated, a connection from a foreign web origin is refused, and the port does not answer on the machine's network address.

Not yet checked: Docker Desktop on Windows or macOS, and play through Tailscale Serve or a Cloudflare Tunnel. The Tailscale and Cloudflare steps above follow those products' documented behaviour; confirm the exact commands against their current documentation.
