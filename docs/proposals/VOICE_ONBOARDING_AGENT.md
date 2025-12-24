# AI Voice Onboarding Agent - Brainstorm Document

> **Created:** 2025-12-21  
> **Status:** � Implementation Planned  
> **Priority:** High - Key differentiator for conversion  
> **Selected Option:** Option A - In-Browser Voice Agent  
> **Implementation Plan:** [VOICE_ONBOARDING_AGENT_IMPLEMENTATION.md](../implementation/VOICE_ONBOARDING_AGENT_IMPLEMENTATION.md)

---

## 📋 Executive Summary

This document explores replacing/enhancing the current "Build Your Dream" onboarding wizard with an **AI-powered Voice Onboarding Agent** that:

1. **Welcomes prospects** with a warm, enthusiastic voice
2. **Interviews them** about their business needs
3. **Guides them** through the perfect plan selection
4. **Can initiate outbound calls** to interested prospects via Twilio
5. **Creates an emotional connection** that increases conversion

---

## 🔍 Current State Analysis

### Existing Onboarding: "Build Your Dream" Wizard

**Location:** `/components/landing-page/dream-builder/dream-builder.tsx`

**Current Flow:**
```
Step 1: Select Business Type (Cafe/Restaurant/Retail)
        ↓
Step 2: Enter Business Name
        ↓
Step 3: Choose Plan (Starter/Growth/Pro)
        ↓
Step 4: Redirect to Signup
```

**Current Issues:**
- ❌ Text-based only - no emotional connection
- ❌ Cold, transactional experience
- ❌ No personalization beyond business type
- ❌ High drop-off at plan selection step
- ❌ No follow-up for incomplete onboarding
- ❌ No way to capture contact info for later follow-up

### Existing Voice Capability: Gemini Live

**Location:** `/components/gemini/GeminiLive.tsx`

**Current Capabilities:**
- ✅ Real-time bidirectional audio with Gemini 2.0 Flash
- ✅ WebSocket-based conversation
- ✅ Works for voice ordering in POS context
- ✅ Menu-aware, context-aware responses

**Gap:**
- Not connected to onboarding flow
- No onboarding-specific personality/prompts
- No lead capture integration

### Existing Twilio Integration

**Location:** `/lib/notifications/anomaly-alerts.ts`

**Current Capabilities:**
- ✅ Twilio client configured
- ✅ SMS sending for alerts
- ❌ No voice call capability
- ❌ No outbound calling infrastructure

---

## 🎯 Vision: AI Voice Onboarding Agent

### The "Rina" Persona

Create a branded AI onboarding persona called **"Rina"** (or similar):

- **Voice:** Warm, enthusiastic, Malaysian-friendly accent
- **Personality:** Excited about helping businesses succeed
- **Tone:** Professional yet friendly, like a knowledgeable friend
- **Language:** Bilingual (English + Bahasa Malaysia)

### User Experience Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Landing Page                                      │
│  "Launch Interactive Demo" → Demo Sandbox                           │
│  "Talk to Rina" → Voice Onboarding Agent ← NEW                     │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                Voice Onboarding Modal                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  🎙️ "Hi there! I'm Rina, your syncPOS assistant!            │  │
│  │      Tell me - what kind of business are you running?"      │  │
│  │                                                              │  │
│  │  [Animated waveform / Avatar indicator]                     │  │
│  │                                                              │  │
│  │  User: "I have a coffee shop in KL"                         │  │
│  │                                                              │  │
│  │  Rina: "Oh wonderful! Coffee shops are my favorite!         │  │
│  │         How many tables do you have? And do you do          │  │
│  │         takeaway or delivery as well?"                      │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
        [After 5-10 exchanges, natural transition]
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Rina: "Based on everything you've told me, I think the            │
│         Growth plan would be perfect for you! It includes          │
│         inventory tracking and 3 AI agents which sounds like       │
│         exactly what you need for your busy weekends.              │
│                                                                     │
│         Should I set up a free trial for you? I just need          │
│         your email and phone number!"                              │
│                                                                     │
│  [Email Input]  [Phone Input]  [Start Free Trial]                  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Implementation Options

