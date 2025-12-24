# 📋 SyncPOS Implementation Master Plan

**Document Version:** 1.0  
**Created:** 2025-12-16  
**Last Updated:** 2025-12-16  
**Status:** 🛑 SUPERSEDED (See `docs/PROJECT_HISTORY.md` for actual implementation)
**Note:** This plan is outdated. Sprint 4 evolved into "Intelligent Operations" (AI Agents) instead of the originally planned "Phase 5 Features".

---

## 📖 Executive Summary

This document provides a comprehensive, safe, and contextual implementation plan for all incomplete features in SyncPOS. Each implementation follows the established codebase architecture patterns, includes testing strategies, and defines rollback procedures.

### Guiding Principles

1. **Existing Pattern Compliance**: All implementations follow established patterns in the codebase
2. **Incremental Delivery**: Features are broken into atomic, deployable units
3. **Safety First**: Each change includes validation, testing, and rollback strategies
4. **Tenant Isolation**: All database operations include `tenantId` filters
5. **Type Safety**: Full TypeScript types with strict validation using Zod

---

## 🏗️ Codebase Architecture Reference

### Directory Structure Patterns

```
/app
├── (root)/           # Authenticated routes (use getServerSession)
│   └── [feature]/    # Feature pages
├── api/              # API routes (Route Handlers)
│   ├── public/       # Unauthenticated endpoints
│   └── [feature]/    # Feature APIs
├── [storeSlug]/      # Public tenant-specific routes
│   └── menu/         # Digital menu pages

/components
├── [feature]/        # Feature-specific components
├── ui/               # Shadcn UI primitives
└── receipts/         # Receipt templates

/lib
├── prisma.ts         # Singleton PrismaClient
├── logger.ts         # Sentry-based logging (USE THIS, not console.log)
├── validation.ts     # Zod schemas
├── [feature].ts      # Feature utilities

/hooks
├── use[Feature].ts   # Custom React hooks
```

### Key Patterns to Follow

| Pattern | Location | Description |
|---------|----------|-------------|
| **Prisma Singleton** | `lib/prisma.ts` | Import as `import prisma from '@/lib/prisma'` |
| **Structured Logging** | `lib/logger.ts` | Use `createRouteLogger()` for API routes |
| **API Error Handling** | `lib/api-error.ts` | Return consistent error responses |
| **Zod Validation** | `lib/validation.ts` | Validate all API inputs |
| **Tenant Isolation** | ALL queries | Always include `tenantId` in WHERE clauses |
| **Auth Check** | `lib/auth.ts` | Use `getServerSession(authOptions)` |
| **Analytics** | `lib/analytics.ts` | Track user events with `analytics.track()` |

---

## 🔴 SPRINT 1: Critical Priority (Week 1)

**Estimated Effort:** 8-10 hours  
**Goal:** Fix production blockers and logging issues

---

### 1.1 Replace Console.log with Logger

**Priority:** 🔴 CRITICAL  
**Effort:** 1 hour  
**Risk:** Low  

#### Problem
Production code contains `console.log` statements that should use the centralized logger.

#### Files to Modify

| File | Action |
|------|--------|
| `app/api/webhooks/hitpay/route.ts` | Replace 6 console.log with logger |
| `app/api/webhooks/retry/route.ts` | Replace 4 console.log with logger |

#### Implementation Pattern

```typescript
// BEFORE (Current)
console.log('[HitPay Webhook] Order marked as paid:', order.id);

// AFTER (Correct)
import { createRouteLogger } from '@/lib/logger';
const routeLogger = createRouteLogger('/api/webhooks/hitpay');

routeLogger.info('Order marked as paid', { orderId: order.id });
```

#### Implementation Steps

1. [ ] Import logger: `import { createRouteLogger } from '@/lib/logger'`
2. [ ] Create route-specific logger: `const routeLogger = createRouteLogger('/api/webhooks/hitpay')`
3. [ ] Replace each `console.log` with `routeLogger.info()`
4. [ ] Replace each `console.error` with `routeLogger.error()`
5. [ ] Run `npm run lint` to verify no console.log warnings
6. [ ] Run `npm run build` to ensure no TypeScript errors

#### Validation Checklist
- [ ] No `console.log` in production API routes
- [ ] Logs appear in Sentry breadcrumbs (verify in dashboard)
- [ ] Build passes without warnings

