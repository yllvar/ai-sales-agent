# Voice AI Sales Agent - Project Revamp Documentation

> **Status**: Planning & Documentation Phase  
> **Last Updated**: December 24, 2025  
> **Target Model**: `gemini-2.5-flash-native-audio-preview-12-2025`

---

## Quick Navigation

📄 **[Complete Technical Documentation](./docs/VOICE_AI_SALES_AGENT.md)** - Full organized documentation with all implementation details

📋 **[Implementation Plan](./docs/IMPLEMENTATION_PLAN.md)** - 12-week development roadmap with milestones and deliverables

---

## Project Overview

This project revamps the Audio Orb application into a **Twilio Gemini AI Call Agent** - an autonomous Voice AI Sales Agent capable of conducting real-time, human-like cold calls and follow-ups.

### Primary Objective

Engineer an autonomous Voice AI Sales Agent that:
- Processes audio natively using Gemini 2.5 Live API
- Eliminates latency of traditional STT/TTS loops
- Deploys on Railway with Redis-backed persistence
- Maintains lead context for a rolling 3-day window

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Native Audio** | 16kHz input, 24kHz output with realistic speech |
| **Affective Dialog** | Emotion-aware dialogue with pitch/tone adaptation |
| **Proactive Audio** | Intelligent response timing decisions |
| **Dynamic Thinking** | Configurable thinking budgets for complex reasoning |
| **Session Resumption** | 2-hour token validity for conversation continuity |
| **VAD** | Millisecond-level voice activity detection |
| **Tool Integration** | Function calling and Google Search grounding |

---

## Technical Stack

- **AI Model**: Gemini 2.5 Flash Native Audio Preview
- **Telephony**: Twilio Conversation API
- **Persistence**: Redis (2-hour TTL for sessions)
- **Deployment**: Railway (auto-scaling)
- **Language**: TypeScript/Node.js

---

## Success Metrics

### Technical KPIs
- Response Time: < 300ms TTFB
- Session Resumption: 100% within 2-hour window
- Interruption Handling: < 20ms detection to response

### Business KPIs
- Conversion Rate: ≥ Junior human SDR
- Lead Qualification: 30% improvement
- Cost Per Lead: < 50% of human SDR

---

## Documentation Structure

```
audio-orb/
├── REVAMP.md                              # This file - Project overview
├── docs/
│   └── VOICE_AI_SALES_AGENT.md           # Complete technical documentation
├── index.tsx                              # Main application component
└── ...
```

---

## Implementation Phases

### Phase 1: Core Updates
- [ ] Update Gemini model to latest version
- [ ] Implement affective dialog
- [ ] Configure thinking budget
- [ ] Enable proactive audio

### Phase 2: Enhanced Features
- [ ] Session resumption with Redis
- [ ] Context window compression
- [ ] Enhanced VAD configuration
- [ ] Google Search integration

### Phase 3: Optimization
- [ ] Thinking budget optimization
- [ ] Emotional response fine-tuning
- [ ] Advanced interruption handling
- [ ] Asynchronous function calling

---

## References

- [Gemini Live API Documentation](https://ai.google.dev/gemini-api/docs/live)
- [Gemini Live API Capabilities](https://ai.google.dev/gemini-api/docs/live-guide)
- [Tool Use with Live API](https://ai.google.dev/gemini-api/docs/live-tools)
- [Session Management](https://ai.google.dev/gemini-api/docs/live-session)

---

## Archive: Original Documentation Notes

The following sections contain the original unorganized documentation notes from the planning phase. For the organized and consolidated documentation, please refer to **[docs/VOICE_AI_SALES_AGENT.md](./docs/VOICE_AI_SALES_AGENT.md)**.

<details>
<summary>Click to expand original notes</summary>

### Original Technical Requirements

**Gemini 2.5 Flash Specific Requirements**

- **Model**: gemini-2.5-flash-native-audio-preview-12-2025
- **Native Audio Output**: 24kHz sample rate with realistic, natural-sounding speech
- **Affective Dialog**: Emotion-aware dialogue capabilities with pitch and tone adaptation
- **Proactive Audio**: Intelligent decision-making on when to respond to input
- **Dynamic Thinking**: Built-in reasoning capabilities with configurable thinking budgets

**API Configuration Example**:

```javascript
const sessionConfig = {
  responseModalities: [Modality.AUDIO],
  speechConfig: {
    voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }
  },
  enableAffectiveDialog: true,
  proactivity: { proactiveAudio: true },
  thinkingConfig: {
    thinkingBudget: 1024,
    includeThoughts: true
  }
};
```

### Session Management Notes

- **Session Resumption Tokens**: Valid for 2 hours after session termination
- **Context Window Compression**: Sliding window mechanism for unlimited session duration
- **Connection Lifetime**: ~10 minutes per connection with seamless resumption
- **Session Limits**: 15 minutes for audio-only, 2 minutes for audio-video without compression

### Architecture Components

1. **AI Conversation Engine**: Affective dialog, thinking budget, proactive response
2. **Session Manager**: Redis persistence, token management, context preservation
3. **VAD Module**: Automatic/manual detection, interruption handling
4. **Tool Integration**: Function calling, Google Search grounding

</details>

---

*For complete implementation details, code examples, and deployment configurations, see the [full documentation](./docs/VOICE_AI_SALES_AGENT.md).*