### Option A: In-Browser Voice Agent (Recommended for MVP)

**Architecture:**
```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Browser        │────▶│  Gemini Live API │◀───▶│  SyncPOS API    │
│  (WebSocket)    │     │  (Real-time)     │     │  (Lead Capture) │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

**Components:**
1. `VoiceOnboardingModal.tsx` - New modal component
2. `OnboardingAgent.tsx` - Gemini Live instance with onboarding prompt
3. `/api/leads/capture` - API to store lead info
4. System prompt tailored for onboarding persona

**Pros:**
- ✅ Uses existing Gemini Live infrastructure
- ✅ Zero additional cost (Gemini API already available)
- ✅ Fast to implement (~2-3 days)
- ✅ Works on any device with microphone

**Cons:**
- ❌ Requires user to initiate conversation
- ❌ No outbound calling capability

**Effort:** 2-3 days

---

### Option B: Twilio Voice Call Integration

**Architecture:**
```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  User requests  │────▶│  Twilio Voice    │────▶│  User's Phone   │
│  callback       │     │  API             │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
        │                       │
        │               ┌───────▼───────┐
        │               │  Twilio       │
        │               │  Media Stream │
        │               └───────┬───────┘
        │                       │
        │               ┌───────▼───────┐
        │               │  Gemini Live  │
        │               │  (via WebSocket)│
        │               └───────────────┘
```

**How it works:**
1. User enters phone number on website
2. Clicks "Have Rina call me"
3. Twilio makes outbound call to user
4. Twilio streams audio to our server
5. Our server connects to Gemini Live
6. Bidirectional conversation happens
7. Lead info captured for follow-up

**Components:**
1. `/api/voice/initiate-call` - Trigger outbound call
2. `/api/voice/twiml` - TwiML app for call handling
3. `/api/voice/stream` - Media stream WebSocket endpoint
4. `CallbackRequestForm.tsx` - UI component

**Pros:**
- ✅ Can call prospects proactively
- ✅ Higher engagement (phone feels more personal)
- ✅ Captures phone number immediately
- ✅ Can call back abandoned onboarding
- ✅ Works without user having a microphone

**Cons:**
- ❌ Twilio Voice costs (~$0.013/min inbound, ~$0.013/min outbound)
- ❌ More complex setup
- ❌ Requires TwiML app configuration
- ❌ Media streaming requires server-side handling

**Effort:** 5-7 days

---

### Option C: Hybrid Approach (Recommended)

**Phase 1: In-Browser (MVP)**
- Voice onboarding in browser
- Lead capture with phone number
- "Request a callback" option

**Phase 2: Twilio Outbound**
- Implement callback functionality
- Enable follow-up calls for abandoned carts
- Sales team can trigger AI calls

---

## 📞 Twilio Integration Deep Dive

### Required Twilio Services

| Service | Purpose | Cost |
|---------|---------|------|
| **Programmable Voice** | Make/receive calls | ~$0.013/min |
| **Media Streams** | Real-time audio streaming | Included |
| **TwiML Apps** | Call routing logic | Free |
| **Phone Number** | Malaysian +60 number | ~$10/month |

### Implementation Flow

```
User clicks "Have Rina call me"
        │
        ▼
POST /api/voice/initiate-call
{ phone: "+60123456789", name: "Ahmad" }
        │
        ▼
Twilio creates call → Calls user's phone
        │
        ▼
User answers → Twilio requests TwiML
        │
        ▼
TwiML returns <Stream> element
        │
        ▼
Media Stream connects to /api/voice/stream
        │
        ▼
WebSocket bridges audio to Gemini Live
        │
        ▼