#### Rollback
Revert to previous commit if logger causes issues. Console.log is not breaking.

---

### 1.2 Implement Receipt Printing

**Priority:** 🔴 CRITICAL  
**Effort:** 2-3 hours  
**Risk:** Medium  

#### Problem
Receipt print button exists but does nothing. The print service already exists at `lib/receipt-print.tsx` but is not connected.

#### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ CashPaymentModal / CheckoutDialog                               │
│   └─► handlePrintReceipt() ────► printReceipt(data, shop)      │
│                                     └─► lib/receipt-print.tsx   │
│                                          └─► Opens print dialog │
└─────────────────────────────────────────────────────────────────┘
```

#### Files to Modify

| File | Action |
|------|--------|
| `components/payment/CashPaymentModal.tsx` | Connect print button to service |
| `components/pos/CheckoutDialog.tsx` | Connect print button to service |
| `styles/receipt-print.css` | Verify exists (required by print service) |

#### Implementation Steps

1. [ ] Verify `components/receipts/ReceiptTemplate.tsx` exists and exports types
2. [ ] Create receipt CSS if missing: `styles/receipt-print.css`
3. [ ] Update `CashPaymentModal.tsx`:

```typescript
// Import the print service
import { printReceipt } from '@/lib/receipt-print';
import { toast } from 'sonner';

// In handlePrintReceipt function (around line 298)
const handlePrintReceipt = async () => {
  try {
    // Build receipt data from order response
    const receiptData: ReceiptData = {
      transactionId: orderResponse.id,
      items: cart.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity
      })),
      subtotal: totals.subtotal,
      tax: totals.tax,
      discount: totals.discount,
      total: totals.total,
      paymentMethod: 'CASH',
      date: new Date(),
      cashReceived: cashReceived,
      changeDue: changeDue
    };

    // Shop settings from context or API
    const shopSettings: ShopSettings = {
      name: shopData?.name || 'Store',
      address: shopData?.address || '',
      phone: shopData?.phone || '',
      receiptHeader: shopData?.receiptHeader || '',
      receiptFooter: shopData?.receiptFooter || '',
      showLogo: shopData?.showLogo || false,
      logoUrl: shopData?.logo || ''
    };

    await printReceipt(receiptData, shopSettings);
    toast.success('Receipt sent to printer');
  } catch (error) {
    toast.error('Failed to print receipt. Please enable popups.');
    logger.error('Receipt print failed', error as Error);
  }
};
```

4. [ ] Add similar logic to `CheckoutDialog.tsx`
5. [ ] Test print preview in browser
6. [ ] Verify print dialog opens correctly

#### Validation Checklist
- [ ] Print button triggers browser print dialog
- [ ] Receipt includes all order items
- [ ] Receipt shows correct totals
- [ ] Works on Chrome, Safari, Firefox

#### Rollback
- Button falls back to showing toast error if popup blocked
- No data loss risk - print is read-only operation

---

### 1.3 Implement Tax Calculation

**Priority:** 🔴 CRITICAL  
**Effort:** 1-2 hours  
**Risk:** Low  

#### Problem
Tax is hardcoded to 0 in `app/api/payments/cash/route.ts:151`

#### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ ShopData (Database)                                             │
│   └─► taxRate: Float (e.g., 0.06 for 6%)                       │
│                                                                 │
│ Cash Payment API                                                │
│   └─► Fetch shop.taxRate                                       │
│   └─► Calculate: tax = subtotal * taxRate                      │
│   └─► Store in Transaction                                     │
└─────────────────────────────────────────────────────────────────┘
```

#### Files to Modify

| File | Action |
|------|--------|
| `prisma/schema.prisma` | Verify `taxRate` field exists in ShopData |
| `app/api/payments/cash/route.ts` | Calculate tax from shop settings |

#### Implementation Steps

1. [ ] Verify ShopData schema has `taxRate` field:

```prisma
model ShopData {
  // ... existing fields
  taxRate Float @default(0.06)  // 6% default
}
```

2. [ ] If field doesn't exist, add migration:
```bash
npx prisma db push  # For development
# OR
npx prisma migrate dev --name add_tax_rate  # For proper migration
```

3. [ ] Update `app/api/payments/cash/route.ts`:

