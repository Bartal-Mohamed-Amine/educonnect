# API EduConnect. L'app mobile n'est pas dans cette image.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/core/package.json packages/core/
RUN npm ci --workspace @educonnect/api --workspace @educonnect/core
COPY packages/core packages/core
COPY apps/api apps/api
RUN npm run build --workspace @educonnect/api

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/core/package.json packages/core/
RUN npm ci --omit=dev --workspace @educonnect/api && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle
WORKDIR /app/apps/api
USER node
EXPOSE 3001
CMD ["sh", "-c", "node dist/db/migrate.js && exec node dist/server.js"]
