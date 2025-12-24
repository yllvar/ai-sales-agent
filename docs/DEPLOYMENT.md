# Voice AI Sales Agent - Deployment Guide

## Overview

This guide covers deploying the Voice AI Sales Agent to production environments.

## Prerequisites

- Node.js 20+
- Docker (optional, for containerized deployment)
- Redis instance (local or cloud)
- Twilio account with phone number
- Google Cloud account with Gemini API access

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key | `AIza...` |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | `AC...` |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | `...` |
| `TWILIO_PHONE_NUMBER` | Twilio phone number | `+1234567890` |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` |

### Optional Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Server host |
| `NODE_ENV` | `development` | Environment mode |
| `LOG_LEVEL` | `info` | Logging level |
| `SESSION_TTL_SECONDS` | `7200` | Session TTL (2 hours) |
| `TARGET_TTFB_MS` | `300` | Target TTFB in ms |

## Deployment Options

### Option 1: Railway (Recommended)

Railway provides easy deployment with automatic SSL and scaling.

1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   railway login
   ```

2. **Create Project**
   ```bash
   railway init
   ```

3. **Add Redis**
   ```bash
   railway add redis
   ```

4. **Set Environment Variables**
   ```bash
   railway variables set GEMINI_API_KEY=your_key
   railway variables set TWILIO_ACCOUNT_SID=your_sid
   railway variables set TWILIO_AUTH_TOKEN=your_token
   railway variables set TWILIO_PHONE_NUMBER=+1234567890
   ```

5. **Deploy**
   ```bash
   railway up
   ```

6. **Get Public URL**
   ```bash
   railway domain
   ```

7. **Configure Twilio Webhooks**
   - Voice URL: `https://your-app.railway.app/webhook/voice`
   - Status URL: `https://your-app.railway.app/webhook/status`

### Option 2: Docker

1. **Build Image**
   ```bash
   docker build -t voice-ai-sales-agent .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

3. **View Logs**
   ```bash
   docker-compose logs -f app
   ```

4. **Stop Services**
   ```bash
   docker-compose down
   ```

### Option 3: Manual Deployment

1. **Install Dependencies**
   ```bash
   npm ci --only=production
   ```

2. **Build**
   ```bash
   npm run build
   ```

3. **Start Server**
   ```bash
   NODE_ENV=production node dist/server.js
   ```

## Twilio Configuration

### Phone Number Setup

1. Go to [Twilio Console](https://console.twilio.com)
2. Navigate to Phone Numbers → Manage → Active Numbers
3. Select your phone number
4. Configure Voice & Fax:
   - **A CALL COMES IN**: Webhook
   - **URL**: `https://your-domain.com/webhook/voice`
   - **HTTP Method**: POST
   - **STATUS CALLBACK URL**: `https://your-domain.com/webhook/status`

### Media Streams

The application uses Twilio Media Streams for real-time audio:
- WebSocket endpoint: `wss://your-domain.com/webhook/media`
- Audio format: μ-law, 8kHz, mono

## Redis Configuration

### Local Development
```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### Production (Redis Cloud)

1. Create account at [Redis Cloud](https://redis.com/try-free/)
2. Create database
3. Copy connection URL to `REDIS_URL`

### High Availability

For production, use Redis with:
- Persistence enabled (AOF)
- Memory limit with eviction policy
- Replication for failover

```bash
# Docker with persistence
docker run -d --name redis \
  -p 6379:6379 \
  -v redis-data:/data \
  redis:7-alpine \
  redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
```

## Health Checks

### Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /health` | System health status |
| `GET /metrics` | Prometheus metrics |

### Health Response

```json
{
  "status": "healthy",
  "timestamp": "2024-12-24T12:00:00.000Z",
  "uptime": "2h 30m 15s",
  "components": [
    {"name": "redis", "status": "healthy"},
    {"name": "memory", "status": "healthy"},
    {"name": "twilio", "status": "healthy"}
  ],
  "metrics": {
    "activeCalls": 5,
    "totalCalls": 150,
    "averageLatency": 180
  }
}
```

## Monitoring

### Prometheus Metrics

Available at `/metrics`:

```
# HELP voice_ai_calls_total Total number of calls
voice_ai_calls_total 150

# HELP voice_ai_latency_avg_ms Average latency
voice_ai_latency_avg_ms 180.50

# HELP voice_ai_active_calls Current active calls
voice_ai_active_calls 5

# HELP voice_ai_heap_used_bytes Heap memory used
voice_ai_heap_used_bytes 52428800
```

### Grafana Dashboard

Import the provided dashboard or create custom panels for:
- Call volume over time
- Latency percentiles (p50, p90, p99)
- Error rates
- Memory usage
- Active connections

## Scaling

### Horizontal Scaling

The application supports horizontal scaling:

1. **Stateless Design**: Sessions stored in Redis
2. **WebSocket Affinity**: Use sticky sessions for WebSocket connections
3. **Load Balancer**: Configure health checks on `/health`

### Railway Autoscaling

```toml
# railway.toml
[environments.production]
autoscaling = { min = 2, max = 50, cpuPercent = 70 }
```

### Kubernetes

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: voice-ai-sales-agent
spec:
  replicas: 3
  selector:
    matchLabels:
      app: voice-ai
  template:
    spec:
      containers:
      - name: app
        image: voice-ai-sales-agent:latest
        ports:
        - containerPort: 3000
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 30
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

## Security

### SSL/TLS

- Railway: Automatic SSL
- Docker: Use reverse proxy (nginx, traefik)
- Manual: Configure SSL certificates

### Environment Variables

- Never commit `.env` files
- Use secrets management (Railway secrets, Kubernetes secrets)
- Rotate API keys regularly

### Network Security

- Restrict Redis access to application only
- Use VPC/private networking when possible
- Enable Twilio request validation in production

## Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**
   - Check SSL configuration
   - Verify WebSocket URL uses `wss://`
   - Check firewall rules

2. **Redis Connection Error**
   - Verify `REDIS_URL` format
   - Check network connectivity
   - Ensure Redis is running

3. **Twilio Webhook Errors**
   - Verify public URL is accessible
   - Check webhook URL configuration
   - Review Twilio debugger logs

4. **High Latency**
   - Check Gemini API quota
   - Review memory usage
   - Consider regional deployment

### Logs

```bash
# Docker
docker-compose logs -f app

# Railway
railway logs

# Manual
tail -f /var/log/voice-ai/app.log
```

### Debug Mode

```bash
LOG_LEVEL=debug npm start
```

## Backup & Recovery

### Redis Backup

```bash
# Manual backup
redis-cli BGSAVE

# Automated backup (cron)
0 */6 * * * redis-cli BGSAVE && cp /data/dump.rdb /backups/dump-$(date +%Y%m%d%H%M).rdb
```

### Disaster Recovery

1. **Redis Failure**: Application falls back to in-memory sessions
2. **API Outage**: Graceful degradation with cached responses
3. **Full Recovery**: Restore from Redis backup, restart services

## Performance Tuning

### Node.js

```bash
# Increase memory limit
NODE_OPTIONS="--max-old-space-size=512" node dist/server.js

# Enable garbage collection logging
NODE_OPTIONS="--expose-gc --trace-gc" node dist/server.js
```

### Redis

```
maxmemory 256mb
maxmemory-policy allkeys-lru
tcp-keepalive 300
```

### Application

| Setting | Recommended | Description |
|---------|-------------|-------------|
| `TARGET_TTFB_MS` | 300 | Target response time |
| `AUDIO_BUFFER_SIZE` | 256 | Audio buffer size |
| `SESSION_TTL_SECONDS` | 7200 | Session timeout |
