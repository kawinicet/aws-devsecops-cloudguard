# ============================================================================
# Stage 1: Dependency Installation (Production only)
# ============================================================================
FROM node:22-alpine AS deps
WORKDIR /app

# Upgrade Alpine OS packages to patch known CVEs (Helps pass Trivy Scan!)
RUN apk update && apk upgrade --no-cache

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# ============================================================================
# Stage 2: Hardened Production Runtime Image
# ============================================================================
FROM node:22-alpine AS runner
WORKDIR /app

# Upgrade OS packages, install curl for HEALTHCHECK & remove unused package managers (Attack Surface Reduction)
RUN apk update && apk upgrade --no-cache && apk add --no-cache curl \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
              /usr/local/lib/node_modules/corepack /usr/local/bin/corepack \
              /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg

# Security Best Practice: Create and use a non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Copy production node_modules and source code with non-root ownership
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs src/ ./src/
COPY --chown=nodejs:nodejs package.json ./

ENV NODE_ENV=production
ENV PORT=3000

# Switch to non-root user
USER nodejs

EXPOSE 3000

# Container Healthcheck for AWS ECS / EC2 / Docker
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["node", "src/server.js"]
