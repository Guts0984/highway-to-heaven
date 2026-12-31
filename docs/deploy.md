# Deploy

How the site gets online, how to go back to an older version, and what the owner sets up once.

## Every push

```text
You push to main
        ↓
GitHub runs all checks and tests
        ↓
GitHub builds four images: api, worker, web, nginx
        ↓
GitHub asks Coolify to deploy
        ↓
Coolify downloads the images, then replaces our containers
        ↓
GitHub waits until the site shows the new version
```

- If something fails before the containers are replaced, the old version stays online. If the new version itself doesn't start, the site is down until you [go back](#go-back-to-an-older-version).
- https://hth.portfoliostore.net/version shows which commit is online.
- Coolify starts `compose.coolify.yaml`.

## How the other sites stay safe

- **Memory:** each container has a limit, about 1.3 GB together. A container that wants more is stopped by Linux and started again, without touching the others.
- **CPU:** when the core is busy, the other sites go first.
- **Disk:** logs have a maximum size. The database, files and old images don't, so look at `df -h /` now and then.
- **Network:** we open no ports, and Coolify sends us only our own domain.

**If something is wrong,** open this app in Coolify and press Stop. That stops only our containers. Don't restart the server or Docker.

## Set up once

Do the steps in this order. Never change anything that belongs to another site.

**1. Check the server**

- `free -h`: at least 1.5 GB under `available`.
- `df -h /`: at least 10 GB free.
- `vmstat 1 10`: the `id` column, the free part of the CPU, is mostly over 70.
- `uname -m` says `x86_64`, and `docker compose version` is 2.25 or newer.
- Open the other sites, so you know that they work now.
- Make a snapshot of the server at your provider, if they offer it.

**2. Push to `main`**

GitHub builds the images. The `deploy` job is skipped, because it is still switched off.

**3. Check that the images are public**

On GitHub, open your profile → Packages. `hth-api`, `hth-worker`, `hth-web` and `hth-nginx` must be public. If one is private: Package settings → Change visibility → Public. They contain only code that is already public.

**4. Add the DNS record**

An `A` record for `hth.portfoliostore.net` with the server's IP.

**5. Create the app in Coolify**

- New project → New → Public repository → `https://github.com/Guts0984/highway-to-heaven`, branch `main`.
- Build strategy: Compose. Base directory: `/`. Compose location: `/compose.coolify.yaml`. Never `/compose.yaml`: that one is for your computer and has no limits.
- Domains: only the service `nginx` gets one, `https://hth.portfoliostore.net` with port `80`.
- Advanced → Auto deploy: Manual deployments only. GitHub Actions starts the deploys.
- Environment variables: nothing to fill in. If there is an empty `SOURCE_COMMIT`, delete it, because it would hide the real one. Coolify makes the passwords for Postgres and MinIO. Don't change the Postgres one later, because the database keeps the first one.
- Press Deploy, then open the site.

**6. Watch for 10 minutes**

Run `free -h` and `vmstat 1 10` again, and open the other sites. Go on only if everything looks fine.

**7. Let GitHub start deploys**

- In Coolify, the API must be on: Settings → Advanced → API access. This is a setting for the whole Coolify, so look first. It doesn't restart anything.
- Keys & Tokens → API tokens: create one with only the `Deploy` permission, limited to this app. Then it can't touch the other sites, even if it leaks.
- In the app, open Webhooks and copy the Deploy webhook URL.
- On GitHub: Settings → Secrets and variables → Actions. Add the secrets `COOLIFY_WEBHOOK` and `COOLIFY_TOKEN`, and the variable `DEPLOY_ENABLED` with the value `true`.

**8. Check**

- Push any change. The whole CI run must be green.
- The other sites still work.

To stop automatic deploys, set `DEPLOY_ENABLED` to `false`.

## Go back to an older version

1. On GitHub, open the last commit that worked and copy its full ID.
2. In Coolify, open the app → Git source → Commit SHA. Paste the ID and save.
3. Press Redeploy, then check `/version`.

Until you put `HEAD` back in that field, Coolify keeps deploying the old commit, and the `deploy` job on GitHub fails. Put it back once the fix is pushed.

This changes only the code. The database stays as it is, which is why every migration must also work with the previous version.

## Database copies

The `postgres-backup` container saves one copy a day, just after midnight UTC, and keeps the last 7. They are on the same server, so they help against mistakes, not against losing the server.

To restore, open that container's terminal in Coolify. This replaces everything in the database:

```bash
ls /backups
pg_restore --clean --if-exists --dbname hth /backups/hth-2026-12-29.dump
```
