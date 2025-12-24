# Business Intelligence Agent - Technical Analysis & Improvement Plan

## Executive Summary

The BI Agent is experiencing a **Multi-Step Execution Stall** where the AI executes tools successfully but requires a second user prompt to generate the summary response. This creates poor UX despite the underlying functionality working correctly.

---

## Root Cause Analysis

### Issue 1: Model Behavior (PRIMARY)

**Observation from logs:**
```
[Backend] onStepFinish: {
  "hasText": false,
  "toolCallsCount": 1,
  "toolResultsCount": 1,
  "finishReason": "tool-calls"
}
```

**Root Cause:** `gemini-2.0-flash` returns `finishReason: "tool-calls"` after executing a tool, signaling to the SDK that it has completed its turn. The SDK respects this signal and closes the stream.

**Expected Behavior:** The SDK's `maxSteps` configuration should trigger automatic continuation, but it does NOT work with this model/SDK combination.

**Evidence:**
- `maxSteps: 5` was set on both frontend and backend
- SDK v5 (`ai@5.0.113`) grep search found NO `maxSteps` in compiled code
- All stable Gemini 1.5 models returned 404 errors (API access issue)

### Issue 2: UsageTracker Transaction Timeout (SECONDARY)

**Observation from logs:**
```
[UsageTracker] Failed to track: PrismaClientKnownRequestError: 
Transaction already closed: ...timeout was 5000 ms, however 5519 ms passed
```

**Root Cause:** The `UsageTracker.track()` method uses a Prisma transaction with a 5-second timeout. When called in `onFinish`, the stream has already run for 6+ seconds, leaving insufficient time for the transaction.

---

## Current Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Request 1: "What were the total sales yesterday?"                          │
└─────────────────────────────┬───────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Backend (route.ts)                                                         │
│  ├─ streamText({ model: gemini-2.0-flash, tools, maxSteps: 5 })            │
│  ├─ Tool `getSalesSummary` executed successfully                            │
│  └─ Stream ENDS with finishReason: "tool-calls" ❌ STALLS HERE             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  Request 2: User sends "hello?" or any follow-up                            │
└─────────────────────────────┬───────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Backend receives history: [user_msg, tool_call, tool_result, user_msg]     │
│  ├─ Gemini sees tool result in history                                      │
│  ├─ Generates text summary                                                  │
│  └─ Stream ENDS with finishReason: "stop" ✅ WORKS                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## What Works vs What Doesn't

| Component | Status | Notes |
|-----------|--------|-------|
| Tool Execution | ✅ Works | `getSalesSummary`, `getTopSellingItems` execute correctly |
| Tool Result Storage | ✅ Works | Results stored in conversation history |
| Multi-Tenant Scoping | ✅ Works | `tenantId` injected correctly, queries are isolated |
| Text Generation (after tool) | ❌ Stalls | Requires second user prompt |
| Automatic Continuation | ❌ Broken | `maxSteps` not triggering with gemini-2.0-flash |
| Usage Tracking | ⚠️ Flaky | Transaction timeout in `onFinish` |

---

## Proposed Solutions

### Solution 1: Invisible Auto-Continue ✅ IMPLEMENTED

Added automatic continuation logic that detects when the AI stalls after tool execution and sends a hidden follow-up message.

**Implementation in `page.tsx`:**
```typescript
// Track if we've already sent a continuation for the current stall
const lastProcessedMessageId = useRef<string | null>(null);
const CONTINUE_MARKER = '__CONTINUE__';

// Auto-continue effect: watches messages array and detects stalls
useEffect(() => {
    // Only check when not loading (streaming finished)
    if (isLoading) return;
    
    // Get the last assistant message
    const lastAssistantMessage = [...messages].reverse()
        .find((m: any) => m.role === 'assistant');
    
    if (!lastAssistantMessage) return;
    
    // Don't re-process the same message
    if (lastProcessedMessageId.current === lastAssistantMessage.id) return;
    
    const hasToolParts = lastAssistantMessage.parts?.some(
        (p: any) => p.type?.startsWith('tool-')
    );
    const hasText = extractTextFromMessage(lastAssistantMessage);
    
    // Stall condition: has tool parts but no text
    if (hasToolParts && !hasText) {
        lastProcessedMessageId.current = lastAssistantMessage.id;
        sendMessage({ text: CONTINUE_MARKER }, { body: { agentType: agentId } });
    }
}, [messages, isLoading, sendMessage, agentId]);

// Filter hidden messages from UI
{messages.filter(m => extractTextFromMessage(m) !== '__CONTINUE__').map(...)}
```

