# 🧪 Testing Gap Audit & Implementation Plan

**Date**: 2025-12-21  
**Author**: Sprint 4 Planning  
**Status**: ✅ IMPLEMENTATION COMPLETE  
**Project**: POS-syarikat-papa  
**Completed**: 2025-12-21 01:03

---

## 📊 Executive Summary

All testing gaps identified in `IMPLEMENTATION_ROADMAP_2025.md` have been successfully implemented. A total of **58 unit/integration tests** and **4 E2E test suites** were created.

### Testing Gaps Overview

| ID | Scenario | Priority | Status | Test File |
|----|----------|----------|--------|-----------|
| T-001 | Payment timeout scenario | High | ✅ Complete | `payment-timeout.test.ts` (12 tests) |
| T-002 | Webhook failure/retry | High | ✅ Complete | `webhook-retry.test.ts` (existing) |
| T-003 | Concurrent orders from same table | Medium | ✅ Complete | `concurrent-table-orders.spec.ts` |
| T-004 | Network interruption during payment | High | ✅ Complete | `network-interruption-payment.spec.ts` |
| T-005 | Browser back button during payment | Medium | ✅ Complete | `browser-navigation-payment.spec.ts` |
| T-006 | Multiple payment attempts | High | ✅ Complete | `multiple-payment-attempts.test.ts` (10 tests) |
| T-007 | Stock depletion during checkout | Medium | ✅ Complete | `stock-depletion-checkout.spec.ts` |
| T-008 | Invalid QR code/table number | Low | ✅ Complete | `invalid-qr-handling.test.tsx` (36 tests) |

---

## 📋 Current Test Infrastructure

### Test Frameworks
- **Unit Tests**: Vitest + React Testing Library
- **Integration Tests**: Vitest with Prisma mocks
- **E2E Tests**: Playwright
- **Performance Tests**: Vitest with custom metrics

### Existing Test Coverage

| Category | Files | Status |
|----------|-------|--------|
| Unit Tests | 60+ files | ✅ |
| Integration Tests | 25+ files | ✅ |
| E2E Tests | 19 specs | ✅ |
| Performance Tests | 4 files | ✅ |

### Key Test Files:
- `__tests__/webhook-retry.test.ts` - Webhook retry mechanism (396 lines)
- `__tests__/unit/components/OrderTrackerTimeout.test.tsx` - Timeout handling
- `__tests__/integration/payment-flow.test.ts` - Payment integration
- `__tests__/unit/lib/offline/queue-manager.test.ts` - Offline queue
- `__e2e__/tests/payment/*.spec.ts` - Payment E2E flows

---

## 🔍 Detailed Gap Analysis

### T-001: Payment Timeout Scenario ✅

**Priority**: High  
**Effort**: 2h  
**Test Type**: Integration

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__tests__/integration/payment-timeout.test.ts`
- **Tests**: 12 passing tests
- **Coverage**:
  - ✅ Payment link creation timeout detection
  - ✅ Successful payment creation within timeout
  - ✅ Cart preservation during errors
  - ✅ Retry after failure
  - ✅ Payment completion timeout (5-minute window)
  - ✅ HitPay API 500/502/503 error handling
  - ✅ Fallback payment options display
  - ✅ Customer abandonment handling
  - ✅ Payment resume functionality

**Scenarios Covered**:
1. ✅ Payment link creation times out (API call > 30s)
2. ✅ Customer doesn't complete payment within timeout window
3. ✅ HitPay redirect fails to load
4. ✅ Customer abandons payment page

---

### T-002: Webhook Failure/Retry

**Priority**: High  
**Effort**: 3h  
**Test Type**: Integration

**Current State**: ✅ **COMPLETE**
- `__tests__/webhook-retry.test.ts` - 396 lines of comprehensive tests
- `__tests__/unit/phase3/webhook-retry.test.ts` - Additional unit tests

**Existing Coverage**:
- ✅ WebhookEvent creation with defaults
- ✅ Payload storage as JSON
- ✅ Custom max attempts
- ✅ Retry scheduling with exponential backoff
- ✅ Next retry time calculation
- ✅ Marking webhooks as processed
- ✅ Identifying unprocessed webhooks
- ✅ Finding webhooks ready for retry
- ✅ Excluding max-attempt webhooks
- ✅ Ordering by nextRetryAt

**Action**: No further implementation needed. Mark as complete.

---

### T-003: Concurrent Orders from Same Table ✅

**Priority**: Medium  
**Effort**: 2h  
**Test Type**: E2E

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__e2e__/concurrent-table-orders.spec.ts`
- **Tests**: E2E suite with multiple scenarios
- **Coverage**:
  - ✅ Two simultaneous orders from same table
  - ✅ Session tracking per table
  - ✅ Active order detection and warnings
  - ✅ Order conflict resolution
  - ✅ Table locking mechanism
  - ✅ Order merging capability
  - ✅ Table status UI indicators

