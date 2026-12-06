# Codexus MMS: single container with web app and API
FROM node:22-bookworm-slim AS web
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=web /app/client/dist /app/client/dist
VOLUME ["/app/server/data"]
EXPOSE 4000
CMD ["sh", "-c", "node src/seed.js && node src/index.js"]
