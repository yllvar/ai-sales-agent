# AI Voice Ordering Assistant - Technical Specification & Architecture

**Feature:** Voice Ordering Assistant (Gemini Live API)  
**Date:** 2025-12-12  
**Status:** 🎯 **TECHNICAL DESIGN PHASE**

---

## 📋 Answers to Technical Questions

### Question 1: Client-Side vs. Server-Side Architecture

**Decision:** **Hybrid Approach with Server-Side Proxy**

**Rationale:**
While direct client-to-Gemini WebSocket connection offers the lowest latency (~50-100ms), we'll use a **server-side proxy architecture** for the following critical reasons:

1. **Security & Token Management**
   - Gemini API keys must NEVER be exposed to client devices
   - Server-side proxy allows secure credential rotation
   - Prevents API key theft from compromised POS terminals

2. **Multi-Tenancy & Billing**
   - Server tracks usage per tenant for accurate billing
   - Implements rate limiting per tenant
   - Logs all voice interactions for audit/training

3. **Business Logic Integration**
   - Server validates orders against inventory in real-time
   - Applies tenant-specific pricing, discounts, and menu availability
   - Enforces role-based access (only authorized staff can use voice)

4. **Latency Mitigation**
   - Use **WebSocket connection pooling** on server
   - Deploy server on **edge locations** (Vercel Edge Functions)
   - Implement **audio streaming** (not request/response) to minimize buffering

**Architecture:**
```
POS Terminal (Browser)
    ↓ WebSocket (Audio Stream)
SyncPOS Edge Server (Vercel Edge)
    ↓ WebSocket (Gemini Live API)
Google Gemini Live
    ↓ Streaming Response
SyncPOS Edge Server
    ↓ WebSocket (Structured JSON + Audio)
POS Terminal
```

**Expected Latency:**
- Client → Server: 10-20ms (local network)
- Server → Gemini: 50-100ms (Google Cloud)
- **Total Round Trip:** 120-240ms (acceptable for voice)

**Implementation:**
- Use **Vercel Edge Functions** for geographic proximity
- Implement **WebSocket connection reuse** (keep-alive)
- Use **audio chunking** (send 100ms chunks, not full sentences)

---

### Question 2: Speech-to-Text Model Selection

**Decision:** **Gemini Live Integrated STT with Chirp Fallback**

**Primary:** Gemini Live API (Integrated STT)
- Simplicity: Single API for entire voice pipeline
- Context-aware: Understands conversational flow
- Multimodal: Can reference visual menu if needed

**Fallback:** Google Chirp 2 (Dedicated STT)
- **Trigger Conditions:**
  - Confidence score < 85% from Gemini
  - High background noise detected (>60dB)
  - Repeated misrecognition (3+ attempts)
  - Tenant opts for "High Accuracy Mode"

**Why Chirp as Fallback:**
1. **Domain Adaptation:** Can be fine-tuned on menu-specific vocabulary
   - "Oat milk" vs "oatmeal"
   - "Macchiato" vs "Mochaccino"
   - Brand-specific terms ("Venti", "Grande")

2. **Noise Robustness:** Superior performance in QSR environments
   - Kitchen noise (blenders, fryers)
   - Customer chatter
   - Drive-thru wind noise

3. **Language Support:** Better for Malaysian English + Malay code-switching
   - "Satu kopi with gula kurang"
   - "Tambah ice, less sweet"

**Implementation Strategy:**
```typescript
// Pseudo-code
async function processVoiceOrder(audioStream) {
  // Primary: Gemini Live
  const geminiResult = await geminiLive.transcribe(audioStream);
  
  if (geminiResult.confidence < 0.85 || isNoisy(audioStream)) {
    // Fallback: Chirp
    const chirpResult = await chirp.transcribe(audioStream, {
      model: 'chirp-2',
      languageCode: 'en-MY', // Malaysian English
      alternativeLanguageCodes: ['ms-MY'], // Malay
      enableAutomaticPunctuation: true,
      enableWordTimeOffsets: true,
      adaptation: {
        phraseSets: tenantMenuPhrases // Custom vocabulary
      }
    });
    return chirpResult;
  }
  
  return geminiResult;
}
```

