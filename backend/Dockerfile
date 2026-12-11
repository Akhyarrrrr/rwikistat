# Build from the repository root: docker build -f backend/Dockerfile .
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/drizzle ./drizzle
COPY backend/content ./content
COPY backend/src ./src
# The uploads volume takes this folder's owner on first use.
RUN mkdir uploads && chown node:node uploads
USER node
EXPOSE 8080
CMD ["node", "src/server.ts"]
