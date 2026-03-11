FROM node:20-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
ENV NODE_OPTIONS=--max-old-space-size=1024
RUN npm install --prefer-offline 2>/dev/null || npm install
COPY . .
RUN rm -f tsconfig.tsbuildinfo && npm run build

FROM node:20-slim
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
RUN mkdir -p /app/uploads
EXPOSE 4000
CMD ["node", "dist/main.js"]
