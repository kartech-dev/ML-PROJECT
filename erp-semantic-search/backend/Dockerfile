# ─── Build Stage ─────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json ./
RUN npm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ─── Production Stage ─────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production

# Install only production deps
COPY package.json ./
RUN npm install --omit=dev --frozen-lockfile

# Copy compiled output
COPY --from=builder /app/dist ./dist

# Create data dir for FAISS index persistence
RUN mkdir -p /app/data

EXPOSE 4000
CMD ["node", "dist/index.js"]
