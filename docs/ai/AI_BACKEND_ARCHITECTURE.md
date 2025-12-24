# AI Agent Backend Architecture: Vercel AI SDK + Gemini

**Version:** 1.0  
**Date:** 2025-12-12  
**Context:** This document outlines the technical architecture for the backend of the SyncPOS AI Agent Platform, using the Vercel AI SDK and Google Gemini models.

---

## 🏗️ Technology Stack

1.  **Framework:** [Vercel AI SDK Core](https://sdk.vercel.ai/docs/reference/ai-sdk-core)
2.  **Model Provider:** Google Gemini 1.5 Pro / Flash via `v1beta`
3.  **Provider Library:** `@ai-sdk/google`
4.  **Database Code:** Prisma ORM (Existing)
5.  **Validation:** `zod` (for Tool Definitions)

---

## 🧩 Architectural Components

### 1. API Route Structure
The AI features will be exposed via standardized Next.js Route Handlers.

*   `app/api/chat/route.ts`: Main endpoint for text-based conversational agents (Streaming Text). **Note:** Voice Agents require a separate WebSocket infrastructure (see `VOICE_ORDERING_TECHNICAL_SPEC.md`).

*   `app/api/generations/route.ts`: Endpoint for non-streaming tasks (e.g. SOP Generation, Anomaly Reports) using `generateObject`.

### 2. The `AgentFactory` pattern
We will create a service service to dynamically construct the AI context based on the specific "Agent Type" and "Tenant".

```typescript
// lib/ai/agent-factory.ts
export async function buildSystemPrompt(agentType: AgentType, tenantId: string): Promise<string> {
    // 1. Fetch LIGHTWEIGHT Context only (Name, Currency, User's Name)
    // 2. AVOID heavy DB lookups here (latency). 
    //    Instead, let the Agent call tools (e.g. `getInventorySummary`) if it needs that data.
    // 3. Return specialized System Prompt
}
```

### 3. Tool Registry (`lib/ai/tools`)
We will define tools as standalone, reusable units using `zod` schemas.

```typescript
// lib/ai/tools/sales.ts
export const getSalesTool = tool({
  description: 'Get sales data for a date range',
  parameters: z.object({ start: z.string(), end: z.string() }),
  execute: async ({ start, end }, { context }) => {
       // Validate Tenant ID from context
       // Query Prisma
       return data;
  }
});
```

### 4. Usage Tracking Integration
Every AI request must be tracked using our `UsageTracker`.

```typescript
// In route handler
await UsageTracker.track(tenantId, 'AI');
const check = await UsageTracker.checkLimit(tenantId);
if (!check.allowed) throw new ApiError('Monthly AI Limit Reached', 429);
```

### 5. Unified Logic Layer (Voice & Text)
To ensure consistency, the Voice Agent (WebSocket) and Chat Agent (HTTP) share the exact same logic core:
*   **Context:** `buildSystemPrompt(agentType, tenantId)` is used by both.
*   **Capabilities:** `getWhitelistedTools(agentType)` is shared.
*   **Execution:** The WSS server handles the connection but calls the *exact same* underlying tool execution functions.

---

## 🛠️ Implementation Guide

### Step 1: Dependencies
```bash
npm install ai @ai-sdk/google zod
```

### Step 2: Environment Setup
Ensure `GOOGLE_GENERATIVE_AI_API_KEY` is set in Vercel.

### Step 3: Core Route Implementation (`app/api/chat/route.ts`)

```typescript
import { streamText } from 'ai';
import { google } from '@ai-sdk/google';

export async function POST(req: Request) {
  // 1. Auth & Context
  const session = await getServerSession(authOptions);
  const tenantId = session.user.tenantId;

  // 2. Usage Check
  await UsageTracker.track(tenantId, 'AI');

  // 3. Parse Body
  const { messages, agentType } = await req.json();

  // 4. Stream Response
  const result = await streamText({
    model: google('gemini-1.5-flash-latest'), // Default to Flash for speed & cost
    system: await buildSystemPrompt(agentType, tenantId),
    messages,
    tools: await getWhitelistedTools(agentType, { tenantId }), // STRICT Whitelist & Context Injection
    maxSteps: 5, // Allow multi-step reasoning
  });

  return result.toDataStreamResponse();
}
```

---

## 🤖 Specific Agent Implementation Plans

### Agent 1: Conversational BI (Chat) ✅ IMPLEMENTED
*   **Model:** Gemini 1.5 Flash (Default) / Pro (Complex Reasoning only).
*   **Tools:** `getTransactions`, `getProductAnalytics`, `getTopSellingItems`.
*   **Client:** `useChat` hook from `ai/react`.
*   **Status:** Production-ready.

### Agent 2: SOP Generator (Object Generation) ⏳ PLANNED
*   **Model:** Gemini 1.5 Flash (Fast).
*   **Method:** `generateObject` (Structured Output).
*   **Schema:** `z.object({ title: z.string(), steps: z.array(...) })`.
*   **Prompt:** "Create a closing checklist for [Location]...".

### Agent 3: Predictive Inventory (Analysis) ⏳ PLANNED
*   **Model:** Gemini 1.5 Flash + External Forecasting Tool.
*   **Input:** User query / Time range.
*   **Execution:** Calls `getHistoricalForecast(start, end)` which interfaces with a dedicated Time-Series Analysis service. Never dump raw JSON into context.
*   **Output:** Synthesized recommendation from forecast data.

### Agent 4: Voice Assistant (Gemini Live) ✅ IMPLEMENTED
*   **Model:** `gemini-2.5-flash-native-audio-preview-09-2025`
*   **Voice:** Enceladus (professional, clear speaking style)
*   **API:** Gemini Live API (bidirectional WebSocket)
*   **Audio Processing:** AudioWorkletNode (16kHz input, 24kHz output)
*   **Focus:** syncPOS product knowledge & business consultation only
*   **Status:** Phase 1 complete (2025-12-14)

**Key Implementation Files:**
```
lib/gemini/agent-config.ts     # System instruction & voice config
components/gemini/GeminiLive.tsx    # Main React component
components/gemini/AudioOrb3D.tsx    # 3D visualizer
public/audio-worklet-processor.js   # Audio capture worklet
```

**System Instruction Highlights:**
- Constrained to POS/business topics only
- Polite redirection for off-topic queries
- Voice-optimized responses (2-3 sentences)
- No competitor discussions

**Security Notes:**
- Currently uses `NEXT_PUBLIC_GEMINI_API_KEY` (demo only)
- Production requires backend WebSocket proxy
- No tenant context injection yet (Phase 2)

---

## 🔒 Security & Privacy

1.  **Tenant Isolation:** ALL tools must accept `tenantId` (injected from session, NOT from client body) and use it in Prisma `where` clauses.
2.  **Strict Tool Whitelisting:** `getToolsForAgent` must return strictly the minimum subset of tools required for that agent type. Over-exposure leads to security risks.
3.  **Read-Only Tools:** Most agents should only have Read access. Write access tools (e.g. "Create SOP") need explicit permission checks/confirmation.
4.  **PII Redaction:** System prompt should instruct AI not to reveal individual customer names unless necessary.
5.  **API Key Security:** Voice Agent currently exposes API key client-side. Production deployment MUST use a backend proxy to protect the key.

---

## 📊 Implementation Status Summary

| Agent | Status | Model | Interface |
|-------|--------|-------|-----------|
| BI Analytics | ✅ Complete | Gemini 1.5 Flash | HTTP Streaming |
| Voice Assistant | ✅ Phase 1 | Gemini 2.5 Flash | WebSocket (Gemini Live) |
| SOP Generator | ⏳ Planned | Gemini 1.5 Flash | HTTP (generateObject) |
| Predictive Inventory | ⏳ Planned | Gemini 1.5 Flash | HTTP + External Service |

**Last Updated:** 2025-12-14
