FROM node:24-slim

# Hugging Face Spaces runs containers as UID 1000
RUN useradd -m -u 1000 user
WORKDIR /app

# Copy package manifests first for better Docker layer caching
COPY package.json ./
COPY server/package*.json ./server/
COPY dashboard/package*.json ./dashboard/

# Install backend and dashboard dependencies
RUN npm --prefix server ci --omit=dev && npm --prefix dashboard ci

# Copy project source
COPY . .

# Build Admin Dashboard into /app/admin
RUN npm --prefix dashboard run build

# Ensure writable directories for SQLite DB, uploads, and published JSON
RUN mkdir -p /app/server/data /app/assets/uploads /app/data \
 && chown -R 1000:1000 /app

USER 1000

ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

CMD ["node", "server/index.js"]