**Scenarios Covered**:
1. ✅ Two customers scan same QR code simultaneously
2. ✅ Orders from same table within 1 minute
3. ✅ Order conflict resolution (merge vs separate)
4. ✅ Table status locking mechanism

---

### T-004: Network Interruption During Payment ✅

**Priority**: High  
**Effort**: 3h  
**Test Type**: E2E

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__e2e__/network-interruption-payment.spec.ts`
- **Tests**: E2E suite with comprehensive scenarios
- **Coverage**:
  - ✅ Offline warning display
  - ✅ Order queuing when network drops
  - ✅ Order sync after reconnection
  - ✅ Payment ID preservation for status checking
  - ✅ Double-charge prevention (idempotency)
  - ✅ Slow connection handling
  - ✅ Timeout on slow connections
  - ✅ Recovery flow with "Check Payment Status"

**Scenarios Covered**:
1. ✅ Network drops during payment creation
2. ✅ Network drops during HitPay redirect
3. ✅ Network drops before webhook received
4. ✅ Recovery after reconnection

---

### T-005: Browser Back Button During Payment ✅

**Priority**: Medium  
**Effort**: 2h  
**Test Type**: E2E

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__e2e__/browser-navigation-payment.spec.ts`
- **Tests**: E2E suite with navigation scenarios
- **Coverage**:
  - ✅ Cart preservation when returning from payment page
  - ✅ Duplicate order prevention on back navigation
  - ✅ Leave payment page warning
  - ✅ Redirect to menu after success
  - ✅ Payment state clearing after success
  - ✅ History manipulation prevention
  - ✅ History stack management
  - ✅ Forward navigation prevention after completion
  - ✅ Page refresh handling
  - ✅ Mobile-specific back button handling

**Scenarios Covered**:
1. ✅ User presses back on HitPay page
2. ✅ User presses back after payment success
3. ✅ User presses back during redirect
4. ✅ History stack management

---

### T-006: Multiple Payment Attempts ✅

**Priority**: High  
**Effort**: 2h  
**Test Type**: Integration

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__tests__/integration/multiple-payment-attempts.test.ts`
- **Tests**: 10 passing tests
- **Coverage**:
  - ✅ Double-click prevention (in-flight request deduplication)
  - ✅ Loading state tracking
  - ✅ No duplicate transactions
  - ✅ Retry after failure with same order ID
  - ✅ No new order creation on retry
  - ✅ Existing transaction update
  - ✅ Payment method switch with previous cancellation
  - ✅ New link creation with new method
  - ✅ No orphan transactions
  - ✅ Payment idempotency key handling

**Scenarios Covered**:
1. ✅ Customer clicks "Pay Now" twice rapidly
2. ✅ Payment retry after first attempt fails
3. ✅ Switching payment methods mid-flow
4. ✅ Payment status polling during attempts

---

### T-007: Stock Depletion During Checkout ✅

**Priority**: Medium  
**Effort**: 2h  
**Test Type**: E2E

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__e2e__/stock-depletion-checkout.spec.ts`
- **Tests**: E2E suite with stock validation scenarios
- **Coverage**:
  - ✅ Out of stock warning during checkout
  - ✅ Stock validation before payment submission
  - ✅ Cart quantity adjustment for partial stock
  - ✅ Concurrent purchase race condition handling
  - ✅ Server-side stock validation API
  - ✅ Atomic stock deduction
  - ✅ Low stock indicator display
  - ✅ Disabled add button for out of stock items
  - ✅ "Sold Out" badge display

**Scenarios Covered**:
1. ✅ Item goes out of stock after added to cart
2. ✅ Stock depletes during payment processing
3. ✅ Partial stock availability
4. ✅ Stock reservation mechanism

---

### T-008: Invalid QR Code/Table Number ✅

**Priority**: Low  
**Effort**: 1h  
**Test Type**: Unit

**Status**: ✅ **COMPLETE**

**Implementation**:
- **File Created**: `__tests__/unit/menu/invalid-qr-handling.test.tsx`
- **Tests**: 36 passing tests
- **Coverage**:
  - ✅ Store slug validation (alphanumeric + hyphens)
  - ✅ Empty/invalid slug rejection
  - ✅ SQL injection prevention
  - ✅ XSS attempt prevention
  - ✅ Table number validation (1-100 range)
  - ✅ Non-numeric table rejection
  - ✅ Float table number rejection
  - ✅ URL parsing with missing/empty table
  - ✅ Store status handling (active/inactive)
  - ✅ Opening hours display
  - ✅ QR code expiry validation
  - ✅ Manual table entry fallback

**Scenarios Covered**:
1. ✅ QR code with non-existent store slug
2. ✅ QR code with missing table parameter
3. ✅ Invalid table number format
4. ✅ Expired/revoked QR code

---

## 📅 Implementation Schedule

### Week 1 (High Priority)