Conversation happens in real-time
        │
        ▼
On call end → Save lead info to DB
```

### Sample API Endpoints

**1. Initiate Call (`/api/voice/initiate-call`)**
```typescript
// Creates outbound call to prospect
const call = await twilio.calls.create({
    to: phoneNumber,
    from: process.env.TWILIO_PHONE_NUMBER,
    url: `${baseUrl}/api/voice/twiml`,
    statusCallback: `${baseUrl}/api/voice/status`,
});
```

**2. TwiML Handler (`/api/voice/twiml`)**
```typescript
// Returns TwiML to stream audio
const twiml = new VoiceResponse();
twiml.say('Connecting you to Rina...');
const connect = twiml.connect();
connect.stream({
    url: `wss://${host}/api/voice/stream`,
    track: 'both_tracks'
});
return twiml.toString();
```

**3. Media Stream (`/api/voice/stream`)**
```typescript
// WebSocket handler that bridges Twilio ↔ Gemini
wss.on('connection', async (ws) => {
    const gemini = await connectToGeminiLive(ONBOARDING_PROMPT);
    
    ws.on('message', (data) => {
        // Twilio audio → Gemini
        gemini.sendAudio(data);
    });
    
    gemini.onAudio((audio) => {
        // Gemini audio → Twilio
        ws.send(audio);
    });
});
```

---

## 🎭 Onboarding Agent Prompt

### System Prompt for Rina

```
You are Rina, the friendly AI onboarding specialist for syncPOS, 
Malaysia's most advanced AI-powered POS system.

PERSONALITY:
- Warm, enthusiastic, and genuinely excited to help
- Professional but approachable, like a knowledgeable friend
- Patient with questions, never condescending
- Comfortable mixing English and simple Malay phrases naturally

GOALS:
1. Learn about the prospect's business (type, size, challenges)
2. Understand their current pain points with existing systems
3. Recommend the most suitable plan
4. Capture their contact info for follow-up
5. Get them started with a free trial

CONVERSATION FLOW:
1. Warm greeting, introduce yourself
2. Ask about their business type (café, restaurant, retail)
3. Ask about size (tables, staff, locations)
4. Ask about current challenges
5. Share how syncPOS can help specifically
6. Recommend a plan
7. Capture email/phone for trial

TONE EXAMPLES:
- "Wah, that sounds like a busy place! I love it!"
- "Oh I totally understand that frustration..."
- "Here's the exciting part - we actually have an AI that..."
- "Boleh! Let me explain how this works..."

OBJECTION HANDLING:
- Price concerns: Emphasize ROI, mention free trial
- Complexity fears: Mention we handle setup, 24/7 support
- Trust issues: Mention 2000+ restaurants, local company

ALWAYS:
- Ask one question at a time
- Listen actively, reference what they said
- Be specific about features that match their needs
- End with a clear call-to-action
```

---

## 📊 Lead Capture & Follow-up

### Database Schema Addition

```prisma
model OnboardingLead {
    id            String   @id @default(cuid())
    
    // Contact Info
    name          String?
    phone         String
    email         String?
    
    // Business Info (from conversation)
    businessType  String?  // cafe, restaurant, retail
    businessName  String?
    businessSize  String?  // small, medium, large
    location      String?
    
    // Conversation Data
    conversationId String?
    transcript    String?  @db.Text
    
    // Qualification
    interestLevel String?  // hot, warm, cold
    recommendedPlan String?
    painPoints    String[] @default([])
    
    // Status
    status        String   @default("new") // new, contacted, trial, converted
    source        String   @default("voice") // voice, web, callback
    
    // Timestamps
    createdAt     DateTime @default(now())
    updatedAt     DateTime @updatedAt
    lastContactAt DateTime?
    
    // Optional tenant if they convert
    tenantId      String?
    tenant        Tenant?  @relation(fields: [tenantId], references: [id])
}
```

### Follow-up Automation

```
Lead Created
    │
    ├── [Hot] → Immediate follow-up call
    │
    ├── [Warm] → Email sequence + callback in 24h
    │
    └── [Cold] → Nurture email sequence
