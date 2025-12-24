# AI Backend Implementation Plan

**Based on:** `AI_BACKEND_ARCHITECTURE.md` and `VOICE_ORDERING_TECHNICAL_SPEC.md`
**Goal:** Build the secure, multi-tenant AI infrastructure for SyncPOS.

---

## 📦 Phase 1: Environment & Foundation

### 1.1 Dependencies
Install the Vercel AI SDK and Google provider.
```bash
npm install ai @ai-sdk/google zod
```

### 1.2 Environment Variables
Ensure `.env` contains:
```env
GOOGLE_GENERATIVE_AI_API_KEY=...
```

### 1.3 Directory Structure
Create the following folders to organize AI logic:
```
/lib
  /ai
    /tools          # Individual Tool definitions (Zod schemas + Logic)
    agent-factory.ts # System Prompt & Tool Whitelisting Logic
    config.ts       # Model constants & global AI settings
    
/app
  /api
    /chat           # POST: Streaming Chat Endpoint (Text)
    /generations    # POST: Structured Object Generation (SOPs)
```

---

## 🧠 Phase 2: Core Logic Implementation

### 2.1 Tool Registry (`lib/ai/tools`)
Create granular, safe tools. Each tool must:
1.  Validate inputs using `zod`.
2.  **CRITICAL:** Accept `tenantId` in the execution context (not arguments).
3.  Use the `tenantId` to filter ALL database queries.

**Files:**
*   `lib/ai/tools/sales.ts`: `getTxns`, `getSalesSummary`
*   `lib/ai/tools/inventory.ts`: `getStockLevel`, `getRestockRecommendations` (External Service stub)
*   `lib/ai/tools/staff.ts`: `getShiftSchedule`

### 2.2 Agent Factory (`lib/ai/agent-factory.ts`)
The brain that assembles the AI context.
*   **Function:** `buildSystemPrompt(agentType, tenantId)`
    *   Fetches tenant basics (Name, Currency).
    *   Constructs specific instructions based on Agent Type.
*   **Function:** `getWhitelistedTools(agentType, context)`
    *   **Security:** Returns ONLY the tools allowed for that specific agent.
    *   Injects `{ tenantId }` into the tool context.

### 2.3 Usage Tracking Integration
*   Ensure `UsageTracker` (existing or new stub) is called before any LLM call.

---

## 🔌 Phase 3: API Route Handlers

### 3.1 Text Chat (`app/api/chat/route.ts`)
*   **Method:** `POST`
*   **Flow:**
    1.  Auth Check (Get `tenantId` from session).
    2.  Rate Limit / Usage Check.
    3.  `agentType` extraction from body.
    4.  `streamText` call with `google('gemini-1.5-flash-latest')`.
    5.  Tool execution with **injected context**.

### 3.2 Object Generation (`app/api/generations/route.ts`)
*   **Method:** `POST`
*   **Use Case:** SOP Generation, Reports.
*   **Flow:** Similar to Chat, but uses `generateObject` for JSON output.

---

## 🗣️ Phase 4: Voice Agent Infrastructure (Preparation)

### 4.1 WebSocket Server Setup (Standalone or Custom Server)
*   *Note: This is a complex distinct service, but we prepare the integration points.*
*   Reference: `VOICE_ORDERING_TECHNICAL_SPEC.md`
*   Task: Define the `WSS_ENDPOINT` in env vars.

### 4.2 Shared Logic Verification
*   Ensure the Voice Server can import `lib/ai/agent-factory.ts` to reuse the Prompt & Tool logic.

---

## ✅ Checklist

- [x] `npm install` run
- [x] Directory structure created
- [x] `lib/ai/tools/sales.ts` created (Real DB Queries Implemented)
- [x] `lib/ai/agent-factory.ts` created
- [x] `app/api/chat/route.ts` implementation
- [x] Integration Test: "Ask about yesterday's sales" (Verified via E2E Test)
- [x] Voice Agent WebSocket Server (Real Gemini Live Integration)
- [x] Phase 5: Staff Management Tools (`lib/ai/tools/staff.ts`)
- [x] End-to-End Chat API Test (`chat-e2e.test.ts`)