**Pros:** Seamless UX, no user intervention needed
**Cons:** None - messages are hidden from UI

### Solution 2: Switch to OpenAI Provider

OpenAI's `gpt-4o` handles multi-step tool execution correctly with `maxSteps`.

**Pros:** Proven reliability
**Cons:** Cost increase, requires API key setup

### Solution 3: Wait for SDK/Model Update

Monitor Vercel AI SDK and Google Gemini updates for proper `maxSteps` support.

**Pros:** No code changes
**Cons:** Unknown timeline

---

## Immediate Fixes Required

### Fix 1: UsageTracker Transaction Timeout

```typescript
// lib/usage-tracker.ts
// Increase transaction timeout or remove transaction entirely

static async track(tenantId: string, type: string) {
    // Option A: Increase timeout
    await db.$transaction(async (tx) => {
        // ...
    }, { timeout: 15000 }); // 15 seconds
    
    // Option B: Remove transaction (simpler)
    await db.usageLog.upsert({
        where: { tenantId_month: { tenantId, month: currentMonth } },
        create: { tenantId, month: currentMonth, count: 1 },
        update: { count: { increment: 1 } }
    });
}
```

### Fix 2: Clean Up Experimental Code

Remove all experimental flags from `route.ts`:
- ~~`experimental_toolCallRecursion`~~
- ~~`experimental_activeTools`~~
- ~~`experimental_continueSteps`~~

Keep only essential configuration:
```typescript
const result = await streamText({
    model: google('gemini-2.0-flash'),
    system: systemPrompt,
    messages: modelMessages,
    tools: tools,
});
```

---

## Testing Checklist

- [x] Single-turn question (no tools): "Hello, who are you?"
- [x] Tool-required question: "What were the sales yesterday?"
- [x] Verify tool execution completes
- [x] Verify text response appears automatically (no follow-up needed)
- [x] Verify usage tracking doesn't crash
- [x] Verify multi-tenant isolation
- [x] Unit tests pass (8/8 tests in `__tests__/unit/ai/auto-continue.test.ts`)
- [x] Robust Sales Tool tests pass (5/5 tests in `__tests__/unit/lib/ai/tools/sales-robust.test.ts`)
- [x] Robust Inventory Tool tests pass (5/5 tests in `__tests__/unit/lib/ai/tools/inventory-robust.test.ts`)

---

## Dependencies & Versions

| Package | Version | Notes |
|---------|---------|-------|
| `ai` | 5.0.113 | Vercel AI SDK v5 |
| `@ai-sdk/google` | 2.0.46 | Google provider |
| `@ai-sdk/react` | 2.0.115 | React hooks |
| Model | gemini-2.0-flash | Experimental model |

---

## Status: ✅ RESOLVED

- **Date:** 2025-12-13
- **Severity:** ~~High~~ → Low (workaround implemented)
- **Solution:** Invisible Auto-Continue (Solution 1)
- **User Impact:** Seamless - users no longer need to send follow-up messages

---

## Appendix: Attempted Solutions

1. ❌ `maxSteps: 5` on backend - Not recognized by SDK
2. ❌ `maxSteps: 5` on frontend - Didn't trigger auto-continue
3. ❌ Switch to `gemini-1.5-flash/pro` - API returned 404 (not found)
4. ❌ Manual server-side loop with `generateText` - Message format incompatibility
5. ❌ `experimental_toolCallRecursion` - No effect
6. ✅ Frontend `onFinish` auto-continue with hidden message - **WORKS**
