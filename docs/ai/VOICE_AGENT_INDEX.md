# Voice Ordering Agent - Documentation Index

**Last Updated:** 2025-12-18  
**Agent Type:** `VOICE_ORDERING`

---

## 📚 Document Navigation

| Document | Purpose | When to Read |
|----------|---------|--------------|
| [AI Agent Platform Vision](./AI_AGENT_PLATFORM_VISION.md) | Overall AI strategy for SyncPOS | Background context |
| [Voice Technical Spec](./VOICE_ORDERING_TECHNICAL_SPEC.md) | Architecture decisions, STT/TTS choices | Understanding design decisions |
| [Sprint 4 Analysis](./SPRINT4_AI_VOICE_ARCHITECTURE_ANALYSIS.md) | Detailed implementation plan | Planning phase |
| **[Phase 3B Implementation](./VOICE_AGENT_PHASE3B_IMPLEMENTATION.md)** | **Current active work** | **START HERE** |
| [Quick Reference](./VOICE_AGENT_QUICKREF.md) | Fast lookup, file paths, types | During development |

---

## 🎯 Current Objective

**Objective:** Complete Phase 3B - Menu Integration  
**Success:** Staff can complete a voice order end-to-end

---

## 📁 Code File Map

```
┌─────────────────────────────────────────────────────────────┐
│                    Voice Ordering Agent                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Frontend (React)                        │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ components/gemini/GeminiLive.tsx     [MAIN WORK]    │    │
│  │   ├── Voice input/output                            │    │
│  │   ├── Tool call handling (Phase 3B)                 │    │
│  │   └── Order preview UI                              │    │
│  │                                                      │    │
│  │ components/agents/config/VoiceOrderingConfig.tsx    │    │
│  │   └── Settings UI (language, voice, etc.)           │    │
│  └─────────────────────────────────────────────────────┘    │
│                            │                                 │
│                            ▼                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Libraries                               │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ lib/gemini/voice-tools.ts                           │    │
│  │   ├── VOICE_TOOL_DECLARATIONS (Gemini tools)        │    │
│  │   ├── VoiceOrderState, VoiceOrderItem types         │    │
│  │   ├── createVoiceOrderingSystemInstruction()        │    │
│  │   └── findMenuItemByName() (fuzzy match)            │    │
│  │                                                      │    │
│  │ lib/gemini/voice-profiles.ts                        │    │
│  │   ├── VOICE_PROFILES (professional, friendly...)    │    │
│  │   └── Audio feedback sounds                         │    │
│  │                                                      │    │
│  │ lib/gemini/agent-config.ts                          │    │
│  │   └── Gemini Live API configuration                 │    │
│  └─────────────────────────────────────────────────────┘    │
│                            │                                 │
│                            ▼                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              API Routes                              │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ app/api/voice/menu/route.ts                         │    │
│  │   └── GET: Fetch menu for tenant                    │    │
│  │                                                      │    │
│  │ app/api/voice/place-order/route.ts                  │    │
│  │   ├── POST: Create transaction                      │    │
│  │   └── GET: Check order status                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                            │                                 │
│                            ▼                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Database                                │    │
│  ├─────────────────────────────────────────────────────┤    │
│  │ AgentConfig (stores voice settings per tenant)      │    │
│  │ ProductStock (menu items)                           │    │
│  │ Transaction (orders placed)                         │    │
│  │ AuditLog (voice order tracking)                     │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow (Target State)

```
1. User activates Voice Ordering
         │
         ▼
2. Frontend fetches /api/voice/menu
         │
         ▼
3. Menu injected into Gemini system instruction
         │
         ▼
4. User speaks: "One latte and two croissants"
         │
         ▼
5. Gemini Live STT → Text
         │
         ▼
6. Gemini calls tool: add_item_to_order("latte", 1)
                      add_item_to_order("croissant", 2)
         │
         ▼
7. handleToolCall() processes, updates orderState
         │
         ▼
8. Tool response sent back to Gemini
         │
         ▼
9. Gemini TTS: "One latte and two croissants added. Anything else?"
         │
         ▼
10. User: "That's all"
          │
          ▼
11. Gemini calls tool: get_order_summary
          │
          ▼
12. Gemini TTS: "Your order is 1 latte, 2 croissants. RM28. Confirm?"
          │
          ▼
13. User: "Yes"
          │
          ▼
14. Gemini calls tool: confirm_order
          │
          ▼
15. Frontend POSTs to /api/voice/place-order
          │
          ▼
16. Transaction created, stock decremented
          │
          ▼
17. Gemini TTS: "Order confirmed! Number is A1B2."
```

---

## 🧪 Testing Strategy

### Unit Tests
| File | Test |
|------|------|
| `lib/gemini/voice-tools.test.ts` | Tool definitions, fuzzy matching |
| `lib/gemini/voice-profiles.test.ts` | Profile retrieval, customization |

### Component Tests
| File | Test |
|------|------|
| `VoiceAgentPage.test.tsx` | Renders correctly, config works |

### E2E Tests
| File | Test |
|------|------|
| `voice-ordering.spec.ts` | Full flow (currently placeholder) |

---

## 📅 Timeline

| Date | Milestone |
|------|-----------|
| 2025-12-12 | Foundation complete (APIs, types, profiles) |
| 2025-12-16 | Sprint 4 planning complete |
| 2025-12-18 | Phase 3B documentation created |
| TBD | Phase 3B implementation complete |
| TBD | Phase 3C (state machine) complete |
| TBD | Phase 3D (polish) complete |
| TBD | Voice Ordering GA ready |

---

## 🔗 Related Documents

- [All Agent Configs](../deployment/ALL_AGENT_CONFIGS_COMPLETE.md)
- [Agent Implementation Progress](../deployment/SYNCPOS_AGENTS_IMPLEMENTATION_PROGRESS.md)
- [Gemini Live Workflow](../../.agent/workflows/gemini-live-audio.md)

---

## 👥 Contributors

- Technical Design: AI Development Team
- Implementation: In Progress

---

**Status:** Phase 3B In Progress  
**Next Action:** Implement tool handlers in GeminiLive.tsx