**Cost Consideration:**
- Gemini Live: ~$0.002/minute
- Chirp fallback: ~$0.006/minute (only 10-15% of requests)
- **Average cost:** $0.0024/minute (acceptable)

---

### Question 3: Menu and Modifier Handling (Function Calling)

**Decision:** **Dynamic Function Calling with Real-Time Menu Context**

**Approach:** Use Gemini's **Function Calling (Tools)** to provide the live menu catalog as structured context.

**Why Function Calling over Grounding:**
1. **Deterministic:** Ensures AI only suggests items that exist
2. **Real-Time:** Menu updates (sold-out items) reflected immediately
3. **Structured Output:** Guarantees valid JSON for POS integration
4. **Pricing Accuracy:** AI has exact prices, not hallucinated estimates

**Implementation:**

**Step 1: Define Menu Schema as Functions**
```typescript
const menuFunctions = [
  {
    name: 'add_item_to_order',
    description: 'Add a menu item with modifiers to the current order',
    parameters: {
      type: 'object',
      properties: {
        product_id: {
          type: 'string',
          description: 'Unique product SKU',
          enum: ['LATTE_001', 'CROISSANT_002', ...] // Dynamic from DB
        },
        size: {
          type: 'string',
          enum: ['Small', 'Medium', 'Large'],
          description: 'Drink size'
        },
        modifiers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { 
                type: 'string',
                enum: ['milk', 'flavor', 'topping', 'temperature']
              },
              value: { type: 'string' },
              price_adjustment: { type: 'number' }
            }
          }
        },
        quantity: { type: 'integer', default: 1 },
        special_instructions: { type: 'string' }
      },
      required: ['product_id']
    }
  },
  {
    name: 'split_payment',
    description: 'Split the bill evenly among multiple people',
    parameters: {
      type: 'object',
      properties: {
        num_people: { type: 'integer', minimum: 2 }
      }
    }
  }
];
```

**Step 2: Inject Menu Context Dynamically**
```typescript
// Before each voice session
const systemInstruction = `
You are a voice ordering assistant for ${tenantName}.

CURRENT MENU (${new Date().toLocaleString()}):
${JSON.stringify(await getAvailableMenu(tenantId), null, 2)}

MODIFIERS AVAILABLE:
- Milk: Whole, Skim, Oat (+RM1), Soy (+RM1), Almond (+RM1.50)
- Sweetness: Normal, Less Sweet, No Sugar
- Temperature: Hot, Iced (+RM0.50), Extra Hot
- Flavors: Vanilla (+RM2), Caramel (+RM2), Hazelnut (+RM2)

SOLD OUT TODAY: ${soldOutItems.join(', ')}

When customer orders, use add_item_to_order function with exact SKU and modifiers.
Always confirm total price before finalizing.
`;
```

**Step 3: Handle Vague Input with Clarification**
```typescript
// Customer: "Make that skinny with a pump of vanilla"
// AI interprets context from previous turn:

{
  function_call: {
    name: 'add_item_to_order',
    arguments: {
      product_id: 'LATTE_001', // From previous context
      size: 'Large', // From previous context
      modifiers: [
        { type: 'milk', value: 'Skim', price_adjustment: 0 },
        { type: 'flavor', value: 'Vanilla', price_adjustment: 2 }
      ]
    }
  }
}
```

**Advantages:**
- **100% Accuracy:** AI can only select items that exist
- **Dynamic Pricing:** Modifier costs automatically calculated
- **Inventory-Aware:** Sold-out items excluded from suggestions
- **Multi-Language:** Works with "Kopi O" (black coffee) or "Teh Tarik"

---

### Question 4: Multi-Turn Correction Strategy

**Decision:** **Conversational State Machine with Visual Fallback**

**Correction Flow:**

