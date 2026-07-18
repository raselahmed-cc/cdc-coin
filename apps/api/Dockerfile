# syntax=docker/dockerfile:1.7
# Build from the monorepo root: docker build -f apps/api/Dockerfile .
# (npm workspaces need the whole workspace tree to install correctly.)

# ---- deps: install once, cached until any package.json changes ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY --parents apps/*/package.json packages/*/package.json ./
RUN npm ci --legacy-peer-deps

# ---- build: compile TypeScript + generate the Prisma client ----
FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl
COPY --from=deps /app/node_modules ./node_modules
COPY tsconfig.base.json ./
COPY apps/api apps/api
# Only needed so `prisma generate` can parse the schema; no DB connection is made.
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
RUN npx prisma generate --schema apps/api/prisma/schema.prisma
RUN npm run build --workspace=@cdc-platform/api

# ---- prune: drop devDependencies for a smaller runtime image ----
FROM node:20-alpine AS prune
WORKDIR /app
COPY package.json package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json apps/api/package.json
RUN npm prune --omit=dev --workspace=@cdc-platform/api

# ---- runtime ----
FROM node:20-alpine AS runtime
RUN apk add --no-cache openssl dumb-init && addgroup -S cdc && adduser -S cdc -G cdc
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prune /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
WORKDIR /app/apps/api
USER cdc
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
