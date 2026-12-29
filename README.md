# Highway to Heaven

The website of a made-up airport. A practice project: Next.js and NestJS in one repo.

## Start

You need Docker.

```bash
docker compose up
```

- The site: http://localhost:8080
- The api: http://localhost:8080/api/health
- Emails the app sends: http://localhost:8025

Changes in `src`, `app` and `migrations` folders show up by themselves. After changing a `package.json` or another settings file, stop and start again: `docker compose up` rebuilds what changed.

Local AI is optional: `docker compose --profile ollama up`

## Check the code

You need Node 24 and pnpm. Run `pnpm install` once.

```bash
pnpm typecheck
pnpm lint
pnpm test                # fast tests, no Docker
pnpm test:integration    # starts its own Postgres and Redis, then removes them
```

What we build and why is in [docs/plan.md](docs/plan.md).
