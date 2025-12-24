# Voice AI Sales Agent with Gemini 2.5 Flash

> **Version**: 1.0.0  
> **Last Updated**: December 24, 2025  
> **Model**: `gemini-2.5-flash-native-audio-preview-12-2025`

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technical Requirements](#technical-requirements)
4. [Core Components](#core-components)
5. [Gemini 2.5 Flash Features](#gemini-25-flash-features)
6. [Session Management](#session-management)
7. [Voice Activity Detection](#voice-activity-detection)
8. [Tool Integration](#tool-integration)
9. [Deployment](#deployment)
10. [Success Metrics](#success-metrics)
11. [Implementation Roadmap](#implementation-roadmap)

---

## Overview

The Voice AI Sales Agent is an advanced telephony solution that bridges traditional phone systems with cutting-edge AI capabilities. Leveraging Google's Gemini 2.5 Flash Live API, the system provides autonomous, emotionally intelligent sales conversations with human-like interaction quality.

### Key Capabilities

- **Native Audio Processing**: 16kHz input, 24kHz output with realistic speech
- **Affective Dialog**: Emotion-aware dialogue with pitch and tone adaptation
- **Proactive Audio**: Intelligent decision-making on when to respond
- **Dynamic Thinking**: Built-in reasoning with configurable thinking budgets
- **Session Resumption**: 2-hour token validity for seamless conversation continuity

---

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌────────────────────┐
│   Twilio        │    │  Voice AI        │    │   Gemini 2.5       │
│   Conversation  │◄──►│  Sales Agent     │◄──►│   Live API         │
│   API           │    │                  │    │                    │
└─────────────────┘    └──────────────────┘    └────────────────────┘
                                │                         │
                                ▼                         ▼
                       ┌──────────────────┐    ┌────────────────────┐
                       │   Redis Cache    │    │   Google Search    │
                       │   (2hr TTL)      │    │   & Tools          │
                       └──────────────────┘    └────────────────────┘
```

---

## Technical Requirements

### Audio Specifications

| Parameter | Input | Output |
|-----------|-------|--------|
| Sample Rate | 16kHz | 24kHz |
| Format | PCM 16-bit | PCM 16-bit |
| Channels | Mono | Mono |
| Chunk Size | 20ms | Variable |

### Session Limits

| Type | Duration | Notes |
|------|----------|-------|
| Audio-only | 15 minutes | Without compression |
| Audio+Video | 2 minutes | Without compression |
| Connection | ~10 minutes | Per WebSocket connection |
| Resumption Token | 2 hours | After session termination |

### API Configuration

```javascript
const sessionConfig = {
  model: 'gemini-2.5-flash-native-audio-preview-12-2025',
  config: {
    responseModalities: [Modality.AUDIO],
    enableAffectiveDialog: true,
    proactivity: { proactiveAudio: true },
    thinkingConfig: {
      thinkingBudget: 2048,
      includeThoughts: true
    },
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
      languageCode: "en-US"
    },
    tools: [
      { functionDeclarations: salesFunctions },
      { googleSearch: {} }
    ],
    realtimeInputConfig: {
      automaticActivityDetection: {
        disabled: false,
        startOfSpeechSensitivity: "START_SENSITIVITY_MEDIUM",
        endOfSpeechSensitivity: "END_SENSITIVITY_MEDIUM",
        prefixPaddingMs: 50,
        silenceDurationMs: 200
      }
    },
    sessionResumption: { handle: previousSessionHandle },
    contextWindowCompression: { slidingWindow: {} }
  }
};
```

---

## Core Components

### 1. Call Management Layer

**Responsibilities:**
- Twilio Conversation API integration
- Call lifecycle orchestration
- Media stream management
- Participant state tracking

### 2. Audio Processing Engine

**Responsibilities:**
- Real-time audio stream processing
- Voice Activity Detection (VAD)
- Audio interruption handling
- PCM format conversion

**Key Features:**
- Full-duplex processing with 20ms chunks
- Low-latency processing (<1ms per chunk)
- Adaptive VAD with configurable sensitivity

### 3. AI Conversation Engine

**Responsibilities:**
- Gemini 2.5 Flash Live API integration
- Native audio processing
- Session management
- Affective dialog implementation

### 4. Session Manager

**Responsibilities:**
- Redis-based session persistence
- Token storage and retrieval
- Context expiration handling
- Lead data persistence

### 5. Business Logic Engine

**Responsibilities:**
- Sales conversation workflow
- Objection handling
- Lead qualification
- Appointment scheduling

### 6. Tool Integration Layer

**Responsibilities:**
- Function calling for external systems
- Google Search grounding
- Asynchronous operation handling
- Response scheduling

---

## Gemini 2.5 Flash Features

### Affective Dialog

Enables emotion-aware dialogue with automatic voice modulation.

```javascript
const affectiveConfig = {
  enableAffectiveDialog: true,
  speechConfig: {
    voiceConfig: { prebuiltVoiceConfig: { voiceName: "Warm" } }
  }
};

session.onmessage = (message) => {
  if (message.serverContent?.modelTurn) {
    const thoughts = message.serverContent.modelTurn.parts
      .filter(part => part.thought)
      .map(part => part.thought);
    adjustEmotionalResponse(thoughts);
  }
};
```

### Proactive Audio

Intelligent decision-making on when to respond to input.

```javascript
const proactiveConfig = {
  proactivity: { proactiveAudio: true }
};

session.onmessage = (message) => {
  if (message.serverContent?.proactiveDecision) {
    const decision = message.serverContent.proactiveDecision;
    if (decision.shouldRespond) {
      initiateResponse(decision.reasoning);
    }
  }
};
```

### Dynamic Thinking

Configurable thinking budgets for complex reasoning.

```javascript
const thinkingConfig = {
  thinkingConfig: {
    thinkingBudget: 2048,
    includeThoughts: true
  }
};

session.onmessage = (message) => {
  if (message.serverContent?.modelTurn) {
    const thoughts = message.serverContent.modelTurn.parts
      .filter(part => part.thought)
      .map(part => ({
        content: part.thought.content,
        confidence: part.thought.confidence,
        reasoningPath: part.thought.reasoningPath
      }));
    enhanceResponseWithReasoning(thoughts);
  }
};
```

---

## Session Management

### Session Resumption

```javascript
// Configure session resumption
const sessionResumptionConfig = {
  sessionResumption: { handle: previousSessionHandle }
};

// Handle resumption updates
session.onmessage = (message) => {
  if (message.sessionResumptionUpdate) {
    const update = message.sessionResumptionUpdate;
    if (update.resumable && update.newHandle) {
      storeResumptionToken(update.newHandle, Date.now());
    }
  }
};
```

### Context Window Compression

```javascript
const compressionConfig = {
  contextWindowCompression: { 
    slidingWindow: {
      windowSize: 50000,
      overlap: 5000
    },
    triggerTokens: 100000
  }
};
```

### Connection Management

```javascript
session.onmessage = (message) => {
  if (message.goAway) {
    const timeLeft = message.goAway.timeLeft;
    prepareConnectionRenewal(timeLeft);
    saveSessionState();
    scheduleReconnection(timeLeft - 1000);
  }
};

async function reconnectSession() {
  const token = getLatestResumptionToken(conversationId);
  const newSession = await ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-12-2025',
    config: { ...baseConfig, sessionResumption: { handle: token } },
    callbacks: sessionCallbacks
  });
  resumeConversation(newSession);
}
```

### Redis Persistence

```javascript
// Store session token
async function storeSessionToken(conversationId, token) {
  const key = `session:${conversationId}`;
  const sessionData = {
    token: token,
    createdAt: Date.now(),
    expiresAt: Date.now() + (2 * 60 * 60 * 1000)
  };
  await redis.setex(key, 2 * 60 * 60, JSON.stringify(sessionData));
}

// Retrieve session data
async function getSessionData(conversationId) {
  const key = `session:${conversationId}`;
  const sessionData = await redis.get(key);
  if (sessionData) {
    const parsedData = JSON.parse(sessionData);
    if (parsedData.expiresAt > Date.now()) {
      return parsedData;
    }
    await redis.del(key);
  }
  return null;
}
```

---

## Voice Activity Detection

### Automatic VAD Configuration

```javascript
const vadConfig = {
  realtimeInputConfig: {
    automaticActivityDetection: {
      disabled: false,
      startOfSpeechSensitivity: "START_SENSITIVITY_MEDIUM",
      endOfSpeechSensitivity: "END_SENSITIVITY_MEDIUM",
      prefixPaddingMs: 50,
      silenceDurationMs: 200
    }
  }
};
```

### Sensitivity Parameters

| Parameter | LOW | MEDIUM | HIGH |
|-----------|-----|--------|------|
| Start of Speech | Fewer false positives | Balanced | Quicker detection |
| End of Speech | Longer silence required | Balanced | Shorter silence required |

### Manual VAD Control

```javascript
// Disable automatic VAD
const manualVadConfig = {
  realtimeInputConfig: {
    automaticActivityDetection: { disabled: true }
  }
};

// Manual speech signals
await session.sendRealtimeInput({ activityStart: {} });
await session.sendRealtimeInput({
  audio: { data: encodeBase64(audioChunk), mimeType: "audio/pcm;rate=16000" }
});
await session.sendRealtimeInput({ activityEnd: {} });
```

### Interruption Handling

```javascript
session.onmessage = (message) => {
  if (message.serverContent?.interrupted) {
    handleInterruption();
    clearAudioPlaybackQueue();
    resetToListeningState();
  }
};

function handleInterruption() {
  stopCurrentAudioPlayback();
  cancelPendingResponses();
  clearAudioBuffers();
  updateUIState('listening');
}
```

### Sales-Optimized VAD

```javascript
const salesVadConfig = {
  realtimeInputConfig: {
    automaticActivityDetection: {
      disabled: false,
      startOfSpeechSensitivity: "START_SENSITIVITY_HIGH",
      endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
      prefixPaddingMs: 100,
      silenceDurationMs: 500
    }
  }
};
```

---

## Tool Integration

### Function Definitions

```javascript
const salesFunctions = [
  {
    name: "check_product_availability",
    description: "Check if a product is available in inventory",
    parameters: {
      type: "object",
      properties: {
        product_id: { type: "string", description: "The ID of the product" },
        quantity: { type: "integer", description: "The quantity requested" }
      },
      required: ["product_id"]
    }
  },
  {
    name: "schedule_appointment",
    description: "Schedule a sales appointment with a prospect",
    parameters: {
      type: "object",
      properties: {
        prospect_name: { type: "string" },
        preferred_date: { type: "string", format: "date" },
        preferred_time: { type: "string", format: "time" },
        contact_method: { type: "string", enum: ["phone", "video", "in_person"] }
      },
      required: ["prospect_name", "preferred_date", "preferred_time", "contact_method"]
    }
  },
  {
    name: "get_pricing_info",
    description: "Get detailed pricing information for products",
    parameters: {
      type: "object",
      properties: {
        product_ids: { type: "array", items: { type: "string" } },
        customer_type: { type: "string", enum: ["new", "existing", "vip"] }
      },
      required: ["product_ids"]
    }
  }
];
```

### Asynchronous Functions

```javascript
const asyncFunctions = [
  {
    name: "send_follow_up_email",
    description: "Send a follow-up email to the prospect",
    parameters: {
      type: "object",
      properties: {
        prospect_email: { type: "string", format: "email" },
        email_content: { type: "string" }
      },
      required: ["prospect_email", "email_content"]
    },
    behavior: "NON_BLOCKING"
  },
  {
    name: "update_crm_record",
    description: "Update CRM record with conversation details",
    parameters: {
      type: "object",
      properties: {
        prospect_id: { type: "string" },
        interaction_summary: { type: "string" },
        next_steps: { type: "string" }
      },
      required: ["prospect_id", "interaction_summary"]
    },
    behavior: "NON_BLOCKING"
  }
];
```

### Tool Response Handling

```javascript
async function handleToolResponse(message) {
  if (message.toolCall) {
    const responses = [];
    
    for (const functionCall of message.toolCall.functionCalls) {
      try {
        const result = await executeSalesFunction(functionCall);
        responses.push({
          id: functionCall.id,
          name: functionCall.name,
          response: {
            result: result,
            scheduling: determineSchedulingStrategy(functionCall.name)
          }
        });
      } catch (error) {
        responses.push({
          id: functionCall.id,
          name: functionCall.name,
          response: { error: error.message, scheduling: "SILENT" }
        });
      }
    }
    
    await session.sendToolResponse({ functionResponses: responses });
  }
}

function determineSchedulingStrategy(functionName) {
  const immediateFunctions = ['check_product_availability', 'get_pricing_info'];
  const backgroundFunctions = ['send_follow_up_email', 'update_crm_record'];
  
  if (immediateFunctions.includes(functionName)) return "INTERRUPT";
  if (backgroundFunctions.includes(functionName)) return "WHEN_IDLE";
  return "SILENT";
}
```

### Google Search Integration

```javascript
const searchConfig = {
  tools: [{ googleSearch: {} }]
};

session.onmessage = (message) => {
  if (message.serverContent?.modelTurn) {
    const parts = message.serverContent.modelTurn.parts;
    parts.forEach(part => {
      if (part.codeExecutionResult) {
        const searchResults = processSearchResults(part.codeExecutionResult.output);
        enhanceResponseWithSearchData(searchResults);
      }
    });
  }
};
```

---

## Deployment

### Railway Configuration

```toml
# railway.toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "npm run start"
healthcheckPath = "/health"
healthcheckTimeout = 300

[environments.production]
plan = "standard"
region = "us-east"
autoscaling = { min = 2, max = 50, cpuPercent = 70 }

[environments.production.vars]
TWILIO_ACCOUNT_SID = "secret"
TWILIO_AUTH_TOKEN = "secret"
GEMINI_API_KEY = "secret"
REDIS_URL = "redis://..."
```

### Redis Configuration

```javascript
const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  connectTimeout: 10000,
  lazyConnect: true,
  connectionPool: { min: 5, max: 20 }
});
```

### Health Check Endpoint

```javascript
app.get('/health', (req, res) => {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    components: {
      twilio: checkTwilioConnection(),
      gemini: checkGeminiConnection(),
      redis: checkRedisConnection(),
      audio: checkAudioProcessing()
    }
  };
  res.status(200).json(healthStatus);
});
```

### Security Implementation

- **Encryption**: TLS 1.3 for external communications, AES-256 for data at rest
- **Access Control**: Role-based access, rate limiting, Twilio request validation
- **Compliance**: GDPR and TCPA compliance

---

## Success Metrics

### Technical KPIs

| Metric | Target |
|--------|--------|
| Response Time (TTFB) | < 300ms |
| Session Resumption | 100% within 2-hour window |
| Interruption Handling | < 20ms detection to response |
| Emotional Accuracy | > 90% correct responses |

### Business KPIs

| Metric | Target |
|--------|--------|
| Conversion Rate | ≥ Junior human SDR |
| Lead Qualification | 30% improvement |
| Cost Per Lead | < 50% of human SDR |
| Customer Satisfaction | > 4.0/5.0 |

### Performance Metrics

| Metric | Target |
|--------|--------|
| Complex Objection Handling | > 80% resolution |
| Emotional Engagement | > 75% positive at call end |
| Session Resumption Rate | > 95% success |
| Thought Relevance | > 85% relevant summaries |

---

## Implementation Roadmap

### Phase 1: Core Updates

1. Update Gemini model to `gemini-2.5-flash-native-audio-preview-12-2025`
2. Implement affective dialog and emotional intelligence
3. Configure thinking budget and thought summaries
4. Enable proactive audio capabilities

### Phase 2: Enhanced Features

1. Implement session resumption with Redis persistence
2. Configure context window compression
3. Enhance VAD with sensitivity configuration
4. Integrate Google Search for grounding

### Phase 3: Optimization

1. Optimize thinking budget allocation
2. Fine-tune emotional response strategies
3. Implement advanced interruption handling
4. Enable asynchronous function calling

---

## References

- [Gemini Live API Documentation](https://ai.google.dev/gemini-api/docs/live)
- [Gemini Live API Capabilities](https://ai.google.dev/gemini-api/docs/live-guide)
- [Tool Use with Live API](https://ai.google.dev/gemini-api/docs/live-tools)
- [Session Management](https://ai.google.dev/gemini-api/docs/live-session)
