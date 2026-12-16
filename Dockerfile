# Center CMS: one login for every brand CMS. The final image holds only production dependencies.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx next build

FROM node:22-bookworm-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
# --chown here instead of a later `RUN chown -R`, which would copy every file into a second layer.
COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/.next ./.next
COPY --chown=node:node --from=build /app/package.json /app/next.config.ts ./
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node lib/password.mjs ./lib/password.mjs
USER node
EXPOSE 3200
# Create the tables if missing (never touches data), then serve.
CMD ["sh", "-c", "node scripts/init-db.mjs && npx next start -p 3200"]