**Scenario:**
```
Staff: "One large latte with oat milk and a croissant warmed up"
AI: "Got it! Large oat milk latte and one warmed croissant. RM21.50. Correct?"
Staff: "No, change the milk to soy"
AI: "Updated to soy milk. Large soy milk latte and warmed croissant. RM21.00. Correct?"
Staff: "Yes"
AI: "Order confirmed! Adding to cart."
```

**Implementation: Conversation State Machine**

```typescript
enum OrderState {
  LISTENING = 'listening',           // Initial order taking
  CONFIRMING = 'confirming',         // Awaiting yes/no confirmation
  CORRECTING = 'correcting',         // User is making changes
  FINALIZED = 'finalized'            // Order confirmed
}

class VoiceOrderSession {
  state: OrderState = OrderState.LISTENING;
  currentOrder: Order = { items: [] };
  confirmationAttempts: number = 0;
  
  async processUtterance(transcript: string) {
    switch (this.state) {
      case OrderState.LISTENING:
        // Add items to order
        await this.addItems(transcript);
        this.state = OrderState.CONFIRMING;
        return this.generateConfirmation();
        
      case OrderState.CONFIRMING:
        if (this.isAffirmative(transcript)) {
          this.state = OrderState.FINALIZED;
          return this.finalizeOrder();
        } else if (this.isNegative(transcript) || this.isCorrection(transcript)) {
          this.state = OrderState.CORRECTING;
          return this.handleCorrection(transcript);
        }
        break;
        
      case OrderState.CORRECTING:
        await this.applyCorrection(transcript);
        this.state = OrderState.CONFIRMING;
        return this.generateConfirmation();
    }
  }
  
  isCorrection(text: string): boolean {
    const correctionPhrases = [
      'change', 'no', 'actually', 'make it', 'switch',
      'tukar', 'bukan', 'ubah' // Malay
    ];
    return correctionPhrases.some(phrase => text.toLowerCase().includes(phrase));
  }
  
  async handleCorrection(text: string) {
    // Use Gemini to understand what to change
    const correction = await gemini.functionCall({
      function: 'modify_order_item',
      context: {
        currentOrder: this.currentOrder,
        correctionRequest: text
      }
    });
    
    this.applyCorrection(correction);
  }
}
```

**Visual Fallback Strategy:**

If after **3 correction attempts** the order is still not confirmed:
```typescript
if (this.confirmationAttempts >= 3) {
  return {
    voice: "I'm having trouble getting this right. Let me show you on the screen.",
    action: 'SHOW_VISUAL_EDITOR',
    order: this.currentOrder
  };
}
```

The POS screen displays the current order with **touch-based editing**, allowing staff to:
- Tap to remove items
- Tap modifiers to change
- Confirm visually

**System Instruction for Correction Mode:**
```
When in CORRECTING state:
- Focus ONLY on the requested change
- Don't re-ask for the entire order
- Apply the change and re-confirm
- If ambiguous, ask clarifying question: "Did you mean change the milk or add soy milk?"
- After 3 failed corrections, suggest visual editing
```

---

### Question 5: Voice Output Control (TTS Tone)

**Decision:** **Adaptive TTS with Brand-Aligned Tone Profiles**

**Primary TTS:** Gemini Live Integrated TTS
- **Advantages:** Zero latency (same WebSocket), natural conversational flow
- **Voice Control:** Use Gemini's `voice_config` parameter

**Tone Profiles by Tenant Type:**

**1. Quick Service Restaurant (QSR) - Upbeat & Efficient**
```typescript
const qsrVoiceConfig = {
  voice: 'en-US-Journey-D', // Friendly, energetic female
  speaking_rate: 1.1,        // Slightly faster (efficiency)
  pitch: +2.0,               // Upbeat, positive
  volume_gain_db: 0,
  effects_profile_id: ['small-bluetooth-speaker-class-device'] // Optimized for POS speakers
};
```
**Personality:** "Hi! Got it—large oat milk latte with extra caramel and one warmed croissant. That's RM21.50, split RM10.75 each. Sound good?"

