# SyncPOS AI Agent Platform

Centralized documentation for the Intelligent Operations Agent system.

**Last Updated**: 2025-12-20

## 📚 Documentation Index

### 1. Agent Specifications

| Agent | Documentation | Status |
|-------|---------------|--------|
| **SOP Governance** | [Spec](./SOP_GOVERNANCE_AGENT_SPEC.md) • [Tests](./SOP_AGENT_TEST_PLAN.md) | ✅ Complete |
| **Voice Ordering** | [Spec](./VOICE_ORDERING_TECHNICAL_SPEC.md) | ✅ Complete |
| **BI Analytics** | [Vision](./AI_AGENT_PLATFORM_VISION.md) | ✅ Complete |
| **Predictive Inventory** | [Vision](./AI_AGENT_PLATFORM_VISION.md) | ✅ Complete |
| **Anomaly Guard** | [Vision](./AI_AGENT_PLATFORM_VISION.md) | ✅ Complete |
| **Upsell Engine** | [Vision](./AI_AGENT_PLATFORM_VISION.md) | ✅ Complete |

### 2. Product Vision & Strategy
*   [**Vision & Strategy**](./AI_AGENT_PLATFORM_VISION.md): High-level overview of the 6 agents, their capabilities, and business value.
*   [**UI/UX Specification**](./SYNCPOS_AGENTS_UI_IMPLEMENTATION.md): Detailed design for the Agents Dashboard, Agent Cards, and Configuration UI.

### 3. Technical Architecture
*   [**Backend Architecture**](./AI_BACKEND_ARCHITECTURE.md): Implementation guide using Vercel AI SDK + Google Gemini + Prisma.
*   [**Implementation Plan**](./AI_IMPLEMENTATION_PLAN.md): Step-by-step checklist for building the backend.
*   [**Gap Analysis & UX Review**](./AI_GAP_ANALYSIS_AND_UX_REVIEW.md): Current status and improvements.

### 4. SOP Governance (Detailed)
*   [**SOP Governance Agent Spec**](./SOP_GOVERNANCE_AGENT_SPEC.md): Full technical specification for the OpsCommand dashboard.
*   [**SOP Test Plan**](./SOP_AGENT_TEST_PLAN.md): UX audit and 55 unit tests.
*   [**SOP Export (Legacy)**](./SOP_EXPORT_DOCUMENTATION.md): PDF export feature for chat-based generation.

---

## 🚀 Quick Start

### Agent Dashboard
Access the unified agent dashboard at `/agents`:
- View all 6 AI agents with status indicators
- Configure tenant-specific settings
- Access agent-specific dashboards

### SOP Governance Dashboard
Access the OpsCommand center at `/agents/sop`:
- Real-time compliance monitoring
- Voice-controlled operations (Gemini Live)
- SOP version control with AI assistance

---

## 📊 Test Coverage Summary

| Component | Tests | Status |
|-----------|-------|--------|
| SOP Dashboard | 10 | ✅ |
| SOP Detail Modal | 17 | ✅ |
| Create SOP Dialog | 11 | ✅ |
| Voice Agent Page | 14 | ✅ |
| Gemini Voice Overlay | 3 | ✅ |
| **Total** | **55** | ✅ |

```bash
# Run all agent tests
npm run test -- __tests__/unit/components/agents/ --run
```

---

## 🔧 Environment Variables

```env
# Required for AI features
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key
GOOGLE_AI_API_KEY=your_google_ai_key

# Optional for notifications
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
```

---

*See individual agent documentation for detailed implementation guides.*