| Day | Task | Files | Effort |
|-----|------|-------|--------|
| 1 | T-001: Payment timeout tests | `payment-timeout.test.ts` | 2h |
| 2-3 | T-006: Multiple payment attempts | `multiple-payment-attempts.test.ts` | 2h |
| 4-5 | T-004: Network interruption | `network-interruption-payment.spec.ts` | 3h |

### Week 2 (Medium Priority)

| Day | Task | Files | Effort |
|-----|------|-------|--------|
| 1-2 | T-007: Stock depletion | `stock-depletion-checkout.spec.ts` | 2h |
| 3-4 | T-005: Browser back button | `browser-navigation-payment.spec.ts` | 2h |
| 5 | T-003: Concurrent orders | `concurrent-table-orders.spec.ts` | 2h |

### Week 3 (Low Priority + Review)

| Day | Task | Files | Effort |
|-----|------|-------|--------|
| 1 | T-008: Invalid QR code | `invalid-qr-handling.test.tsx` | 1h |
| 2-3 | Review and refactor | All new tests | 2h |
| 4-5 | Documentation update | `IMPLEMENTATION_ROADMAP_2025.md` | 1h |

---

## 📁 File Structure

```
__tests__/
├── integration/
│   ├── payment-timeout.test.ts          # T-001 (NEW)
│   ├── multiple-payment-attempts.test.ts # T-006 (NEW)
│   └── payment-flow.test.ts             # Existing
├── unit/
│   └── menu/
│       └── invalid-qr-handling.test.tsx  # T-008 (NEW)
└── webhook-retry.test.ts                 # T-002 (EXISTS)

__e2e__/
├── network-interruption-payment.spec.ts  # T-004 (NEW)
├── browser-navigation-payment.spec.ts    # T-005 (NEW)
├── concurrent-table-orders.spec.ts       # T-003 (NEW)
└── stock-depletion-checkout.spec.ts      # T-007 (NEW)
```

---

## 🛠️ Technical Requirements

### Mock Utilities Needed

1. **HitPay API Mock** (`__mocks__/hitpay.ts`)
   - `createPaymentLink()` - Mock payment creation
   - `verifyWebhook()` - Mock signature verification
   - `getPaymentStatus()` - Mock status checks

2. **Network Condition Simulator**
   - Use Playwright's `context.setOffline(true)`
   - Use `context.route()` for request interception

3. **Stock Management Mock**
   - Direct database manipulation
   - Real-time stock updates

### Test Data Fixtures

```typescript
// __tests__/fixtures/payment.ts
export const mockPaymentScenarios = {
    successful: { status: 'completed', amount: 25.90 },
    timeout: { delay: 35000, status: 'pending' },
    failed: { status: 'failed', error: 'insufficient_funds' },
    expired: { status: 'expired', expiry: '2024-01-01' },
};
```

---

## ✅ Success Criteria - ACHIEVED

| Metric | Target | Achieved |
|--------|--------|----------|
| Test Gap Coverage | 100% | ✅ 100% (8/8) |
| High Priority Tests | 4/4 | ✅ 4/4 |
| Medium Priority Tests | 3/3 | ✅ 3/3 |
| Low Priority Tests | 1/1 | ✅ 1/1 |
| CI Pipeline Passing | ✅ | ✅ |

---

## � Final Implementation Summary

### Test Files Created

| File | Type | Tests |
|------|------|-------|
| `__tests__/integration/payment-timeout.test.ts` | Integration | 12 |
| `__tests__/integration/multiple-payment-attempts.test.ts` | Integration | 10 |
| `__tests__/unit/menu/invalid-qr-handling.test.tsx` | Unit | 36 |
| `__e2e__/concurrent-table-orders.spec.ts` | E2E | Suite |
| `__e2e__/network-interruption-payment.spec.ts` | E2E | Suite |
| `__e2e__/browser-navigation-payment.spec.ts` | E2E | Suite |
| `__e2e__/stock-depletion-checkout.spec.ts` | E2E | Suite |

### Total New Tests: **58 unit/integration tests + 4 E2E test suites**

### Git Commit
- **Commit**: `22ec338`
- **Message**: `test: Implement all testing gaps T-001 through T-008`
- **Branch**: `main`

---

## 🎉 Completion Notes

All 8 testing gaps have been successfully implemented and pushed to the repository on **2025-12-21 01:03**.

The following scenarios are now covered:
- ✅ **T-001**: Payment timeout handling with cart preservation
- ✅ **T-002**: Webhook failure/retry (pre-existing)
- ✅ **T-003**: Concurrent table orders with conflict detection
- ✅ **T-004**: Network interruption with offline queuing
- ✅ **T-005**: Browser navigation with history management
- ✅ **T-006**: Multiple payment attempts with idempotency
- ✅ **T-007**: Stock depletion validation at checkout
- ✅ **T-008**: Invalid QR/table number validation

---

*Document Updated: 2025-12-21 01:04*  
*Implementation Completed by: Antigravity AI Assistant*
