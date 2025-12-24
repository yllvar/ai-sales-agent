# AI SDK v5 Tool Schema Fix

**Date:** 2025-12-13 19:15 MYT  
**Status:** ✅ RESOLVED

---

## Critical Issue: Tool Schema Validation Error

### **Error Message:**
```
Unable to submit request because `getSalesSummary` functionDeclaration parameters schema should be of type OBJECT.
```

### **Root Cause:**
AI SDK v5 changed the tool definition API. The property name for tool parameters changed from `parameters` to `inputSchema`.

---

## The Problem

### V4 Tool Definition (OLD):
```typescript
import { tool } from 'ai';

export const salesTools = {
    getSalesSummary: tool({
        description: 'Get daily sales summary',
        parameters: z.object({  // ❌ Wrong property name in v5
            startDate: z.string(),
            endDate: z.string(),
        }),
        execute: async (args, context) => {
            // ...
        }
    } as any),  // ❌ Hiding type errors
};
```

### V5 Tool Definition (CORRECT):
```typescript
import { tool } from 'ai';

export const salesTools = {
    getSalesSummary: tool({
        description: 'Get daily sales summary',
        inputSchema: z.object({  // ✅ Correct property name
            startDate: z.string(),
            endDate: z.string(),
        }),
        execute: async (args, context) => {
            // ...
        }
    }),  // ✅ No type assertion needed
};
```

---

## Fixes Applied

### 1. **Renamed `parameters` to `inputSchema`**

Updated all tool files:
- ✅ `lib/ai/tools/sales.ts` - 3 tools fixed
- ✅ `lib/ai/tools/inventory.ts` - 2 tools fixed
- ✅ `lib/ai/tools/staff.ts` - 2 tools fixed
- ✅ `lib/ai/tools/ordering.ts` - 3 tools fixed
- ✅ `lib/ai/tools/weather.ts` - 1 tool fixed

### 2. **Removed Unsafe Type Assertions**

Removed all `as any` assertions that were hiding the type errors:
```diff
- } as any),
+ }),
```

---

## AI SDK v5 Tool API Reference

### Tool Definition Structure:
```typescript
type Tool<INPUT, OUTPUT> = {
    description?: string;
    inputSchema: FlexibleSchema<INPUT>;  // ✅ Use inputSchema, not parameters
    execute?: (input: INPUT, options: ToolCallOptions) => Promise<OUTPUT> | OUTPUT;
    outputSchema?: FlexibleSchema<OUTPUT>;
    providerOptions?: ProviderOptions;
};
```

### Key Changes from V4 to V5:
| Aspect | V4 | V5 |
|--------|----|----|
| **Parameter Schema** | `parameters` | `inputSchema` |
| **Execute Signature** | `(args, context)` | `(input, options)` |
| **Context Access** | `context.toolContext` | `options.experimental_context` |
| **Type Safety** | Often used `as any` | Proper type inference |

---

## Testing

After the fix, the tools should:
1. ✅ Pass Google Gemini API schema validation
2. ✅ Execute correctly with proper context injection
3. ✅ Return properly typed results

---

## Complete Migration Checklist

- [x] Frontend: Use `setMessages` instead of `reload`
- [x] Frontend: Pass `body` in `sendMessage()` options
- [x] Backend: Use `toUIMessageStreamResponse()` instead of `toDataStreamResponse()`
- [x] Tools: Rename `parameters` to `inputSchema`
- [x] Tools: Remove `as any` type assertions

---

## Files Modified

1. ✅ `app/(root)/agents/chat/[agentId]/page.tsx`
2. ✅ `app/api/chat/route.ts`
3. ✅ `lib/ai/tools/sales.ts`
4. ✅ `lib/ai/tools/inventory.ts`
5. ✅ `lib/ai/tools/staff.ts`
6. ✅ `lib/ai/tools/ordering.ts`
7. ✅ `lib/ai/tools/weather.ts`
8. ✅ `docs/ai/AI_SDK_V5_MIGRATION.md`
9. ✅ `docs/ai/AI_SDK_V5_FIXES.md`

---

*Fixed: 2025-12-13 19:15 MYT*
