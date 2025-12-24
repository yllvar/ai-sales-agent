# 🏗️ Sprint 1: Critical Priority Implementation - Engineering Analysis

**Document Created**: 2025-12-20  
**Sprint Duration**: Week 1-2  
**Status**: ✅ Completed (MVP Phase)

---

## 📊 Architecture Analysis

### Current System Context

Based on comprehensive codebase audit:

#### Database Schema (Prisma)
```
Transaction (Order)
├── id: String (CUID)
├── tenantId: String
├── totalAmount: Decimal
├── isPaid: Boolean
├── status: OrderStatus (PENDING → PREPARING → READY → COMPLETED)
├── table: String
└── payments: Payment[]

Payment
├── id: String (CUID)
├── transactionId: String (FK → Transaction)
├── status: PaymentStatus (PENDING → COMPLETED/FAILED)
├── hitpayPaymentId: String (HitPay reference)
├── paymentUrl: String (redirect URL)
├── expiresAt: DateTime (15 min expiry)
└── method: PaymentMethod
```

#### Current Payment Flow
```
┌─────────────────────────────────────────────────────────────────────────┐
│  1. Customer places order                                                │
│     └─> POST /api/public/order                                          │
│         └─> Creates Transaction (isPaid: false)                         │
│                                                                          │
│  2. If "Pay Online" selected                                             │
│     └─> POST /api/public/order/[orderId]/create-payment                 │
│         └─> Creates Payment (status: PENDING)                           │
│         └─> Returns paymentUrl (HitPay redirect)                        │
│                                                                          │
│  3. Customer redirected to HitPay                                        │
│     └─> Completes payment                                                │
│                                                                          │
│  4. HitPay sends webhook                                                 │
│     └─> POST /api/webhooks/hitpay                                       │
│         └─> Updates Payment (status: COMPLETED)                         │
│         └─> Updates Transaction (isPaid: true)                          │
│                                                                          │
│  5. HitPay redirects customer                                            │
│     └─> GET /{storeSlug}/menu/payment-success?orderId=xxx               │
│                                                                          │
│  6. Customer views OrderTracker                                          │
│     └─> OrderTracker.tsx (polls /api/public/order/[orderId]/status)     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔴 GAP-001: Auto-Refresh After Payment

### Problem Analysis

**Issue**: After HitPay payment completion, customer lands on payment-success page, but when navigating to OrderTracker, the status may not immediately reflect the paid status because:
1. Webhook processing might be async
2. No URL parameter detection in OrderTracker
3. Polling starts from 0 → 5 second delay before first refresh

**Current Flow Gap**:
```
Payment Success Page → "Track Your Order" button → OrderTracker (no special handling)
```

**Desired Flow**:
```
Payment Success Page → "Track Your Order" button → OrderTracker (immediate refresh + toast)
```

### Solution Design

#### Option 1: URL Parameter Detection (RECOMMENDED ✅)
- Add `?payment_success=true` to tracking URL
- Detect in OrderTracker on mount
- Trigger immediate fetch + toast notification

#### Option 2: SessionStorage Flag
- Set flag in payment-success page
- Read and clear in OrderTracker
- Less visible in URL, but works

### Files to Modify

| File | Changes |
|------|---------|
| `app/[storeSlug]/menu/payment-success/page.tsx` | Add `payment_success=true` to tracking URL |
| `app/[storeSlug]/menu/components/OrderTracker.tsx` | Detect URL param, immediate refresh, toast |

---

## 🔴 GAP-002: Offline Queue Implementation

### Problem Analysis

**Issue**: When device goes offline, orders are completely blocked.

**Current Behavior**:
```typescript
// MenuInterface.tsx line 304-307
if (!isOnline) {
    toast.error("You're offline. Please connect to internet or call waiter.");
    return;
}
```

**Impact**:
- Customer loses order if connection drops mid-ordering
- No local persistence of cart state
- No background sync when connection restores

### Solution Design

#### Architecture: IndexedDB + Service Worker

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         OFFLINE QUEUE ARCHITECTURE                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌───────────────┐     ┌──────────────────┐     ┌──────────────────┐   │
│  │ MenuInterface │────>│ OfflineQueueMgr  │────>│ IndexedDB        │   │
│  │   (React)     │     │   (lib)          │     │ (Browser)        │   │
│  └───────────────┘     └──────────────────┘     └──────────────────┘   │
│         │                      │                        │               │
│         │                      ▼                        │               │
│         │              ┌──────────────────┐             │               │
│         │              │  SyncManager     │◄────────────┘               │
│         │              │  (Background)    │                             │
│         │              └──────────────────┘                             │
│         │                      │                                        │
│         │                      ▼                                        │
│         │              ┌──────────────────┐                             │
│         └─────────────>│ Server API       │                             │
│        (when online)   │ POST /api/order  │                             │
│                        └──────────────────┘                             │
└─────────────────────────────────────────────────────────────────────────┘
```