```typescript
// Fetch shop settings including tax rate
const shop = await prisma.shopData.findFirst({
  where: { tenantId: session.user.tenantId },
  select: { taxRate: true }
});

const taxRate = shop?.taxRate ?? 0.06; // Default 6%
const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
const tax = subtotal * taxRate;
const total = subtotal + tax - discount;

// Create transaction with calculated tax
const transaction = await prisma.transaction.create({
  data: {
    // ... other fields
    tax: tax,  // Now calculated properly
    total: total
  }
});
```

#### Validation Checklist
- [ ] Tax calculated correctly for new transactions
- [ ] Receipt shows correct tax amount
- [ ] Settings page can update tax rate
- [ ] Existing transactions unaffected

#### Rollback
- Tax defaults to 0 if field missing (current behavior)
- No breaking changes

---

### 1.4 Complete Production Testing Checklist

**Priority:** 🔴 CRITICAL  
**Effort:** 2-3 hours  
**Risk:** Low (testing only)  

#### Action Items

Execute all items in `docs/deployment/PRODUCTION_TESTING_CHECKLIST.md`:

1. [ ] **Authentication Testing**
   - Login as Owner account
   - Verify session persistence
   - Check role-based access

2. [ ] **Audit Logs Testing** (`/settings/audit-logs`)
   - Page loads without errors
   - Table displays correctly
   - Perform action and verify logging

3. [ ] **Receipt Settings Testing** (`/settings`)
   - Edit receipt header/footer
   - Toggle logo display
   - Verify changes save

4. [ ] **KDS Testing** (`/pos/kitchen`)
   - Orders display correctly
   - Status buttons work (PENDING → PREPARING → READY → COMPLETE)
   - Refresh button works

5. [ ] **Inventory History** (`/inventory/history`)
   - Page loads
   - Restock creates log entry

#### Deliverable
- [ ] Update `docs/deployment/PRODUCTION_TESTING_CHECKLIST.md` with results
- [ ] Document any issues found
- [ ] Sign-off section completed

---

## 🟠 SPRINT 2: High Priority (Week 2)

**Estimated Effort:** 12-15 hours  
**Goal:** POS Performance + Sentry fixes

---

### 2.1 Fix Sentry Configuration Warnings

**Priority:** 🟠 HIGH  
**Effort:** 2 hours  
**Risk:** Medium  

#### Problem
Build warnings about deprecated Sentry configuration files.

#### Files to Modify/Create

| Action | File |
|--------|------|
| DELETE | `sentry.server.config.ts` |
| DELETE | `sentry.edge.config.ts` |
| RENAME | `sentry.client.config.ts` → `instrumentation-client.ts` |
| UPDATE | `instrumentation.ts` |
| CREATE | `app/global-error.tsx` |

#### Implementation Steps

1. [ ] Move server config to `instrumentation.ts`:

```typescript
// instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Import and run server-side Sentry setup
    const Sentry = await import('@sentry/nextjs');
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      tracesSampleRate: 1.0,
      environment: process.env.VERCEL_ENV || 'development',
    });
  }
  
  if (process.env.NEXT_RUNTIME === 'edge') {
    // Import and run edge Sentry setup
    const Sentry = await import('@sentry/nextjs');
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      tracesSampleRate: 1.0,
    });
  }
}
```

2. [ ] Rename `sentry.client.config.ts` to `instrumentation-client.ts`

3. [ ] Create `app/global-error.tsx`:

```typescript
'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold">Something went wrong!</h2>
            <button
              onClick={() => reset()}
              className="mt-4 px-4 py-2 bg-primary text-white rounded"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
```

4. [ ] Delete old config files:
```bash
rm sentry.server.config.ts sentry.edge.config.ts
```

5. [ ] Run `npm run build` and verify no Sentry warnings

#### Validation Checklist
- [ ] No Sentry warnings in build output
- [ ] Errors still captured in Sentry dashboard
- [ ] `global-error.tsx` catches React errors

---

### 2.2 POS Dashboard Performance - Phase 1 (Quick Wins)

**Priority:** 🟠 HIGH  
**Effort:** 4-5 hours  
**Risk:** Medium  

#### Reference
Full analysis: `docs/performance/POS_DASHBOARD_PERFORMANCE_ANALYSIS.md`

#### Quick Wins to Implement

##### 2.2.1 Add React.memo to Heavy Components

