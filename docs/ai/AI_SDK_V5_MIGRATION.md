# AI SDK v5 Migration - Implementation Plan

**Date:** 2025-12-13  
**Status:** Ready for Implementation  
**Node Version Required:** 20+ (currently on 18.20.2)

---

## 1. Prerequisites

### Node Version Upgrade
**Current:** Node v18.20.2  
**Required:** Node v20+  
**Action:** Upgrade Node.js before proceeding

```bash
# Check current version
node --version  # Should show v18.20.2

# Upgrade to Node 20 (using nvm if available)
nvm install 20
nvm use 20
nvm alias default 20

# Verify
node --version  # Should show v20.x.x
```

---

## 2. Key Changes in AI SDK v5

### Frontend (useChat Hook)

**V4 Approach (OLD):**
```typescript
const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat',
    body: { agentType: 'BI_ANALYTICS' }
});
```

**V5 Approach (NEW):**
```typescript
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';

const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({ 
        api: '/api/chat',
    }),
    body: { agentType: 'BI_ANALYTICS' }, // Still supported
});
```

### Backend (API Route)

**V4 Approach (OLD):**
```typescript
const result = await streamText({
    model: google('gemini-2.0-flash'),
    messages: messages, // Direct array
});
return result.toTextStreamResponse();
```

**V5 Approach (NEW):**
```typescript
import { streamText, convertToModelMessages, UIMessage } from 'ai';

const { messages }: { messages: UIMessage[] } = await req.json();
const modelMessages = convertToModelMessages(messages);

const result = await streamText({
    model: google('gemini-2.0-flash'),
    messages: modelMessages,
});
return result.toUIMessageStreamResponse();
```

---

## 3. Implementation Steps

### Step 1: Update Backend API Route
**File:** `app/api/chat/route.ts`

**Changes:**
1. Import `UIMessage` and `convertToModelMessages` from 'ai'
2. Type the incoming messages as `UIMessage[]`
3. Convert messages using `convertToModelMessages()`
4. Change response method to `toDataStreamResponse()`

### Step 2: Update Frontend Chat Component
**File:** `app/(root)/agents/chat/[agentId]/page.tsx`

**Changes:**
1. Import `DefaultChatTransport` from 'ai'
2. Replace `useChat` configuration with transport
3. Replace `input`/`handleInputChange`/`handleSubmit` with `sendMessage`
4. Replace `isLoading` with `status` checks
5. Update message rendering to handle `UIMessage` format with `parts`

### Step 3: Update Message Rendering
**Changes:**
1. Access message content via `message.parts` array
2. Handle different part types (text, tool-call, tool-result)
3. Maintain compatibility with existing ToolRenderer

---

## 4. Code Changes Required

### Backend: `app/api/chat/route.ts`

```typescript
import { streamText, convertToModelMessages, UIMessage } from 'ai';

export async function POST(req: Request) {
    // ... existing auth and setup ...
    
    // V5: Type messages as UIMessage[]
    const { messages, agentType }: { 
        messages: UIMessage[]; 
        agentType: string 
    } = await req.json();
    
    // V5: Convert to model format
    const modelMessages = convertToModelMessages(messages);
    
    const result = await streamText({
        model: google('gemini-2.0-flash'),
        messages: modelMessages,
        system: systemPrompt,
        tools: whitelistedTools,
    });
    
    // V5: Use toUIMessageStreamResponse
    return result.toUIMessageStreamResponse();
}
```

### Frontend: `app/(root)/agents/chat/[agentId]/page.tsx`

```typescript
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';

export default function AgentChatPage() {
    // V5: Use setMessages instead of reload
    const { messages, sendMessage, status, stop, setMessages } = useChat({
        transport: new DefaultChatTransport({ 
            api: '/api/chat',
        }),
        onError: (err: any) => {
            console.error("Chat Error:", err);
        }
    });
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim()) return;
        
        // V5: Pass custom body data as second parameter (options)
        sendMessage(
            { text: inputValue },
            { body: { agentType: agentId } }
        );
        setInputValue('');
    };
    
    const isLoading = status === 'submitted' || status === 'streaming';
    
    // Reset conversation
    const resetChat = () => setMessages([]);
    
    // Render messages
    {messages.map((m) => (
        <div key={m.id}>
            {m.parts.map((part, i) => {
                if (part.type === 'text') {
                    return <p key={i}>{part.text}</p>;
                }
                // Handle other part types
            })}
        </div>
    ))}
}
```

---

## 5. Testing Checklist

- [ ] Node version upgraded to 20+
- [ ] Backend compiles without errors
- [ ] Frontend compiles without errors
- [ ] Message sending works
- [ ] Message rendering works
- [ ] Tool calls display correctly
- [ ] Visualizations render
- [ ] SOP export works
- [ ] Loading states work

---

## 6. Rollback Plan

If migration fails:
1. Revert `app/api/chat/route.ts` to previous version
2. Revert `app/(root)/agents/chat/[agentId]/page.tsx` to previous version
3. Clear `.next` cache: `rm -rf .next`
4. Restart dev server

---

*Created: 2025-12-13 18:45 MYT*
