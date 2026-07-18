# syntax=docker/dockerfile:1.7
# Build from the monorepo root: docker build -f apps/admin/Dockerfile .
# (npm workspaces need the whole workspace tree to install correctly.)

# ---- deps: install once, cached until any package.json changes ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY --parents apps/*/package.json packages/*/package.json ./
RUN npm ci --legacy-peer-deps

# ---- build ----
FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY tsconfig.base.json ./
COPY apps/admin apps/admin
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace=@cdc-platform/admin

# ---- runtime: Next.js standalone output only, no source or full node_modules ----
FROM node:20-alpine AS runtime
RUN addgroup -S cdc && adduser -S cdc -G cdc
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3002
WORKDIR /app
# Next.js traces the standalone bundle relative to the monorepo root, so the
# server entrypoint lands at apps/admin/server.js within this copy.
COPY --from=build /app/apps/admin/.next/standalone ./
COPY --from=build /app/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=build /app/apps/admin/public ./apps/admin/public
WORKDIR /app/apps/admin
USER cdc
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3002)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
