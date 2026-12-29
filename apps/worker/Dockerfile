FROM node:24-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_HOME=/opt/corepack
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && corepack install && pnpm --version && chmod -R a+rX /opt/corepack && chown node:node /app
USER node

# The lockfile is already checked by every install outside Docker, so it is trusted here.
FROM base AS dependencies
COPY --chown=node:node apps/worker/package.json apps/worker/
COPY --chown=node:node packages/backend-core/package.json packages/backend-core/
COPY --chown=node:node packages/contracts/package.json packages/contracts/
COPY --chown=node:node packages/config/package.json packages/config/
RUN --mount=type=cache,id=hth-pnpm,target=/home/node/.cache,uid=1000,gid=1000 \
  pnpm install --trust-lockfile --store-dir /home/node/.cache/store --frozen-lockfile --filter "@hth/worker..."

FROM dependencies AS dev
COPY --chown=node:node packages packages
COPY --chown=node:node apps/worker apps/worker
WORKDIR /app/apps/worker
RUN pnpm build
COPY infra/dev/start.sh /app/start-dev.sh
CMD ["sh", "/app/start-dev.sh"]

FROM dev AS build
RUN pnpm --filter "@hth/worker" deploy --prod --legacy /app/out

FROM node:24-slim AS prod
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/out ./
USER node
CMD ["node", "--enable-source-maps", "dist/main.js"]
