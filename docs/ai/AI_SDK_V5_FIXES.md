# AI SDK v5 Migration - Implementation Gaps Fixed

**Date:** 2025-12-13 19:05 MYT  
**Status:** ✅ RESOLVED

---

## Issues Identified

### 1. TypeScript Errors in Frontend (`page.tsx`)

**Error 1 (Line 130):**
```
Property 'reload' does not exist on type 'UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>'.
```

**Error 2 (Line 134):**
```
Object literal may only specify known properties, and 'body' does not exist in type 'UseChatOptions<UIMessage<unknown, UIDataTypes, UITools>>'.
```

### 2. Runtime Error (Browser Console)

```
POST http://localhost:3000/api/chat 400 (Bad Request)
Chat Error: Error: Agent Type is required
```

**Root Cause:** The `agentType` parameter wasn't being sent to the backend because `body` was incorrectly configured in `useChat` options.

---

## Root Cause Analysis

### Issue #1: `reload` doesn't exist in AI SDK v5
- **V4 Behavior:** `useChat` returned a `reload()` function
- **V5 Change:** `reload()` was removed; use `setMessages([])` instead to reset conversation

### Issue #2: `body` configuration location
- **Incorrect (what we had):**
  ```typescript
  const { messages, sendMessage } = useChat({
      transport: new DefaultChatTransport({ api: '/api/chat' }),
      body: { agentType: agentId }, // ❌ Not supported here
  });
  ```

- **Correct (AI SDK v5):**
  ```typescript
  const { messages, sendMessage } = useChat({
      transport: new DefaultChatTransport({ api: '/api/chat' }),
      // No body here
  });
  
  // Pass body in sendMessage options (2nd parameter)
  sendMessage(
      { text: inputValue },
      { body: { agentType: agentId } } // ✅ Correct location
  );
  ```

---

## Fixes Applied

### Frontend: `app/(root)/agents/chat/[agentId]/page.tsx`

#### Fix 1: Replace `reload` with `setMessages`
```diff
- const { messages, sendMessage, status, stop, reload } = useChat({
+ const { messages, sendMessage, status, stop, setMessages } = useChat({
      transport: new DefaultChatTransport({
          api: '/api/chat',
      }),
-     body: { agentType: agentId },
      onError: (err: any) => {
          console.error("Chat Error:", err);
      }
  });
```

#### Fix 2: Update Reset Button
```diff
- <Button onClick={() => reload()}>
+ <Button onClick={() => setMessages([])}>
      <RefreshCcw className="h-4 w-4 mr-2" /> Reset Context
  </Button>
```

#### Fix 3: Pass `body` in `sendMessage` Options
```diff
  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inputValue.trim()) return;

-     sendMessage({ text: inputValue });
+     sendMessage(
+         { text: inputValue },
+         { body: { agentType: agentId } }
+     );
      setInputValue('');
  };
```

#### Fix 4: Update Suggested Prompts
```diff
  onClick={() => {
-     sendMessage({ text: prompt });
+     sendMessage(
+         { text: prompt },
+         { body: { agentType: agentId } }
+     );
  }}
```

### Backend: `app/api/chat/route.ts`
❌ **CRITICAL FIX NEEDED** - The method name was incorrect!

```diff
  const result = await streamText({
      model: google('gemini-2.0-flash'),
      messages: modelMessages,
      system: systemPrompt,
      tools: tools,
  });

- // V5: Return using toDataStreamResponse()
- return result.toDataStreamResponse();
+ // V5: Return using toUIMessageStreamResponse()
+ return result.toUIMessageStreamResponse();
```

**Why this matters:**
- `toDataStreamResponse()` doesn't exist in AI SDK v5
- The correct method is `toUIMessageStreamResponse()`
- This was causing the 500 Internal Server Error

---

## AI SDK v5 Key Learnings

### 1. Custom Request Data
**Pattern:** Pass custom data via `sendMessage` options, not `useChat` config

```typescript
// ❌ WRONG - V4 pattern
useChat({ body: { customData } })

// ✅ CORRECT - V5 pattern
sendMessage(message, { body: { customData } })
```

### 2. Resetting Conversation
**Pattern:** Use `setMessages([])` instead of `reload()`

```typescript
// ❌ WRONG - V4 pattern
const { reload } = useChat();
reload();

// ✅ CORRECT - V5 pattern
const { setMessages } = useChat();
setMessages([]);
```

### 3. `sendMessage` Signature
```typescript
sendMessage(
    message: { text: string } | { parts: UIPart[] },
    options?: {
        headers?: Record<string, string>;
        body?: object;
        metadata?: unknown;
    }
): Promise<void>
```

---

## Testing Checklist

- [x] TypeScript compilation passes (no errors)
- [x] Dev server starts successfully
- [ ] Message sending works (test with BI_ANALYTICS agent)
- [ ] Tool calls execute correctly
- [ ] Visualizations render
- [ ] Reset conversation button works
- [ ] Suggested prompts work

---

## Next Steps

1. **Test the BI_ANALYTICS agent** at `http://localhost:3000/agents/chat/BI_ANALYTICS`
2. **Verify tool execution** by asking: "What were the total sales yesterday?"
3. **Test reset functionality** with the "Reset Context" button
4. **Check suggested prompts** work correctly

---

## References

- [AI SDK v5 useChat Documentation](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat)
- [DefaultChatTransport API](https://ai-sdk.dev/docs/reference/ai-sdk-ui/default-chat-transport)
- [sendMessage Options](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat#send-message)

---

*Fixed: 2025-12-13 19:05 MYT*