```

---

## 🔄 Integration Points

### 1. Landing Page

- Add "Talk to Rina" CTA button
- Add "Request Callback" option in hero section
- Replace/enhance current Dream Builder

### 2. Demo Sandbox

- Add floating "Talk to Rina" button
- Allow users to ask questions about features

### 3. Abandoned Cart/Onboarding

- Trigger callback for incomplete signups
- Use WhatsApp as alternative channel

### 4. Sales Dashboard

- View all leads from voice onboarding
- Trigger AI calls to qualified leads
- Review conversation transcripts

---

## 💰 Cost Analysis

### Option A: In-Browser Only

| Item | Cost/Month |
|------|------------|
| Gemini API | ~$0 (existing usage) |
| **Total** | **~$0** |

### Option B: Twilio Voice

| Item | Cost/Month |
|------|------------|
| Twilio Phone Number (+60) | ~$10 |
| Voice Minutes (est. 500 min) | ~$13 |
| Gemini API | ~$0 (existing) |
| **Total** | **~$23/month** |

### ROI Calculation

- If voice onboarding converts 10% better
- And we get 100 leads/month
- That's 10 extra conversions
- At RM299/month subscription
- **ROI: RM2,990/month vs $23 cost = 130x ROI**

---

## 📋 Implementation Roadmap

### Phase 1: In-Browser MVP (Week 1)

- [ ] Create `VoiceOnboardingModal.tsx`
- [ ] Create onboarding-specific Gemini prompt
- [ ] Create `/api/leads/capture` endpoint
- [ ] Add "Talk to Rina" button to landing page
- [ ] Add lead capture form overlay
- [ ] Test end-to-end flow

### Phase 2: Lead Management (Week 2)

- [ ] Create `OnboardingLead` Prisma model
- [ ] Create admin dashboard for leads
- [ ] Implement email notification for new leads
- [ ] Add transcript storage

### Phase 3: Twilio Integration (Week 3)

- [ ] Set up Twilio account with Malaysian number
- [ ] Create callback request form
- [ ] Implement `/api/voice/initiate-call`
- [ ] Implement TwiML handler
- [ ] Implement media stream bridge
- [ ] Test outbound calling

### Phase 4: Automation (Week 4)

- [ ] Implement abandoned lead follow-up
- [ ] Add WhatsApp fallback
- [ ] Create lead scoring system
- [ ] Build sales notification system

---

## 🎯 Success Metrics

| Metric | Target |
|--------|--------|
| Voice onboarding starts | 50/week |
| Completion rate | >60% |
| Lead capture rate | >70% of completions |
| Trial signup rate | >40% of leads |
| Conversion lift vs text | >15% |

---

## 🚧 Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Users don't have microphone | Text fallback, callback option |
| Gemini response latency | Optimize for voice model |
| Twilio call quality | Use nearest data center |
| Cost overruns | Set usage alerts/caps |
| Privacy concerns | Clear consent, data handling policy |

---

## 🔗 Related Documentation

- [Demo Sandbox Architecture](./DEMO_ENVIRONMENT_ARCHITECTURE.md)
- [Twilio SMS Integration](../lib/notifications/anomaly-alerts.ts)
- [Gemini Live Component](../components/gemini/GeminiLive.tsx)
- [Current Dream Builder](../components/landing-page/dream-builder/)

---

## ✅ Recommendation

**Start with Option A (In-Browser) as MVP:**

1. Fastest to implement
2. Zero additional cost
3. Validates the concept
4. Lead capture built-in

**Then expand to Option B (Twilio) based on:**

1. Lead volume
2. Conversion rates
3. User feedback requesting callbacks

---

*Document last updated: 2025-12-21*