**2. Fine Dining / Cafe - Calm & Professional**
```typescript
const fineDiningVoiceConfig = {
  voice: 'en-US-Studio-O',   // Calm, professional male
  speaking_rate: 0.95,       // Slightly slower (elegance)
  pitch: -1.0,               // Lower, more authoritative
  volume_gain_db: -2,        // Softer volume
  effects_profile_id: ['headphone-class-device']
};
```
**Personality:** "Certainly. I have one large oat milk latte with an extra caramel shot, and one croissant, warmed. The total is RM21.50, split evenly at RM10.75 per person. Is that correct?"

**3. Casual / Trendy - Conversational & Friendly**
```typescript
const casualVoiceConfig = {
  voice: 'en-US-Neural2-C',  // Young, conversational
  speaking_rate: 1.0,
  pitch: 0,
  volume_gain_db: 0,
  effects_profile_id: ['medium-bluetooth-speaker-class-device']
};
```
**Personality:** "Awesome! So that's a large oat milk latte, extra caramel, plus a warm croissant. Comes to RM21.50—RM10.75 each if you're splitting. All good?"

**Tenant Configuration:**
```typescript
// In AgentConfig.config JSON
{
  "voiceProfile": "qsr", // or "fine_dining", "casual"
  "customVoice": {
    "voice": "en-US-Journey-D",
    "speaking_rate": 1.1,
    "pitch": 2.0
  },
  "confirmationStyle": "concise", // or "detailed", "casual"
}
```

**Dynamic Tone Adjustment:**
- **Busy Hours:** Faster speaking rate (1.2x)
- **Quiet Hours:** Slower, more conversational (0.9x)
- **Error Recovery:** Calmer, slower tone to reduce frustration

**Multi-Language Support:**
```typescript
const languageVoices = {
  'en-MY': 'en-GB-Neural2-A',  // British English (closer to Malaysian)
  'ms-MY': 'ms-MY-Wavenet-A',  // Malay
  'zh-CN': 'cmn-CN-Wavenet-A', // Mandarin (for Chinese customers)
};
```

**Implementation:**
```typescript
async function generateVoiceResponse(text: string, tenantId: string) {
  const config = await getAgentConfig(tenantId, 'VOICE_ORDERING');
  const voiceProfile = config.config.voiceProfile || 'qsr';
  
  return await geminiLive.speak(text, {
    ...voiceProfiles[voiceProfile],
    language: config.config.language || 'en-MY'
  });
}
```

---

## 🏗️ Complete Technical Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    POS Terminal (Browser)                    │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐    │
│  │ Microphone │→ │ Audio Stream │→ │ WebSocket Client │    │
│  └────────────┘  └──────────────┘  └──────────┬───────┘    │
│                                                 │             │
└─────────────────────────────────────────────────┼───────────┘
                                                  │
                                                  ↓ WSS
┌─────────────────────────────────────────────────┼───────────┐
│              SyncPOS Edge Server (Vercel)       │           │
│  ┌──────────────────────────────────────────────▼────────┐  │
│  │         Voice Order Session Manager                   │  │
│  │  • State Machine (Listening/Confirming/Correcting)   │  │
│  │  • Multi-turn conversation tracking                  │  │
│  │  • Tenant context injection                          │  │
│  └──────────────┬───────────────────────┬────────────────┘  │
│                 │                       │                    │
│      ┌──────────▼────────┐   ┌─────────▼──────────┐        │
│      │  Menu Context     │   │  Gemini Live API   │        │
│      │  Builder          │   │  WebSocket         │        │
│      │  • Get menu       │   │  • STT             │        │
│      │  • Check stock    │   │  • LLM             │        │
│      │  • Build functions│   │  • TTS             │        │
│      └───────────────────┘   └────────┬───────────┘        │
│                                        │                    │
└────────────────────────────────────────┼────────────────────┘
                                         │
                                         ↓
                              ┌──────────▼──────────┐
                              │  Google Gemini Live │
                              │  • Multimodal AI    │
                              │  • Function Calling │
                              │  • Streaming        │
                              └─────────────────────┘
