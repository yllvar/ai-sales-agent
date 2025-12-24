# Voice Ordering Agent Test Suite

**Last Updated:** 2025-12-18  
**Total Tests:** 202+ tests across 12 test files  
**Status:** ✅ All Passing

---

## 📊 Test Summary

| Category | Test File | Tests | Status |
|----------|-----------|-------|--------|
| **Unit Tests** | | | |
| Voice Tools | `unit/lib/gemini/voice-tools.test.ts` | 18 | ✅ |
| Order Session | `unit/lib/gemini/order-session.test.ts` | 31 | ✅ |
| Session Timeout | `unit/lib/gemini/order-session-timeout.test.ts` | 24 | ✅ |
| Voice Profiles | `unit/lib/gemini/voice-profiles.test.ts` | 29 | ✅ |
| Audio Feedback | `unit/lib/audio-feedback.test.ts` | 16 | ✅ |
| **Component Tests** | | | |
| Timeout Indicator | `components/gemini/TimeoutIndicator.test.tsx` | 22 | ✅ |
| Audio Orb 3D | `unit/components/gemini/audio-orb-3d.test.tsx` | 8 | ✅ |
| GeminiLive | `unit/components/gemini/gemini-live.test.tsx` | 7 | ✅ |
| **Integration Tests** | | | |
| Voice Menu API | `integration/api/voice/menu.test.ts` | 7 | ✅ |
| Place Order API | `integration/api/voice/place-order.test.ts` | 12 | ✅ |
| Voice Ordering Flow | `integration/voice-ordering-flow.test.ts` | 11 | ✅ |
| **E2E Tests** | | | |
| Voice Ordering E2E | `e2e/voice-ordering.spec.ts` | ~15 | ⏸️ CI-skipped |

---

## 🧪 Running Tests

### Run All Voice Tests
```bash
npm test -- --run __tests__/unit/lib/gemini __tests__/unit/lib/audio-feedback.test.ts __tests__/components/gemini __tests__/integration/voice-ordering-flow.test.ts __tests__/integration/api/voice
```

### Run Specific Test Files
```bash
# Unit tests for voice tools
npm test -- --run __tests__/unit/lib/gemini/voice-tools.test.ts

# Timeout management tests
npm test -- --run __tests__/unit/lib/gemini/order-session-timeout.test.ts

# Component tests
npm test -- --run __tests__/components/gemini/TimeoutIndicator.test.tsx

# Integration tests
npm test -- --run __tests__/integration/voice-ordering-flow.test.ts

# API tests
npm test -- --run __tests__/integration/api/voice
```

### Run E2E Tests (locally)
```bash
npx playwright test __tests__/e2e/voice-ordering.spec.ts
```

---

## 📁 Test File Descriptions

### Unit Tests

#### `voice-tools.test.ts`
- `findMenuItemByName` - Fuzzy menu item matching
- `calculateOrderTotal` - Order total calculations
- `formatOrderSummary` - Summary formatting
- `createVoiceOrderingSystemInstruction` - System prompt generation
- `VOICE_TOOL_DECLARATIONS` - Tool definitions validation
- `INITIAL_ORDER_STATE` - Initial state structure

#### `order-session.test.ts`
- State machine transitions (IDLE → LISTENING → CONFIRMING → FINALIZED)
- Item management (add, remove, change quantity)
- Correction tracking and visual fallback
- Session lifecycle (start, reset, cancel, finalize)
- Subscription/unsubscription

#### `order-session-timeout.test.ts`
- Prompt timeout callbacks
- Cancel timeout callbacks
- Activity reset on user interaction
- Timeout progress tracking
- Auto-fallback on timeout
- State-specific timeout configurations

#### `voice-profiles.test.ts`
- Voice profile selection
- Language-specific prompts
- Personality configurations

#### `audio-feedback.test.ts`
- Feedback type exports
- Function execution without errors
- AudioContext integration

### Component Tests

#### `TimeoutIndicator.test.tsx`
- Rendering based on active/inactive state
- Color transitions (green → yellow → red)
- Progress display and calculations
- Warning message display
- Custom threshold support

### Integration Tests

#### `menu.test.ts`
- Authentication checks
- Tenant context validation
- Menu item formatting
- Stats calculation
- Category grouping

#### `place-order.test.ts`
- Order validation
- Stock checking
- Transaction creation
- Stock decrement
- Audit logging

#### `voice-ordering-flow.test.ts`
- End-to-end session flow
- API payload preparation
- Visual fallback integration
- State subscription

### E2E Tests

#### `voice-ordering.spec.ts`
- Full user journey (skipped in CI)
- Visual element verification
- Error handling
- Accessibility checks

---

## 🎯 Coverage Areas

### State Machine States
- [x] IDLE
- [x] LISTENING
- [x] CONFIRMING
- [x] CORRECTING
- [x] VISUAL_FALLBACK
- [x] PROCESSING
- [x] FINALIZED
- [x] CANCELLED

### Order Operations
- [x] Add item
- [x] Remove item
- [x] Change quantity
- [x] Clear order
- [x] Request summary
- [x] Finalize order
- [x] Cancel order

### Timeout Handling
- [x] Prompt delays (LISTENING: 10s, CONFIRMING: 15s)
- [x] Cancel delays (LISTENING: 60s, CONFIRMING: 45s)
- [x] Progress tracking (0-100%)
- [x] Activity reset on interaction
- [x] Auto visual fallback on timeout

### API Endpoints
- [x] GET /api/voice/menu
- [x] POST /api/voice/place-order
- [x] GET /api/voice/place-order (order status)

---

## 🔧 Test Utilities

### Mocking Patterns

```typescript
// Mock AudioContext
vi.stubGlobal('AudioContext', MockAudioContext);

// Mock fetch
global.fetch = vi.fn();

// Mock session
vi.mock('next-auth', () => ({
    getServerSession: vi.fn()
}));
```

### Timer Testing

```typescript
vi.useFakeTimers();
// ... test code ...
vi.advanceTimersByTime(10000); // Advance 10 seconds
vi.useRealTimers();
```

---

## 📝 Notes

1. **E2E Tests**: Skipped in CI due to WebRTC/Audio requirements
2. **Path Aliases**: Tests use `@/` aliases configured in vitest.config.ts
3. **Test Isolation**: Each test file resets session manager state
4. **Fake Timers**: Used for timeout-related tests