**Files to modify:**
- `components/pos/ProductGrid.tsx`
- `components/pos/CartSidebar.tsx`

```typescript
// ProductGrid.tsx - Wrap export with memo
import React, { memo } from 'react';

function ProductGridComponent() {
  // ... existing component code
}

export const ProductGrid = memo(ProductGridComponent);
```

##### 2.2.2 Add useCallback for Event Handlers

```typescript
// In ProductGrid.tsx
const handleAddToCart = useCallback((product: PosProduct) => {
  dispatch({ type: 'ADD_ITEM', payload: product });
}, [dispatch]);

const handleCategoryChange = useCallback((category: string) => {
  setSelectedCategory(category);
}, []);
```

##### 2.2.3 Add Query Debouncing for Search

**File:** `components/pos/ProductGrid.tsx`

```typescript
import { useDebounce } from '@/hooks/useDebounce';

// In component
const [searchInput, setSearchInput] = useState('');
const debouncedSearch = useDebounce(searchInput, 300);

// Use debouncedSearch in useLiveQuery dependencies
const products = useLiveQuery(async () => {
  // ... query using debouncedSearch
}, [debouncedSearch, category, limit]);
```

##### 2.2.4 Add Lazy Loading to Images

```typescript
// In ProductGrid.tsx product card
<Image
  src={product.image}
  alt={product.name}
  fill
  loading="lazy"  // ADD THIS
  sizes="(max-width: 768px) 50vw, 25vw"
  className="object-cover"
/>
```

#### Validation Checklist
- [ ] ProductGrid doesn't re-render on cart changes
- [ ] Search input feels responsive (no jank)
- [ ] Images load progressively
- [ ] Measure: Add to cart < 50ms (down from 50-100ms)

#### Rollback
- Individual optimizations can be reverted
- React.memo has no side effects if component IS updating correctly

---

### 2.3 Sidebar Collapsible Feature

**Priority:** 🟠 HIGH  
**Effort:** 3-4 hours  
**Risk:** Low  

#### Reference
Full plan: `SIDEBAR_OPTIMIZATION_PLAN.md`

#### Note
The `use-sidebar-state.ts` hook already exists! Check current implementation.

#### Implementation Steps

1. [ ] Review existing `hooks/use-sidebar-state.ts`
2. [ ] Integrate with `app/(root)/layout.tsx`
3. [ ] Update `components/dashboard/navbar.tsx` for collapsed mode
4. [ ] Add tooltips for icon-only mode
5. [ ] Test on mobile, tablet, desktop

#### Files to Modify

| File | Changes |
|------|---------|
| `app/(root)/layout.tsx` | Use `useSidebarState` hook |
| `components/dashboard/navbar.tsx` | Add collapsed mode support |
| `components/dashboard/NavbarSheet.tsx` | May need updates |

---

## 🟡 SPRINT 3: Digital Menu Completion (Week 3)

**Estimated Effort:** 10-12 hours  
**Goal:** Production-ready digital menu

---

### 3.1 Webhook Retry Mechanism

**Priority:** 🟡 MEDIUM (Critical for production)  
**Effort:** 3 hours  
**Risk:** Medium  

#### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ HitPay Webhook (/api/webhooks/hitpay)                          │
│   └─► Success: Update order status                             │
│   └─► Failure: Store in WebhookRetryQueue                      │
│                                                                 │
│ Retry Worker (Vercel Cron or API route)                        │
│   └─► Query pending retries                                    │
│   └─► Retry with exponential backoff                           │
│   └─► Max 5 attempts                                           │
└─────────────────────────────────────────────────────────────────┘
```

#### Database Schema Addition

```prisma
model WebhookRetryQueue {
  id            String   @id @default(cuid())
  eventType     String   // 'hitpay.payment.completed'
  payload       Json     // Raw webhook payload
  attempts      Int      @default(0)
  maxAttempts   Int      @default(5)
  nextRetryAt   DateTime
  lastError     String?
  status        String   @default("PENDING") // PENDING, PROCESSING, COMPLETED, FAILED
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  tenantId      String
  orderId       String
}
```

#### Files to Create/Modify

| File | Action |
|------|--------|
| `prisma/schema.prisma` | Add WebhookRetryQueue model |
| `lib/webhook-retry.ts` | Implement retry logic |
| `app/api/webhooks/hitpay/route.ts` | Queue failed webhooks |
| `app/api/cron/webhook-retry/route.ts` | Cron job handler |

---

### 3.2 Cart Quantity Adjustment

**Priority:** 🟡 MEDIUM  
**Effort:** 1 hour  
**Risk:** Low  

#### Implementation

**File:** `app/[storeSlug]/menu/components/MenuInterface.tsx`

```typescript
// Add +/- buttons to cart items
<div className="flex items-center gap-2">
  <Button
    variant="outline"
    size="icon"
    onClick={() => updateQuantity(item.id, item.quantity - 1)}
    disabled={item.quantity <= 1}
  >
    <Minus className="h-4 w-4" />
  </Button>
  <span className="w-8 text-center">{item.quantity}</span>
  <Button
    variant="outline"
    size="icon"
    onClick={() => updateQuantity(item.id, item.quantity + 1)}
  >
    <Plus className="h-4 w-4" />
  </Button>
