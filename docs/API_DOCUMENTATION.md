# Voice AI Sales Agent - API Documentation

## Overview

The Voice AI Sales Agent exposes REST and WebSocket endpoints for Twilio integration and system monitoring.

## Base URL

- **Development:** `http://localhost:3000`
- **Production:** `https://your-app.railway.app`

---

## REST Endpoints

### Health Check

Check system health status.

```http
GET /health
```

**Response:**

```json
{
  "status": "healthy",
  "timestamp": "2024-12-24T12:00:00.000Z",
  "uptime": "2h 30m 15s",
  "components": [
    {
      "name": "redis",
      "status": "healthy",
      "latency": 2.5,
      "lastCheck": "2024-12-24T12:00:00.000Z"
    },
    {
      "name": "memory",
      "status": "healthy",
      "lastCheck": "2024-12-24T12:00:00.000Z",
      "details": {
        "heapUsedMB": "45.23",
        "heapTotalMB": "128.00",
        "heapUsagePercent": "35.3"
      }
    },
    {
      "name": "twilio",
      "status": "healthy",
      "lastCheck": "2024-12-24T12:00:00.000Z",
      "details": {
        "activeStreams": 5
      }
    }
  ],
  "metrics": {
    "activeCalls": 5,
    "totalCalls": 150,
    "averageLatency": 180,
    "errorRate": 0.02
  },
  "memory": {
    "status": "healthy",
    "details": {
      "heapUsage": "35.3%",
      "bufferPool": {
        "available": 8,
        "inUse": 2,
        "total": 10
      }
    }
  },
  "activeSessions": 5
}
```

**Status Codes:**

| Code | Status | Description |
|------|--------|-------------|
| 200 | healthy/degraded | System operational |
| 503 | unhealthy | System not operational |

---

### Metrics (Prometheus)

Get Prometheus-formatted metrics.

```http
GET /metrics
```

**Response:**

```
# HELP voice_ai_calls_total Total number of calls
# TYPE voice_ai_calls_total counter
voice_ai_calls_total 150

# HELP voice_ai_latency_avg_ms Average latency in milliseconds
# TYPE voice_ai_latency_avg_ms gauge
voice_ai_latency_avg_ms 180.50

# HELP voice_ai_latency_p95_ms P95 latency in milliseconds
# TYPE voice_ai_latency_p95_ms gauge
voice_ai_latency_p95_ms 350.00

# HELP voice_ai_interruptions_total Total interruptions
# TYPE voice_ai_interruptions_total counter
voice_ai_interruptions_total 45

# HELP voice_ai_active_calls Current active calls
# TYPE voice_ai_active_calls gauge
voice_ai_active_calls 5

# HELP voice_ai_heap_used_bytes Heap memory used
# TYPE voice_ai_heap_used_bytes gauge
voice_ai_heap_used_bytes 47448064

# HELP voice_ai_heap_total_bytes Total heap memory
# TYPE voice_ai_heap_total_bytes gauge
voice_ai_heap_total_bytes 134217728

# HELP voice_ai_buffer_pool_available Available buffers in pool
# TYPE voice_ai_buffer_pool_available gauge
voice_ai_buffer_pool_available 8

# HELP voice_ai_buffer_pool_in_use Buffers currently in use
# TYPE voice_ai_buffer_pool_in_use gauge
voice_ai_buffer_pool_in_use 2

# HELP voice_ai_uptime_seconds Server uptime in seconds
# TYPE voice_ai_uptime_seconds gauge
voice_ai_uptime_seconds 9015
```

---

### Voice Webhook

Twilio voice webhook for incoming calls.

```http
POST /webhook/voice
Content-Type: application/x-www-form-urlencoded
```

**Request Body (from Twilio):**

| Parameter | Type | Description |
|-----------|------|-------------|
| `CallSid` | string | Unique call identifier |
| `AccountSid` | string | Twilio account SID |
| `From` | string | Caller phone number |
| `To` | string | Called phone number |
| `CallStatus` | string | Current call status |
| `Direction` | string | `inbound` or `outbound-api` |

