# F1. Setup and login

One command starts everything on your computer, every push goes online, and people can log in.

**Not included:** flights or anything about the airport itself.

## 1. What must always be true

1. `docker compose up` is the only command needed to work.
2. Tests can never reach the development database.
3. A missing setting stops the app at start, with a clear message.
4. Nothing on the server except our own containers is touched.
5. Stolen refresh tokens stop working as soon as they are noticed.
6. Another website can't do anything in the name of a logged-in user.

## 2. Folders

```text
apps/
  api              the backend
  worker           background jobs
  web              the website
packages/
  contracts        names and schemas all apps share
  backend-core     code shared by api and worker
  config           shared settings
infra/             nginx and Docker helpers
tests/             setup for integration tests
docs/
```

## 3. Docker

**The files**

- `compose.yaml`: what `docker compose up` reads. It only loads the next two.
- `compose.base.yaml`: what all setups share.
- `compose.dev.yaml`: your computer, with hot reload.
- `compose.test.yaml`: tests. Own project, own Postgres and Redis, kept in memory.
- `compose.prod.yaml`: the server. Ready-made images, memory and CPU limits.
- `compose.coolify.yaml`: what Coolify reads. It loads the base and the server file.

**The start order**

```text
postgres and redis start
        ↓
migrate    creates the tables, runs once
        ↓
seed       adds demo data, only if empty
        ↓
api-1, api-2 and worker start
        ↓
nginx      opens the door, web is behind it too
```

**Also running**

- `minio` for files. It stays on one exact version and has no public address, so only our api and worker can reach it.
- `mailpit` for emails.
- `ollama` for local AI, only with `--profile ollama`.

Each app has one Dockerfile with three stages: `dev` for hot reload, `build` for compiling, and `prod` with only what is needed to run.

## 4. From push to server

```text
You push to main
        ↓
GitHub checks the code and runs all tests
        ↓
GitHub builds the images and stores them
        ↓
Coolify starts them on the server
```

**A deploy**