</div>

// Add handler
const updateQuantity = (itemId: string, newQuantity: number) => {
  if (newQuantity < 1) return;
  setCart(prev => prev.map(item =>
    item.id === itemId ? { ...item, quantity: newQuantity } : item
  ));
  analytics.cartQuantityChanged(itemId, newQuantity);
};
```

---

### 3.3 Empty Cart State

**Priority:** 🟡 MEDIUM  
**Effort:** 30 minutes  
**Risk:** Low  

**File:** `app/[storeSlug]/menu/components/MenuInterface.tsx`

```typescript
// In footer section, show empty state when cart is empty
{cart.length === 0 ? (
  <div className="p-4 text-center text-muted-foreground">
    <ShoppingCart className="mx-auto h-12 w-12 opacity-50 mb-2" />
    <p>Your cart is empty</p>
    <p className="text-sm">Browse the menu to add items</p>
  </div>
) : (
  // Existing cart display
)}
```

---

### 3.4 Order Cancellation

**Priority:** 🟡 MEDIUM  
**Effort:** 2 hours  
**Risk:** Medium (affects order state)  

#### Rules
- Only PENDING orders can be cancelled
- Only unpaid orders can be cancelled
- Must restore inventory if stock was deducted

#### API Endpoint
Create: `app/api/public/order/[orderId]/cancel/route.ts`

```typescript
export async function POST(request: Request, { params }: { params: { orderId: string } }) {
  const order = await prisma.transaction.findUnique({
    where: { id: params.orderId },
    include: { onSaleProducts: true }
  });

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (order.status !== 'PENDING') {
    return NextResponse.json({ error: 'Only pending orders can be cancelled' }, { status: 400 });
  }
  if (order.isPaid) {
    return NextResponse.json({ error: 'Paid orders cannot be cancelled' }, { status: 400 });
  }

  // Cancel order
  await prisma.transaction.update({
    where: { id: params.orderId },
    data: { status: 'CANCELLED' }
  });

  return NextResponse.json({ success: true });
}
```

---

## 🟢 SPRINT 4: Phase 5 Features (Week 4+)

**Estimated Effort:** 20-30 hours  
**Goal:** Premium features

---

### 4.1 Special Instructions (Item Notes)

**Effort:** 3 hours

#### Database Change
Add to `OnSaleProduct`:
```prisma
specialNote   String?     // Item-specific instructions
```

Add to `Transaction`:
```prisma
orderNotes    String?     // Order-wide instructions
```

---

### 4.2 Tip Option

**Effort:** 4 hours

#### Database Change
Add to `Transaction`:
```prisma
tipAmount     Float?      @default(0)
tipPercentage Float?
```

#### UI Component
Create preset tip buttons (10%, 15%, 20%, 25%) + custom input

---

### 4.3 Multi-language Support

**Effort:** 8 hours

#### Library
Use `next-intl` (already partially set up in `lib/i18n.tsx`)

#### Languages
- Phase 1: English (en), Malay (ms)
- Phase 2: Chinese (zh)

---

### 4.4 Accessibility Features

**Effort:** 4 hours

- Add skip-to-content link
- ARIA labels for all interactive elements
- Keyboard navigation for cart
- Focus trapping in modals
- Support for `prefers-reduced-motion`

---

## 🧪 Testing Strategy

### Unit Test Pattern

```typescript
// __tests__/unit/components/[component].test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentName } from '@/components/[path]';

