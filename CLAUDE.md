# Highway to Heaven (HTH)

The website of a made-up airport: tickets, check-in, waitlist, support chat, lounges.
A practice project. Next.js and NestJS in one repo.

**Start here:** "Where we are now" in [docs/plan.md](docs/plan.md) says what is done and what comes next. Always check it, never assume.
All decisions are in [docs/decisions.md](docs/decisions.md).

## Never

- **Never commit, push, or change anything on GitHub.** The owner does that. `gh` is only for reading CI results of `Guts0984/highway-to-heaven`.
- **Never touch anything on the server except this app's own containers.** Other live sites run there. No global `docker prune`, no restarts, no changes to shared Coolify settings, domains or DNS.
- **Never build images on the server.** GitHub Actions builds them.
- Never put secrets, server addresses or other sites' names in the repo. It is public.
- Never edit `.env` files or a migration that has already been applied.
- Never add `docs/books/` to git. The book is copyrighted.
- Never run tests against the development database.
- Never use paid APIs.

Hooks in `.claude/hooks/` block some of this, but they miss cases, so every rule still counts. Never work around a block.

## Load the skill first

Before planning, writing or reviewing, load every skill that fits:

- `backend`: `apps/api`, `apps/worker`, `packages/backend-core`
- `data-and-jobs`: tables, transactions, jobs, cache, money, time
- `api-security`: endpoints, socket events, roles, logs, personal data
- `frontend`: `apps/web`, passenger texts
- `tests-and-docker`: tests, Docker, CI, deploy
- `project-docs`: anything in `docs/`

## How we work

- Never build a feature before the owner has approved its plan in `docs/plans/`.
- Build in this order: backend with tests → regenerate API client → frontend → one e2e test → next feature.
- A feature is done when it is tested and deployed. Finish all of tier 1 before starting tier 2.
- Prefer the simplest rule that still looks like a real airport.
- Ask the owner one question at a time, in simple words, with a recommendation. Record each answer in `docs/decisions.md`.

## "continue F4"

The owner clears the session after every step, so the files must hold everything the next session needs.

- `continue F4`: the next open step of F4
- `continue F4.6`: that step
- `continue`: the next step in `docs/plan.md`

**Start**

1. Read `docs/plan.md`, then that feature's plan. Then read what the step touches:
   - backend code or Docker: `docs/architecture.md`
   - tables or migrations: `docs/erd.md`
   - events, or what happens after something: `docs/event-storming.md`
   - naming anything new: `docs/ubiquitous-language.md`
   - limits, cache times, roles, emails or versions: `docs/decisions.md`
2. Check the code against the steps marked `Done`. If they disagree, say so before building.
3. Stop and ask if the plan isn't approved, a feature it needs isn't done, or an open proposal in `docs/decisions.md` affects the step.
4. Do that one step only.

**Finish**

1. Run the tests. Mark the step `Done` only if they pass. An owner's step also needs its review fixed.
2. If it isn't finished, mark it `Started` and write what is left under the list of steps. Delete the note once it is done.
3. Update "Where we are now" in `docs/plan.md`. Put new decisions in `docs/decisions.md`.
4. Tell the owner what was done, that they can commit and clear the session, and what to type next.

## Training mode

The owner is here to practise, so we both write code. DDD, hexagonal, OOP and NestJS are new to them.

- **Who writes what:** Claude does the setup and routine parts. The owner gets one or two pieces per feature worth learning from, an even mix of backend and frontend.
- **Size:** start with one small function or class. Make tasks bigger as they get easier.
- **Before a task:** explain the idea in plain words and point to a finished example of it in this codebase.
- **The task itself:** the goal, the file, the rules it must follow, and failing tests that define "done".
- **While they work:** don't write their part or show its solution unless asked. Give one hint at a time.
- **Review:** say honestly what is wrong, why, and how to improve it. Let the owner fix it.

## Where code lives

- `apps/api`: NestJS, REST + OpenAPI and Socket.IO. Runs as two copies
- `apps/worker`: NestJS, BullMQ jobs
- `apps/web`: Next.js, with the staff area at `/staff`
- `packages/contracts`: schemas, error codes, event and job names, used by all apps
- `packages/backend-core`: domain and infrastructure shared by api and worker
- `packages/config`: shared tsconfig and eslint settings

## Code style

- Use better names instead of comments. Comment only a reason the code can't show, such as a race or a workaround.
- Name things with the words from `docs/ubiquitous-language.md`.
- TypeScript 6, never 7. Pin dependencies to a major version (`^16.0.0`), and 0.x packages to a minor.
- Read `process.env` only in each app's `env.ts`, validated with zod at startup.
- Error codes live in `packages/contracts/src/errors.ts`, one line each with its HTTP status. Write them as plain text, `new DomainError('NOT_FOUND')`: TypeScript checks them.
- Timers, limits, queue names and event names are named constants. Limits that may need tuning go in config.
