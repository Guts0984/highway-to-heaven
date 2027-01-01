---
name: tests-and-docker
description: Test, Docker and deploy rules for this project. Load before writing or running tests, or changing Dockerfiles, compose files, GitHub Actions or the deploy.
---

# Tests and Docker

- Vitest for unit tests, real Postgres and Redis for integration tests, Playwright for e2e.
- Tests live in a `tests` folder next to `src`, never inside `src`. It has the same folders as `src`, but only those that have tests: `src/error/error-handler.ts` is tested in `tests/error/`.
- Tests use `compose.test.yaml` with their own databases, never the development database. AI is always the fake adapter.
- One `docker compose up` starts everything with hot reload, migrations included.
- Every container has a memory and CPU limit and a maximum log size on the server. A deploy touches only our own containers and never uses ports 80 or 443.
- GitHub Actions builds the images, never the server.