**Response:**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="wss://your-app.railway.app/webhook/media">
      <Parameter name="direction" value="both" />
    </Stream>
  </Connect>
</Response>
```

---

### Status Webhook

Twilio status callback for call events.

```http
POST /webhook/status
Content-Type: application/x-www-form-urlencoded
```

**Request Body (from Twilio):**

| Parameter | Type | Description |
|-----------|------|-------------|
| `CallSid` | string | Unique call identifier |
| `CallStatus` | string | `queued`, `ringing`, `in-progress`, `completed`, `busy`, `failed`, `no-answer` |
| `CallDuration` | number | Call duration in seconds (on completion) |
| `From` | string | Caller phone number |
| `To` | string | Called phone number |

**Response:**

```
HTTP/1.1 200 OK
```

---

## WebSocket Endpoint

### Media Stream

Real-time audio streaming with Twilio Media Streams.

```
WSS /webhook/media
```

#### Connection

Twilio initiates WebSocket connection after TwiML `<Stream>` instruction.

#### Message Types

**1. Connected Event**

Sent when WebSocket connection is established.

```json
{
  "event": "connected",
  "protocol": "Call",
  "version": "1.0.0"
}
```

**2. Start Event**

Sent when media stream starts.

```json
{
  "event": "start",
  "sequenceNumber": "1",
  "start": {
    "streamSid": "MZ...",
    "accountSid": "AC...",
    "callSid": "CA...",
    "tracks": ["inbound"],
    "mediaFormat": {
      "encoding": "audio/x-mulaw",
      "sampleRate": 8000,
      "channels": 1
    }
  }
}
```

**3. Media Event**

Audio data from caller.

```json
{
  "event": "media",
  "sequenceNumber": "2",
  "media": {
    "track": "inbound",
    "chunk": "1",
    "timestamp": "5",
    "payload": "base64-encoded-audio-data"
  }
}
```

**4. Stop Event**

Sent when stream ends.

```json
{
  "event": "stop",
  "sequenceNumber": "100",
  "stop": {
    "accountSid": "AC...",
    "callSid": "CA..."
  }
}
```

#### Sending Audio to Caller

Send audio back to the caller:

```json
{
  "event": "media",
  "streamSid": "MZ...",
  "media": {
    "payload": "base64-encoded-mulaw-audio"
  }
}
```

#### Clear Audio Buffer

Clear pending audio:

```json
{
  "event": "clear",
  "streamSid": "MZ..."
}
```

---

## Error Responses

### Standard Error Format

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_REQUEST` | 400 | Malformed request |
| `UNAUTHORIZED` | 401 | Invalid credentials |
| `FORBIDDEN` | 403 | Access denied |
| `NOT_FOUND` | 404 | Resource not found |
| `INTERNAL_ERROR` | 500 | Server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

---

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/health` | 100 | 1 minute |
| `/metrics` | 60 | 1 minute |
| `/webhook/*` | No limit | N/A |

---

## Authentication

### Twilio Webhook Validation

Webhooks are validated using Twilio signature verification:

```typescript
import { validateRequest } from 'twilio';

const isValid = validateRequest(
  authToken,
  signature,
  url,
  params
);
```

### API Key Authentication (Future)

For programmatic access, API key authentication will be available:

```http
GET /api/calls
Authorization: Bearer your-api-key
```

---

## SDK Examples

### Node.js

```javascript
const axios = require('axios');

// Health check
const health = await axios.get('https://your-app.railway.app/health');
console.log(health.data.status);

// Metrics
const metrics = await axios.get('https://your-app.railway.app/metrics');
console.log(metrics.data);
```

### Python

```python
import requests

# Health check
response = requests.get('https://your-app.railway.app/health')
print(response.json()['status'])

# Metrics
response = requests.get('https://your-app.railway.app/metrics')
print(response.text)
```

### cURL

```bash
# Health check
curl https://your-app.railway.app/health | jq

# Metrics
curl https://your-app.railway.app/metrics
```

---

## Changelog

### v1.0.0 (2024-12-24)

- Initial release
- Health check endpoint
- Prometheus metrics
- Twilio voice webhook
- Twilio status webhook
- WebSocket media streaming
