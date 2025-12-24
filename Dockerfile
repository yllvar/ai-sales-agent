# Voice AI Sales Agent - Production Dockerfile
# Multi-stage build for optimized image size

# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files, tsconfig, and npmrc
COPY package*.json ./
COPY tsconfig*.json ./
COPY .npmrc ./

# Install production dependencies only (ignore scripts to skip canvas build)
RUN npm install --omit=dev

# Install TypeScript separately for build (ignore scripts)
RUN npm install --no-save --ignore-scripts typescript @types/node @types/express @types/ws

# Copy source files
COPY src ./src

# Build TypeScript
RUN npx tsc -p tsconfig.server.json

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Switch to non-root user
USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Start the application
CMD ["node", "dist/server.js"]