```

### Data Flow

**1. Order Initiation**
```
Staff presses "Voice Order" button
  ↓
WebSocket connection established
  ↓
Server fetches tenant menu + config
  ↓
Gemini Live session initialized with:
  - System instruction (menu context)
  - Function definitions (add_item, modify, split_payment)
  - Voice config (tone profile)
```

**2. Voice Input Processing**
```
Staff speaks: "Large latte with oat milk"
  ↓
Audio streamed to server (100ms chunks)
  ↓
Server forwards to Gemini Live
  ↓
Gemini STT → Text: "large latte with oat milk"
  ↓
Gemini LLM → Function Call: add_item_to_order(...)
  ↓
Server validates against menu
  ↓
Server adds to order state
  ↓
Gemini TTS → Audio: "Got it! Large oat milk latte..."
  ↓
Audio streamed back to POS terminal
```

**3. Confirmation & Correction**
```
AI asks: "Correct?"
  ↓
Staff: "Change to soy milk"
  ↓
State machine: CONFIRMING → CORRECTING
  ↓
Gemini understands correction context
  ↓
Function call: modify_order_item(milk: 'soy')
  ↓
Order updated
  ↓
State: CORRECTING → CONFIRMING
  ↓
AI: "Updated to soy milk. RM21.00. Correct?"
```

**4. Finalization**
```
Staff: "Yes"
  ↓
State: CONFIRMING → FINALIZED
  ↓
Order sent to POS cart
  ↓
WebSocket connection closed
  ↓
Staff proceeds to payment
```

---

## 📊 Performance Targets

| Metric | Target | Rationale |
|--------|--------|-----------|
| **End-to-End Latency** | <300ms | Feels instantaneous |
| **STT Accuracy** | >95% | Acceptable error rate |
| **Order Completion Rate** | >90% | Most orders succeed without fallback |
| **Correction Success** | >85% | Most corrections understood first try |
| **Uptime** | 99.9% | Critical for operations |
| **Cost per Order** | <RM0.10 | Economically viable |

---

## 🔒 Security & Privacy

1. **Audio Data:**
   - NOT stored by default (GDPR/privacy)
   - Optional: Store for training (with consent)
   - Encrypted in transit (WSS/TLS)

2. **API Keys:**
   - Stored in Vercel environment variables
   - Rotated monthly
   - Never exposed to client

3. **Multi-Tenancy:**
   - Each tenant's menu isolated
   - Usage tracked per tenant
   - Rate limiting per tenant

---

## 🚀 Implementation Phases

### Phase 3A: Core Voice Pipeline (Week 1-2)
- [ ] Set up Gemini Live API integration
- [ ] Implement WebSocket proxy server
- [ ] Build audio streaming (browser → server)
- [ ] Test basic STT/TTS flow

### Phase 3B: Menu Integration (Week 3)
- [ ] Build dynamic function definitions
- [ ] Implement menu context injection
- [ ] Test item recognition accuracy
- [ ] Add modifier handling

### Phase 3C: Conversation State (Week 4)
- [ ] Implement state machine
- [ ] Build multi-turn correction logic
- [ ] Add visual fallback
- [ ] Test edge cases

### Phase 3D: Polish & Optimization (Week 5)
- [ ] Tune voice profiles per tenant type
- [ ] Optimize latency (edge deployment)
- [ ] Add Chirp fallback
- [ ] Comprehensive testing

---

## ✅ Success Criteria

- [ ] Staff can complete a 3-item order in <30 seconds
- [ ] 95%+ accuracy on menu item recognition
- [ ] <300ms perceived latency
- [ ] Corrections work on first attempt 85%+ of time
- [ ] Works in noisy QSR environment (60dB+)
- [ ] Supports English + Malay code-switching

---

**Status:** Ready for Phase 3 implementation  
**Next Step:** Begin Gemini Live API integration

---

**Document Version:** 1.0  
**Last Updated:** 2025-12-12  
**Author:** Technical Team
