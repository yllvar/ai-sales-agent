# SyncPOS SOP Governance Agent - Technical Specification

**Version:** 2.1  
**Date:** 2025-12-20  
**Status**: `PRODUCTION READY - BETA`
**Previous Version:** SOP Generator (v1.0)

---

## 🎯 Executive Summary

The **SOP Governance Agent** represents a strategic evolution of the SyncPOS AI platform. Moving beyond the static generation of checklists ("Generator"), this agent acts as an **active operational sentinel** ("Maintainer"). It monitors business signals, audits process adherence, proactively proposes optimizations, and allows managers to govern their operations via a futuristic, voice-enabled dashboard.

### Core Philosophy
-   **From Passive to Active**: Instead of waiting for a user to ask for an SOP, the Agent monitors the business and flags gaps (e.g., "Closing took 2x longer than usual").
-   **From Documents to Systems**: SOPs are treated as living software with versions, diffs, and "Change Requests," not just static PDFs.
-   **Reactive Intelligence**: The dashboard is dynamic, responding visually to voice queries via Gemini Live.

---

## 🏗️ Architecture: The "SOP Vault"

The backend architecture shifts from storing text blobs to a structured version control system for business processes.

### 1. Database Schema (Prisma)

**`SOPDefinition`** (The "Repo")
-   `id`: UUID
-   `title`: String ("Opening Checklist")
-   `category`: String (Safety, Ops, Service)
-   `complianceScore`: Int (0-100)
-   `tenantId`: UUID (Multi-tenant isolation)

**`SOPVersion`** (The "Commit")
-   `id`: UUID
-   `sopId`: UUID
-   `version`: String (1.0, 1.1)
-   `versionNumber`: Int (1, 2, 3...)
-   `content`: JSON (Rich content structure)
-   `tasks`: JSON (`["Check Temps", "Lock doors"]`)
-   `status`: String (DRAFT, PUBLISHED)
-   `createdBy`: UserID

**`SOPLog`** (The "Run")
-   `id`: UUID
-   `sopVersionId`: UUID
-   `tenantId`: UUID
-   `userId`: UUID
-   `startedAt`: Timestamp
-   `completedAt`: Timestamp
-   `stepsCompleted`: JSON
-   `notes`: String (optional)

---

## 🎨 UI/UX Design: The "OpsCommand" Dashboard

### Dashboard Features (All Implemented ✅)

| Feature | Status | Description |
|---------|--------|-------------|
| **Compliance Score Gauge** | ✅ | Radial gauge showing real-time health score |
| **Active Incidents Panel** | ✅ | Real-time gaps with severity badges |
| **SOP Vault List** | ✅ | Clickable cards with version/status badges |
| **Daily Timeline** | ✅ | Horizontal view of shift activities |
| **AI Insight Card** | ✅ | Dynamic loading animation with status messages |
| **Voice Command Button** | ✅ | Gemini Live integration with reactive UI |
| **Create SOP Dialog** | ✅ | Form with title and category selection |
| **SOP Detail Modal** | ✅ | 3-tab view (Tasks, History, Settings) |
| **AI Assistant Panel** | ✅ | In-modal AI help with quick actions |

### Tooltip Guidance System ✅
All key elements now include helpful tooltips for first-time users:
- Voice Command button: Explains AI assistant capabilities
- New SOP Draft button: Describes creation flow
- SOP Vault help icon: Lists interaction hints
- Modal badges: Context on version/status meaning
- AI Assistant button: Describes AI capabilities
- Tab triggers: Explains each section's purpose

---

## 🛠️ Technical Implementation

### Frontend Components

| Component | File | Status |
|-----------|------|--------|
| `SOPGovernanceDashboard` | `app/(root)/agents/sop/page.tsx` | ✅ Complete |
| `CreateSOPDialog` | `components/agents/sop/CreateSOPDialog.tsx` | ✅ Complete |
| `SOPDetailModal` | `components/agents/sop/SOPDetailModal.tsx` | ✅ Complete |
| `GeminiVoiceOverlay` | `components/agents/sop/GeminiVoiceOverlay.tsx` | ✅ Complete |