describe('ComponentName', () => {
  it('should render correctly', () => {
    render(<ComponentName />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should handle user interaction', async () => {
    render(<ComponentName />);
    await fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Expected Result')).toBeInTheDocument();
  });
});
```

### Integration Test Pattern

```typescript
// __tests__/integration/[feature].test.ts
import prisma from '@/lib/prisma';

describe('Feature Integration', () => {
  beforeEach(async () => {
    // Clean up test data
    await prisma.targetTable.deleteMany({
      where: { tenantId: 'test-tenant' }
    });
  });

  it('should perform end-to-end operation', async () => {
    // Setup
    // Execute
    // Assert
  });
});
```

---

## 🔄 Rollback Procedures

### Database Changes

```bash
# If using proper migrations
npx prisma migrate revert --name [migration_name]

# If using db push (emergency)
# 1. Manually remove column in Prisma Studio
# 2. Update schema.prisma to remove field
# 3. Run npx prisma generate
```

### Code Changes

```bash
# Git revert a specific commit
git revert <commit-hash>

# Revert multiple commits
git revert <oldest-commit>^..<newest-commit>

# Force deploy previous version (Vercel)
# Use Vercel Dashboard → Deployments → ... → Rollback
```

---

## 📊 Progress Tracking

### Sprint 1 Status ✅ COMPLETED (2025-12-16)

| Task | Status | Assignee | Notes |
|------|--------|----------|-------|
| 1.1 Replace console.log | ✅ DONE | AI | 10 console.log/error replaced in webhook routes |
| 1.2 Receipt Printing | ✅ VERIFIED | AI | Already implemented, console.error cleaned up |
| 1.3 Tax Calculation | ✅ DONE | AI | Fetches from ShopData.tax, applies to receipt |
| 1.4 Production Testing | ✅ DONE | AI | Checklist completed, 1033 tests passing |

### Sprint 2 Status ✅ VERIFIED COMPLETE (2025-12-16)

| Task | Status | Assignee | Notes |
|------|--------|----------|-------|
| 2.1 Sentry Config | ✅ ALREADY DONE | - | instrumentation.ts, instrumentation-client.ts, global-error.tsx |
| 2.2 POS Performance | ✅ ALREADY DONE | - | React.memo, useCallback, context splitting, VirtualProductGrid |
| 2.3 Sidebar Collapse | ✅ ALREADY DONE | - | PosTerminal with toggleSidebar, responsive design |

### Sprint 3 Status ✅ VERIFIED COMPLETE (2025-12-16)

| Task | Status | Assignee | Notes |
|------|--------|----------|-------|
| 3.1 Webhook Retry | ✅ ALREADY DONE | - | `app/api/webhooks/retry/route.ts`, `lib/webhook-retry.ts`, exponential backoff |
| 3.2 Cart Quantity | ✅ ALREADY DONE | - | `MenuInterface.tsx` - updateCartQuantity, +/- buttons, input field |
| 3.3 Empty Cart State | ✅ ALREADY DONE | - | `MenuInterface.tsx` lines 594-609, friendly empty cart UI |
| 3.4 Order Cancellation | ✅ ALREADY DONE | - | `OrderTracker.tsx`, `api/public/order/[orderId]/cancel/route.ts` |

---

## 📝 Change Log

| Date | Version | Changes |
|------|---------|---------|
| 2025-12-16 | 1.3 | Sprint 3 verified complete (digital menu features already implemented) |
| 2025-12-16 | 1.2 | Sprint 2 verified complete (features already implemented) |
| 2025-12-16 | 1.1 | Sprint 1 completed - logging, receipt, tax fixes |
| 2025-12-16 | 1.0 | Initial document creation |

---

## 📞 Escalation Paths

| Issue Type | Action |
|------------|--------|
| Build Failure | Check `npm run build` logs, Sentry errors |
| Database Schema Issue | Review Prisma migrations, use `prisma studio` |
| Production Incident | 1. Rollback via Vercel 2. Check Sentry 3. Check Vercel logs |
| Performance Regression | Run Lighthouse audit, check React DevTools Profiler |

---

**Document Owner:** Development Team  
**Review Schedule:** Weekly during sprints  
**Next Review:** End of Sprint 2

