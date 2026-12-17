# syntax=docker/dockerfile:1
# ArchLink web — production image. Build from the repo root:
#   docker build -f apps/web/Dockerfile .

FROM node:26-slim AS build
RUN npm install -g pnpm@12.26.0
WORKDIR /repo
COPY packages/api-client ./packages/api-client
COPY apps/web ./apps/web
WORKDIR /repo/apps/web
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
RUN pnpm build
# server.js serves static files only if they sit next to it.
RUN cp -r public .next/standalone/apps/web/ && cp -r .next/static .next/standalone/apps/web/.next/

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