### API Endpoints

| Endpoint | Method | Status | Description |
|----------|--------|--------|-------------|
| `/api/sop` | GET | ✅ | List SOPs with versions |
| `/api/sop` | POST | ✅ | Create new SOP definition |
| `/api/sop/[id]` | GET | ✅ | Get single SOP details |
| `/api/sop/[id]` | PATCH | ✅ | Update SOP metadata |
| `/api/sop/[id]/versions` | POST | ✅ | Create new draft version |
| `/api/sop/compliance` | GET | ✅ | Calculate compliance score |
| `/api/ai/sop-assist` | POST | ✅ | AI-powered task suggestions |

### Gemini Function Calling Tools

| Tool | Status | Description |
|------|--------|-------------|
| `querySOPStats` | ✅ | Fetches live compliance data |
| `focusUIElement` | ✅ | Triggers reactive UI highlighting |
| `searchSOPLogs` | ✅ | Forensic audit log search |
| `draftSOPUpdate` | ✅ | Creates draft version via voice |

---

## 🧪 Test Coverage

### Unit Tests (55 Total - All Passing ✅)

| Test File | Tests | Status |
|-----------|-------|--------|
| `SOPDashboard.test.tsx` | 10 | ✅ |
| `SOPDetailModal.test.tsx` | 17 | ✅ |
| `CreateSOPDialog.test.tsx` | 11 | ✅ |
| `VoiceAgentPage.test.tsx` | 14 | ✅ |
| `GeminiVoiceOverlay.test.tsx` | 3 | ✅ |

### Test Categories
- ✅ Component rendering
- ✅ Form interactions
- ✅ Modal operations
- ✅ AI Assistant panel
- ✅ Tab navigation
- ✅ API integration mocks
- ✅ Error handling
- ✅ Loading states
- ✅ Empty states

---

## 🎙️ Voice Agent Specifications

### Audio Configuration
- **Input Sample Rate**: 16kHz (PCM)
- **Output Sample Rate**: 24kHz (PCM)
- **Voice Profile**: "Aoede" (Gemini preset)
- **Audio Queue**: Sequential scheduling to prevent overlaps

### System Prompt (Voice Guidelines)
```
- Speak naturally and conversationally
- Keep responses concise (2-3 sentences max)
- Use a calm, professional tone
- Pause naturally between key points
- Say numbers clearly: "fifty-seven percent" not "57%"
- Start with action phrases: "Looking at your data..."
```

---

## 📈 Implementation Progress

### Phase 1: Foundation ✅
- [x] Prisma schema for SOPDefinition, SOPVersion, SOPLog
- [x] CRUD API routes
- [x] Dashboard layout with Framer Motion animations

### Phase 2: Signal Integration ✅
- [x] Compliance Engine with deterministic scoring
- [x] Signal listeners for POS events
- [x] Maintainer system prompt

### Phase 3: Reactive Voice UI ✅
- [x] Gemini Live API integration
- [x] Dashboard control hook for AI-driven manipulation
- [x] 3D Audio Orb visualization
- [x] Audio queue scheduling fix

### Phase 4: Polish & Beta ✅
- [x] AI Assistant in SOP Detail Modal
- [x] Tooltip guidance system
- [x] Comprehensive unit tests (55 tests)
- [x] Documentation updates

---

## 🔗 Dependencies

| Package | Purpose |
|---------|---------|
| `framer-motion` | Animations |
| `@google/genai` | Gemini Live API |
| `three` / `@react-three/fiber` | 3D Audio Orb |
| `zustand` | State management |
| `prisma` | Database ORM |

---

## 🚀 Deployment Notes

### Environment Variables Required
```env
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key
DATABASE_URL=postgresql://...
```

### Known Limitations
- Voice ordering requires microphone permission
- PDF export feature is separate from governance dashboard
- Publish SOP button UI exists but needs API wiring

---

**Approved By:** Product Team  
**Lead Architect:** Antigravity  
**Last Updated:** 2025-12-20 17:06 MYT
