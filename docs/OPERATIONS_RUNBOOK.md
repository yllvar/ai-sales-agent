# Voice AI Sales Agent - Operations Runbook

## Overview

This runbook provides operational procedures for managing the Voice AI Sales Agent in production.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Daily Operations](#daily-operations)
3. [Incident Response](#incident-response)
4. [Troubleshooting Guide](#troubleshooting-guide)
5. [Maintenance Procedures](#maintenance-procedures)
6. [Escalation Matrix](#escalation-matrix)

---

## System Architecture

### Components

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Twilio        │────▶│   Voice AI      │────▶│   Gemini API    │
│   (Phone/SMS)   │◀────│   Server        │◀────│   (AI Model)    │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │     Redis       │
                        │   (Sessions)    │
                        └─────────────────┘
```

### Service Dependencies

| Service | Purpose | Criticality |
|---------|---------|-------------|
| Voice AI Server | Main application | Critical |
| Redis | Session storage | High |
| Gemini API | AI responses | Critical |
| Twilio | Phone connectivity | Critical |

### Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Health check |
| `/metrics` | GET | Prometheus metrics |
| `/webhook/voice` | POST | Twilio voice webhook |
| `/webhook/status` | POST | Twilio status callback |
| `/webhook/media` | WS | Media stream WebSocket |

---

## Daily Operations

### Morning Checklist

- [ ] Check `/health` endpoint status
- [ ] Review overnight error logs
- [ ] Verify Redis connectivity
- [ ] Check Twilio account balance
- [ ] Review Gemini API quota usage
- [ ] Monitor active call count

### Health Check Commands

```bash
# Check application health
curl https://your-app.railway.app/health | jq

# Check metrics
curl https://your-app.railway.app/metrics

# Check Redis
redis-cli -u $REDIS_URL ping

# Check logs (Railway)
railway logs --tail 100
```

### Key Metrics to Monitor

| Metric | Normal Range | Alert Threshold |
|--------|--------------|-----------------|
| Response Time (TTFB) | < 300ms | > 500ms |
| Error Rate | < 1% | > 5% |
| Active Calls | 0-50 | > 80% capacity |
| Memory Usage | < 70% | > 85% |
| Redis Latency | < 10ms | > 50ms |

---

## Incident Response

### Severity Levels

| Level | Description | Response Time | Examples |
|-------|-------------|---------------|----------|
| P1 | Service Down | 15 min | Complete outage, no calls processing |
| P2 | Degraded | 30 min | High latency, partial failures |
| P3 | Minor | 4 hours | Single component issues |
| P4 | Low | 24 hours | Non-critical bugs |

### P1: Complete Outage

**Symptoms:**
- Health check returns 503
- No calls being processed
- Error rate > 50%

**Immediate Actions:**

1. **Verify the outage**
   ```bash
   curl -I https://your-app.railway.app/health
   ```

2. **Check service status**
   ```bash
   railway status
   docker-compose ps
   ```

3. **Review recent deployments**
   ```bash
   railway logs --tail 500
   git log --oneline -10
   ```

4. **Rollback if needed**
   ```bash
   railway rollback
   # or
   git revert HEAD
   git push origin main
   ```

5. **Restart services**
   ```bash
   railway restart
   # or
   docker-compose restart app
   ```

6. **Notify stakeholders**
   - Update status page
   - Send incident notification

### P2: High Latency

**Symptoms:**
- TTFB > 500ms
- Calls experiencing delays
- Users reporting slow responses

**Investigation:**

1. **Check Gemini API**
   ```bash
   # Review API response times in logs
   grep "geminiResponse" /var/log/voice-ai/app.log | tail -20
   ```

2. **Check Redis**
   ```bash
   redis-cli -u $REDIS_URL INFO stats
   redis-cli -u $REDIS_URL SLOWLOG GET 10
   ```

3. **Check memory**
   ```bash
   curl https://your-app.railway.app/metrics | grep heap
   ```

**Mitigation:**

1. Scale up instances
2. Clear Redis cache if needed
3. Reduce concurrent call limit temporarily

### P3: Redis Connection Issues

**Symptoms:**
- Sessions not persisting
- Health check shows Redis unhealthy

**Investigation:**

```bash
# Test Redis connection
redis-cli -u $REDIS_URL ping

# Check Redis memory
redis-cli -u $REDIS_URL INFO memory

# Check connected clients
redis-cli -u $REDIS_URL CLIENT LIST
```

**Resolution:**

1. Restart Redis if unresponsive
2. Check network connectivity
3. Verify credentials
4. Application will fallback to in-memory sessions

---

## Troubleshooting Guide

### Issue: Calls Not Connecting

**Possible Causes:**
1. Twilio webhook URL incorrect
2. SSL certificate issues
3. Application not running

**Resolution Steps:**

1. Verify webhook URL in Twilio console
2. Test webhook manually:
   ```bash
   curl -X POST https://your-app.railway.app/webhook/voice \
     -d "CallSid=test&From=+1234567890&To=+0987654321"
   ```
3. Check application logs for errors
4. Verify SSL certificate is valid

### Issue: Audio Quality Problems

**Possible Causes:**
1. Network latency
2. Buffer size issues
3. Audio format mismatch

**Resolution Steps:**

1. Check network latency to Twilio
2. Review audio processing logs
3. Verify μ-law encoding settings
4. Adjust buffer size if needed:
   ```bash
   AUDIO_BUFFER_SIZE=512 railway up
   ```

### Issue: High Memory Usage

**Possible Causes:**
1. Memory leak
2. Too many concurrent calls
3. Buffer accumulation

**Resolution Steps:**

1. Check memory metrics:
   ```bash
   curl https://your-app.railway.app/metrics | grep heap
   ```

2. Review buffer pool stats:
   ```bash
   curl https://your-app.railway.app/health | jq '.memory'
   ```

3. Force garbage collection (if enabled):
   ```bash
   # Restart with GC exposed
   NODE_OPTIONS="--expose-gc" railway up
   ```

4. Reduce concurrent call limit

### Issue: Session Resumption Failing

**Possible Causes:**
1. Redis connection issues
2. Session expired
3. Token invalidated

**Resolution Steps:**

1. Check Redis connectivity
2. Verify session TTL settings
3. Review resumption handler logs:
   ```bash
   grep "ResumptionHandler" /var/log/voice-ai/app.log
   ```

---

## Maintenance Procedures

### Scheduled Maintenance Window

**Preparation:**
1. Notify users 24 hours in advance
2. Reduce traffic if possible
3. Prepare rollback plan

**Procedure:**

1. Enable maintenance mode (if available)
2. Wait for active calls to complete
3. Perform maintenance
4. Run health checks
5. Disable maintenance mode
6. Monitor for issues

### Redis Maintenance

**Backup:**
```bash
# Create backup
redis-cli -u $REDIS_URL BGSAVE

# Verify backup
redis-cli -u $REDIS_URL LASTSAVE
```

**Memory Cleanup:**
```bash
# Check memory usage
redis-cli -u $REDIS_URL INFO memory

# Flush expired keys
redis-cli -u $REDIS_URL --scan --pattern "session:*" | head -100
```

### Log Rotation

```bash
# Rotate logs (logrotate config)
/var/log/voice-ai/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 nodejs nodejs
}
```

### Certificate Renewal

Railway handles SSL automatically. For manual deployments:

```bash
# Check certificate expiry
openssl s_client -connect your-domain.com:443 2>/dev/null | openssl x509 -noout -dates

# Renew with certbot
certbot renew --nginx
```

---

## Escalation Matrix

### Level 1: On-Call Engineer

**Responsibilities:**
- Initial incident response
- Basic troubleshooting
- Service restarts

**Contact:** On-call rotation

### Level 2: Senior Engineer

**Responsibilities:**
- Complex troubleshooting
- Code-level debugging
- Architecture decisions

**Escalate when:**
- Issue persists > 30 minutes
- Root cause unclear
- Code changes required

### Level 3: Team Lead / Manager

**Responsibilities:**
- Resource allocation
- External communication
- Vendor escalation

**Escalate when:**
- P1 incident > 1 hour
- Customer impact significant
- External vendor issue

### External Contacts

| Service | Contact | Purpose |
|---------|---------|---------|
| Twilio Support | support@twilio.com | Phone/SMS issues |
| Google Cloud | cloud.google.com/support | Gemini API issues |
| Railway Support | help@railway.app | Hosting issues |
| Redis Cloud | support@redis.com | Redis issues |

---

## Appendix

### Useful Commands

```bash
# View real-time logs
railway logs -f

# Check deployment status
railway status

# List environment variables
railway variables

# SSH into container (if available)
railway shell

# Run database migrations
railway run npm run migrate

# Scale instances
railway scale web=3
```

### Log Patterns

```bash
# Find errors
grep -i "error" /var/log/voice-ai/app.log | tail -50

# Find slow requests
grep "duration.*[5-9][0-9][0-9]" /var/log/voice-ai/app.log

# Find specific call
grep "CA1234567890" /var/log/voice-ai/app.log

# Count calls per hour
grep "call_start" /var/log/voice-ai/app.log | cut -d'T' -f1-2 | uniq -c
```

### Health Check Script

```bash
#!/bin/bash
# health-check.sh

ENDPOINT="https://your-app.railway.app/health"
SLACK_WEBHOOK="https://hooks.slack.com/services/xxx"

response=$(curl -s -o /dev/null -w "%{http_code}" $ENDPOINT)

if [ $response -ne 200 ]; then
    curl -X POST -H 'Content-type: application/json' \
        --data '{"text":"⚠️ Voice AI Health Check Failed! Status: '$response'"}' \
        $SLACK_WEBHOOK
fi
```

### Incident Template

```markdown
## Incident Report

**Date:** YYYY-MM-DD
**Duration:** HH:MM - HH:MM
**Severity:** P1/P2/P3/P4

### Summary
Brief description of the incident.

### Timeline
- HH:MM - Issue detected
- HH:MM - Investigation started
- HH:MM - Root cause identified
- HH:MM - Fix deployed
- HH:MM - Service restored

### Root Cause
Detailed explanation of what caused the incident.

### Resolution
Steps taken to resolve the incident.

### Action Items
- [ ] Preventive measure 1
- [ ] Preventive measure 2

### Lessons Learned
What we learned from this incident.
```