- Only the `main` branch is deployed.
- Migrations run before the new version starts.
- **Our** site may be offline for a short time, because Coolify stops the old version first.
- If the new version is broken, the owner starts the previous one again in Coolify. Its images are still stored. The steps are in [Deploy](../deploy.md#go-back-to-an-older-version).
- A migration must also work with the previous version of the code. Otherwise going back would break the site.

**The server**

- The database is copied every night. Copies are kept for 7 days.
- Our nginx sits behind Coolify's proxy, so it must read the visitor's real IP from the proxy. Otherwise all visitors share one rate limit.

**The other sites must not notice anything**

- A deploy stops and starts only our own containers.
- Every container has a memory and CPU limit. Together they leave enough room for the other sites.
- Container logs have a maximum size, so they can't fill the shared disk.
- Images are built on GitHub, never on the server.
- We don't use ports 80 and 443. Coolify's proxy does, and it sends us only our own domain.

**What only the owner can do**

- The DNS record for `hth.portfoliostore.net`.
- The new app in Coolify.
- The secrets in GitHub.

The exact steps are in [Deploy](../deploy.md#set-up-once).

## 5. The base every feature uses

- **`env.ts`:** checks all settings at start.
- **`DomainError` and one filter:** every error has the same format.
- **Logs:** JSON on the server, readable text on your computer, with a trace ID that follows a request into its jobs.
- **`/health`:** checks api, Postgres and Redis.
- **Job table:** save a job in Postgres first, then send it to Redis. Books call this pattern an "outbox".
- **Email job:** sends through Mailpit. `email_log` prevents duplicates.
- **Audit log:** records what staff change.
- **Bull Board:** a page with all jobs and a retry button. Ops admins only.
- **Rate limits:** in nginx and the api. The numbers are in [decisions](../decisions.md#limits).

**How the job table works**

- Each row has `sent_at` and `done_at`.
- The worker sends new rows every second.
- A row sent more than 5 minutes ago that still isn't done is sent again. It keeps the same job ID, so a job that still exists isn't duplicated.
- Redis gets only the job's ID. The worker reads the rest from Postgres and erases it when the job is done, because it can hold an email address or a login link.
- A job that fails is tried 5 times, then it waits in Bull Board.

## 6. Login

```text
You send email and password
        ↓
api checks them and gives you two cookies:
        access   works for 15 minutes
        refresh  works for 30 days
        ↓
15 minutes later, access has run out
        ↓
the browser sends refresh, and gets two new cookies
        ↓
the old refresh cookie no longer works
```

**Stolen cookies.** If a used refresh token comes back, someone probably copied it. That login then ends on all its devices. One exception: two open tabs may refresh together, so the previous token still works for 10 seconds.

**Requests from other websites (CSRF).** Browsers attach cookies by themselves, so another site could try to use someone's login. Two protections:

- Both cookies are `HttpOnly` and `SameSite=Lax`, and on the live site also `Secure`.
- The api checks where a request comes from (its `Origin`). It refuses every change and every Socket.IO connection from another site. No `GET` changes anything.

**Demo accounts** are open to everyone, so they can use the app but not take it over. They can't:

- change their password or email
- invite staff or change roles
- open Bull Board

**Endpoints**

- `POST /auth/sign-up`: creates a user, sends a verification email
- `POST /auth/verify-email`: confirms the email
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/password-reset`: sends the email
- `POST /auth/password-reset/confirm`: sets the new password, logs out everywhere
- `GET /auth/me`: who am I, and which roles do I have
- `POST /staff/invites`: an admin invites staff
- `POST /staff/invites/accept`

## 7. What can go wrong

- **Wrong email or password:** the same message for both, so nobody can find out which emails exist.
- **Sign-up with a known email:** the same answer as for a new one. The owner of the email gets a note.
- **Email not verified:** login works, holding seats doesn't.
- **Email link used twice or too old:** "This link no longer works", with a button for a new one.
- **Role removed while logged in:** it works for at most 15 more minutes.
- **Demo user tries something forbidden:** `403 DEMO_NOT_ALLOWED`.
- **Request from another website:** `403 ORIGIN_NOT_ALLOWED`.

## 8. Tables

- `user`: unique `email`, password as an Argon2id hash, `language`
- `organization`, `membership`: who has which role where
- `refresh_token`: only the hash, `family_id`, `used_at`
- `email_token`: for verification, reset and invites. Only the hash, works once
- `job`, `email_log`, `audit_log`: see section 5. They exist since F1.4. F1.6 links `audit_log.actor_id` to `user`

## 9. Pages

- Sign up
- Log in, with demo buttons such as "Enter as passenger" and "Enter as gate agent"
- Verify email
- Reset password
- Accept invite
- Home, still empty
- `/staff`, still empty

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F1.1** Claude: folders, Docker, hot reload, test setup. **Done**
- **F1.2** Claude: CI and the first deploy of an almost empty app. **Done**
- **F1.3** Claude: base, part 1: settings, errors, logs, health. **Done**
- **F1.4** Claude: base, part 2: job table, email job, audit log, rate limits. **Done**
- **F1.5** **Owner, task A:** `Money`
- **F1.6** Claude: login backend, CSRF protection, invites, demo users, Bull Board
- **F1.7** Claude: sign-up page, as the example form
- **F1.8** **Owner, task B:** login form
- **F1.9** Claude: log out, verify email, reset password, accept invite, demo login buttons
- **F1.10** Claude: hooks for format, forbidden imports, type check
- **F1.11** Both: e2e test, review, deploy

**After F1.6, before F1.7:** Claude walks the owner through one email from start to finish, with a link to the exact line for each step: sign-up → `addJob` → `JobSender` → Redis → `JobPicker` → `SendEmailHandler` → Mailpit. The owner stopped the F1.4 review here, because nothing calls `addJob` before sign-up exists. Not reviewed yet: `email-texts.ts`, `email-sender.ts`, `smtp-email-sender.ts`, `notifications.module.ts`, `audit-log.ts`, `with-timeout.ts`, the rate limit files and the tests. Delete this note when it is done.

### Task A: `Money` (backend, OOP)

A class that holds whole cents and a currency, `EUR` or `USD`.

- It has `add`, `subtract`, `multiply` (rounds to a whole cent) and `isLessThan`.
- It refuses decimals such as `10.5` cents.
- It refuses to add, subtract or compare euros with dollars.
- Each operation returns a new `Money` and never changes the old one.

**You learn:** a class that can't exist in a wrong state.

### Task B: login form (frontend)

- Email, password and a "Log in" button.
- An error message and a loading state.
- Goes to the right page afterwards.

The sign-up form shows the pattern.

**You learn:** React Hook Form, calling the API, showing errors.

## 11. Tests

**Unit**

- `Money`

**Integration**

- A reused refresh token ends the login. Two tabs refreshing together don't.
- Redis is wiped with a job waiting: the job still runs.
- An email job runs twice: one email.
- A passenger can't open staff endpoints.
- A request or socket connection from another website is refused.
- A password reset logs out every device.
- A demo admin can't invite staff, change roles or open Bull Board.

**e2e**

- Sign up, click the link in Mailpit, log in, log out.

## 12. Done when

- [ ] A fresh clone starts with `docker compose up`
- [x] Changing a file in web, api or worker shows up without a restart
- [x] A push to `main` is online without manual steps
- [ ] You can log in at `hth.portfoliostore.net`
- [ ] The other sites on the server work as before
