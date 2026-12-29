FROM node:24-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_HOME=/opt/corepack NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && corepack install && pnpm --version && chmod -R a+rX /opt/corepack && chown node:node /app
USER node

# The lockfile is already checked by every install outside Docker, so it is trusted here.
FROM base AS dependencies
COPY --chown=node:node apps/web/package.json apps/web/
COPY --chown=node:node packages/contracts/package.json packages/contracts/
COPY --chown=node:node packages/config/package.json packages/config/
RUN --mount=type=cache,id=hth-pnpm,target=/home/node/.cache,uid=1000,gid=1000 \
  pnpm install --trust-lockfile --store-dir /home/node/.cache/store --frozen-lockfile --filter "@hth/web..."

FROM dependencies AS dev
COPY --chown=node:node packages/config packages/config
COPY --chown=node:node packages/contracts packages/contracts
COPY --chown=node:node apps/web apps/web
WORKDIR /app/apps/web
COPY infra/dev/start.sh /app/start-dev.sh
CMD ["sh", "/app/start-dev.sh"]

FROM dev AS build
RUN pnpm --filter @hth/contracts build && pnpm build

FROM node:24-slim AS prod
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
USER node
CMD ["node", "apps/web/server.js"]
