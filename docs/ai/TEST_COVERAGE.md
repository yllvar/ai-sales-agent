# AI Unit Tests Coverage

## Phase 1 & 2: Core Logic
- **`__tests__/unit/lib/ai/tools/sales.test.ts`**: 4 tests
    - Verifies `getSalesSummary` and `getTopSellingItems`.
    - Ensures `tenantId` is strictly required (throws Unauthorized if missing).
    - Checks return structure.

- **`__tests__/unit/lib/ai/tools/inventory.test.ts`**: 4 tests
    - Verifies `getStockLevel` filtering by product name and category.
    - Verifies `getRestockRecommendations` logic.
    - Confirms proper `tenantId` passing to mock DB queries.
    - Validates "LOW" vs "OK" status logic.

- **`__tests__/unit/lib/ai/agent-factory.test.ts`**: 4 tests
    - `buildSystemPrompt`: Verifies context injection (Tenant Name, Currency, Security Instructions).
    - `getWhitelistedTools`: Verifies correct tools are returned per agent type.
    - **Security Wrapper**: Explicitly verifies that the `tenantId` is securely injected into the tool execution context by the factory wrapper.

- **`__tests__/unit/lib/ai/tools/staff.test.ts`**: 3 tests
    - Verifies `getStaffList` (filtering by role/name, mapping status).
    - Verifies `getStaffActivity` (retrieves/formats audit logs).
    - Confirms `tenantId` strict isolation.

- **`__tests__/unit/api/chat-e2e.test.ts`**: 3 tests
    - **Full E2E Security Verification:** confirms that `api/chat` correctly authenticates users.
    - **Context Injection:** Verifies that prompts contain the secure `tenantId`.
    - **Tool Whitelisting:** Proves that `SOP_GENERATOR` gets staff tools, while others don't (verifies strict scoping).

## Phase 4: Voice Agent Component
- **`__tests__/unit/components/agents/VoiceAgentPage.test.tsx`**: 3 tests
    - Verifies initial "Disconnected" state.
    - Simulates WebSocket connection flow.
    - Verifies "Connected" state update.
    - Simulates incoming socket messages and validates Transcript updates.

## Execution
Run all AI tests:
```bash
npm test -- sales.test.ts agent-factory.test.ts VoiceAgentPage.test.tsx
```