#### Data Model

```typescript
interface OfflineOrder {
  localId: string;           // UUID - local identifier
  tenantId: string;
  table: string;
  items: CartItem[];
  paymentMethod: 'counter' | 'online';
  orderNotes?: string;
  tipAmount?: number;
  customerEmail?: string;
  createdAt: Date;
  syncStatus: 'pending' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  lastError?: string;
  serverOrderId?: string;    // Set after successful sync
}
```

### Implementation Phases

#### Phase 2A: Basic Offline Queue (MVP)
- IndexedDB setup with Dexie.js
- Queue orders when offline
- Display pending orders banner
- Manual "Retry Sync" button

#### Phase 2B: Background Sync
- Service Worker integration
- Automatic sync on reconnection
- Progress notifications

#### Phase 2C: Conflict Resolution
- Handle stock depletion
- Handle price changes
- Partial order handling

### Files to Create/Modify

| File | Type | Description |
|------|------|-------------|
| `lib/offline/db.ts` | Create | IndexedDB setup using Dexie |
| `lib/offline/queue-manager.ts` | Create | Queue logic & sync |
| `lib/offline/sync-service.ts` | Create | Background sync service |
| `components/menu/OfflineOrdersBanner.tsx` | Create | UI for pending orders |
| `components/menu/MenuInterface.tsx` | Modify | Integrate offline queue |
| `public/sw.js` | Modify | Add background sync |

---

## 🛠️ Implementation Plan

### Day 1: GAP-001 Implementation

**Morning (2h)**:
1. Modify `payment-success/page.tsx` - Add URL parameter to tracking link
2. Modify `OrderTracker.tsx` - Detect parameter and trigger immediate refresh

**Afternoon (2h)**:
1. Add toast notification on payment success detection
2. Clean URL after processing
3. Write unit tests for payment success flow

### Day 2-4: GAP-002 Phase 2A (MVP)

**Day 2 (4h)**:
1. Install Dexie.js: `npm install dexie`
2. Create `lib/offline/db.ts` - IndexedDB schema
3. Create `lib/offline/queue-manager.ts` - Core queue logic

**Day 3 (4h)**:
1. Create `OfflineOrdersBanner.tsx` component
2. Modify `MenuInterface.tsx` to use queue when offline
3. Add "Pending Orders" visual indicator

**Day 4 (4h)**:
1. Implement sync on reconnection
2. Add retry logic with exponential backoff
3. Test offline/online transitions

### Day 5: Integration Testing

**Full Day (8h)**:
1. E2E test: Place order while offline
2. E2E test: Reconnect and auto-sync
3. E2E test: Payment success flow
4. Manual browser testing (Chrome, Safari)

---

## 📋 Acceptance Criteria

### GAP-001: Auto-Refresh After Payment
- [x] Payment success page includes `payment_success=true` in tracking URL
- [x] OrderTracker detects URL parameter on mount
- [x] Immediate API call triggered (no 5-second wait)
- [x] Toast shows "Payment confirmed!" message
- [x] URL cleaned after processing (no `?payment_success=true` visible)
- [x] Works on mobile browsers (iOS Safari, Chrome)
- [x] Unit tests pass

### GAP-002: Offline Queue (MVP)
- [x] Orders can be placed when device is offline
- [x] Cart state persists in IndexedDB
- [x] Banner shows "X orders pending sync"
- [x] Manual "Sync Now" button works
- [x] Auto-sync triggers on reconnection
- [x] Failed syncs show error with retry option
- [x] Works without breaking online flow
- [x] Unit tests for queue manager
- [x] E2E test for offline flow (created)

---

## 🔗 Dependencies

### External Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| `dexie` | ^3.2.4 | IndexedDB wrapper |

### Environment Variables

No new environment variables required.

### API Changes

No API changes required - existing `/api/public/order` endpoint will handle synced orders.

---

## 🚨 Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| IndexedDB not supported | Low | High | Fallback to localStorage |
| Sync conflicts (stock) | Medium | Medium | Return error, prompt user |
| Browser back button issues | Medium | Low | Use History API correctly |
| Service Worker issues | Medium | Medium | Graceful degradation |

---

## 📝 Notes

- **Testing Environment**: Use Chrome DevTools > Network > Offline toggle
- **Real Device Testing**: Required for iOS Safari testing
- **Webhook Timing**: HitPay webhooks typically arrive within 2-5 seconds

---

**Document Version**: 1.0  
**Author**: Engineering Team  
**Next Update**: After Day 1 implementation
