# syncPos - Implementation Roadmap & Gap Analysis

**Document Version:** 1.1  
**Last Updated:** December 8, 2025  
**Status:** � Phase 1 COMPLETE - Multi-Tenancy Implemented

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Current System Status](#current-system-status)
3. [Critical Gaps](#critical-gaps)
4. [Implementation Phases](#implementation-phases)
5. [Phase 1: Multi-Tenancy Foundation](#phase-1-multi-tenancy-foundation)
6. [Phase 2: Enhanced Commerce Features](#phase-2-enhanced-commerce-features)
7. [Phase 3: Operational Excellence](#phase-3-operational-excellence)
8. [Phase 4: Security & Production Hardening](#phase-4-security--production-hardening)
9. [Phase 5: Advanced Features](#phase-5-advanced-features)
10. [Database Schema Changes](#database-schema-changes)
11. [API Route Updates Required](#api-route-updates-required)
12. [Testing Requirements](#testing-requirements)
13. [Timeline & Resource Estimation](#timeline--resource-estimation)

---

## Executive Summary

syncPos is a Point of Sale system built with Next.js 14, Prisma, and PostgreSQL. The system now supports **multi-tenant architecture** enabling multiple businesses to use the platform independently.

### Key Findings

| Area | Current State | Target State | Priority |
|------|---------------|--------------|----------|
| Multi-Tenancy | ✅ **IMPLEMENTED** | Full tenant isolation | ✅ Done |
| Payment Processing | ❌ Missing | Cash + Card + Mobile | 🔴 Critical |
| Customer Management | ❌ Missing | Full CRM features | 🟡 High |
| RBAC Enforcement | ⚠️ Partial | Complete permissions | 🟡 High |
| Inventory Alerts | ❌ Missing | Automated notifications | 🟡 High |
| Rate Limiting | ❌ Missing | API protection | 🟡 High |
| Offline Support | ⚠️ Partial | Full PWA | 🟢 Medium |
| Analytics | ⚠️ Basic | Advanced dashboards | 🟢 Medium |

---


## Current System Status

### ✅ Implemented Features

#### Core POS
- [x] Product CRUD operations
- [x] Inventory management with stock tracking
- [x] Transaction creation and management
- [x] Order cart functionality
- [x] Receipt printing (thermal printer support)
- [x] Product search and filtering
- [x] Category-based organization
- [x] Transaction history (Records)

#### Authentication
- [x] Email/Password authentication
- [x] Email verification flow
- [x] Password reset functionality
- [x] JWT-based sessions
- [x] Protected routes (middleware)
- [x] API route authentication

#### Infrastructure
- [x] Prisma ORM with PostgreSQL
- [x] Sentry error tracking
- [x] Structured logging
- [x] Input validation (Zod)
- [x] Error handling utilities
- [x] Dark mode support
- [x] Responsive design

#### Testing
- [x] E2E tests (Playwright) - Auth, Products, Orders, Records
- [x] Unit tests (Vitest) - API routes, utilities

---

## Critical Gaps

### 🔴 Gap #1: No Multi-Tenancy Support

**Impact:** Cannot serve multiple businesses simultaneously

**Current State:**
```typescript
// All users see the same data
const products = await prisma.productStock.findMany();
const shopData = await prisma.shopData.findMany();
```

**Required State:**
```typescript
// Data scoped to tenant
const products = await prisma.productStock.findMany({
  where: { tenantId: session.user.tenantId }
});
```

**Missing Components:**
1. Tenant model in database
2. Tenant-user relationships
3. Tenant-scoped queries in ALL API routes
4. Tenant onboarding flow
5. Tenant settings isolation

---

### 🔴 Gap #2: No Payment Processing

**Impact:** Cannot complete real sales transactions

**Current State:**
- Transactions record total amount only
- No payment method tracking
- No payment gateway integration

**Required Components:**
1. Payment method selection (Cash, Card, Mobile)
2. Cash payment with change calculation
3. Card payment integration (Stripe/Square)
4. Payment status tracking
5. Refund handling

---

### 🟡 Gap #3: Incomplete RBAC

**Impact:** Workers can perform owner-only actions

**Current State:**
```prisma
enum UserRole {
  OWNER
  WORKER
  UNKNOW  // Typo - should be UNKNOWN
}
```

Roles defined but not enforced in UI or API.

**Required Implementation:**
| Action | OWNER | WORKER |
|--------|-------|--------|
| View Dashboard | ✅ | ✅ |
| Create Orders | ✅ | ✅ |
| Process Payments | ✅ | ✅ |
| Add Products | ✅ | ❌ |
| Delete Products | ✅ | ❌ |
| View Analytics | ✅ | ❌ |
| Manage Settings | ✅ | ❌ |
| Manage Users | ✅ | ❌ |

---

### 🟡 Gap #4: No Customer Management

**Impact:** Cannot track customer purchases or build loyalty

**Missing Features:**
- Customer database
- Purchase history per customer
- Customer receipts via email
- Loyalty points system
- Customer analytics

---

### 🟡 Gap #5: No Inventory Alerts

**Impact:** Stock-outs occur without warning

**Missing Features:**
- Low stock threshold configuration
- Automated low stock alerts
- Stock movement history
- Reorder point notifications

---

### 🟡 Gap #6: Middleware Route Mismatch

**Current `middleware.ts`:**
```typescript
matcher: [
  "/home/:path*",
  "/product/:path*",
  "/transaction/:path*",  // ❌ Route doesn't exist
  "/setting/:path*",      // ❌ Should be /settings
]
```

**Actual Routes:**
- `/home`
- `/product`
- `/orders`
- `/records`
- `/analytics`
- `/settings`
- `/technologies`

---

### 🟡 Gap #7: Schema Validation Mismatch

**Zod Schema (`lib/validation.ts`):**
```typescript
category: z.enum(['FOOD', 'DRINK', 'SNACK', 'OTHER'])
```

**Prisma Schema:**
```prisma
enum CatProduct {
  ELECTRO
  DRINK
  FOOD
  FASHION
}
```

These don't match! `SNACK` and `OTHER` don't exist in database.

---

## Implementation Phases

```
┌─────────────────────────────────────────────────────────────────┐
│                    IMPLEMENTATION TIMELINE                       │
├─────────────────────────────────────────────────────────────────┤
│ Phase 1: Multi-Tenancy          │ Weeks 1-3 │ 🔴 CRITICAL      │
│ Phase 2: Commerce Features      │ Weeks 4-6 │ 🔴 CRITICAL      │
│ Phase 3: Operational Features   │ Weeks 7-8 │ 🟡 HIGH          │
│ Phase 4: Security Hardening     │ Week 9    │ 🟡 HIGH          │
│ Phase 5: Advanced Features      │ Week 10+  │ 🟢 MEDIUM        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Phase 1: Multi-Tenancy Foundation ✅ COMPLETE

**Duration:** Completed December 8, 2025  
**Priority:** 🔴 Critical → ✅ Done
**Status:** All tasks implemented and build verified

### Week 1: Database Schema Updates ✅

#### 1.1 Create Tenant Model ✅

**File: `prisma/schema.prisma`**

The Tenant model was created with comprehensive fields:

```prisma
enum TenantStatus {
  ACTIVE
  SUSPENDED
  PENDING
}

model Tenant {
  id            String       @id @default(cuid())
  name          String
  slug          String       @unique
  email         String
  phone         String?
  address       String?
  logo          String?
  currency      String       @default("MYR")
  timezone      String       @default("Asia/Kuala_Lumpur")
  status        TenantStatus @default(ACTIVE)
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
  
  users         User[]
  products      ProductStock[]
  transactions  Transaction[]
  shopData      ShopData?

  @@index([slug])
  @@index([status])
}
```

#### 1.2 Update Existing Models ✅

All business models now include `tenantId` with proper indexes:

- ✅ `User` - Added `tenantId`, `createdAt`, `updatedAt`
- ✅ `ProductStock` - Added `tenantId`, `createdAt`, `updatedAt` + indexes
- ✅ `Transaction` - Added `tenantId` + indexes
- ✅ `ShopData` - Added `tenantId` (unique per tenant)

#### 1.3 Migration Applied ✅

Database schema pushed and Prisma client regenerated.

---

### Week 2: API Route Updates ✅

#### 2.1 Create Tenant Context Helper ✅

**File: `lib/tenant.ts`**

Created comprehensive tenant context utilities:

| Function | Purpose |
|----------|---------|
| `getTenantContext(request)` | Extract tenant info from authenticated session |
| `getTenantContextOptional()` | Returns null instead of throwing on error |
| `requireTenantRole(request, roles)` | Enforce role-based access |
| `requireOwner(request)` | Shortcut for OWNER role check |
| `createTenantForUser()` | Create new tenant with default shop data |
| `generateSlug(name)` | Generate URL-safe slug |
| `isSlugAvailable(slug)` | Check slug uniqueness |

#### 2.2 All API Routes Updated ✅

Every API route now uses tenant-scoped queries:

| Route | Status | Tenant Scoping |
|-------|--------|----------------|
| `api/product/route.ts` | ✅ | Creates products with tenantId |
| `api/product/[id]/route.ts` | ✅ | Verifies product ownership |
| `api/transactions/route.ts` | ✅ | Creates transactions with tenantId |
| `api/transactions/[id]/route.ts` | ✅ | Verifies transaction ownership |
| `api/shopdata/route.ts` | ✅ | Fetches tenant's shop config |
| `api/shopdata/[id]/route.ts` | ✅ | OWNER role required for updates |
| `api/onsale/route.ts` | ✅ | Verifies transaction ownership |
| `api/onsale/[id]/route.ts` | ✅ | Verifies via transaction relation |
| `api/dashboard/route.ts` | ✅ | Returns tenant-scoped stats |
| `api/profit/route.ts` | ✅ | Calculates tenant's profit |
| `api/productsale/route.ts` | ✅ | Sales from tenant's transactions |
| `api/favorite/route.ts` | ✅ | Top products from tenant's sales |
| `api/restock/route.ts` | ✅ | Restocks only tenant's products |
| `api/restock/[id]/route.ts` | ✅ | Verifies product ownership |
| `api/storage/route.ts` | ✅ | Returns tenant's products |

#### 2.3 Data Fetching Functions Updated ✅

Server-side data fetching now requires `tenantId`:

- ✅ `data/product.ts` - `fetchProduct({ tenantId, ... })`
- ✅ `data/records.ts` - `fetchRecords({ tenantId, ... })`

#### 2.4 Server Components Updated ✅

Components fetch tenantId from session:

- ✅ `components/tableproduct/table.tsx` - Shows onboarding prompt if no tenant
- ✅ `components/tablerecords/table.tsx` - Shows onboarding prompt if no tenant

---

### Week 3: Tenant Onboarding & UI ✅

#### 3.1 Tenant Registration Flow ✅

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Sign Up       │────▶│   Onboarding    │────▶│    Dashboard    │
│   (Email/Pass)  │     │  (Set up biz)   │     │   (Ready!)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

#### 3.2 Onboarding Page Created ✅

**File: `app/(root)/onboarding/page.tsx`**

Beautiful onboarding UI with:
- ✅ Business name input
- ✅ Auto-generated URL slug with availability check
- ✅ Real-time slug availability indicator (✓ / ✗)
- ✅ Contact email (pre-filled from session)
- ✅ Optional phone and address fields
- ✅ Gradient dark theme matching app design
- ✅ Session update after successful creation

#### 3.3 Onboarding API Route Created ✅

**File: `app/api/onboarding/route.ts`**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/onboarding` | POST | Create tenant, update user, create shop data |
| `/api/onboarding?slug=xxx` | GET | Check slug availability |

Features:
- Zod validation
- Transaction for atomic operations
- Creates default ShopData with tax = 0
- Sets user role to OWNER

#### 3.4 Session Updated to Include Tenant ✅

**Files Updated:**
- ✅ `lib/auth.ts` - JWT and session callbacks include tenant info
- ✅ `types/next-auth.d.ts` - TypeScript types for tenant properties

Session now includes:
- `tenantId`
- `tenantSlug`
- `tenantName`
- `tenantStatus`
- `role`

#### 3.5 Middleware Updated ✅

**File: `middleware.ts`**

Added `/onboarding` to protected routes.

---

### New Files Created

| File | Purpose |
|------|---------|
| `lib/tenant.ts` | Tenant context helper functions |
| `types/next-auth.d.ts` | Extended NextAuth types with tenant |
| `app/api/onboarding/route.ts` | Onboarding API endpoint |
| `app/(root)/onboarding/page.tsx` | Onboarding UI page |
| `components/ui/textarea.tsx` | Textarea component for address input |

---

### Testing & Verification

- ✅ `npm run build` passes with no errors
- ✅ All routes compile correctly
- ✅ Prisma client generated with new models
- ✅ Database schema pushed to Neon

---



## Phase 2: Enhanced Commerce Features

**Duration:** 3 weeks  
**Priority:** 🔴 Critical

### Week 4: Payment Processing

#### 4.1 Payment Model

```prisma
enum PaymentMethod {
  CASH
  CARD
  MOBILE_WALLET
  BANK_TRANSFER
}

enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

model Payment {
  id              String        @id @default(cuid())
  tenantId        String
  transactionId   String        @unique
  method          PaymentMethod
  status          PaymentStatus @default(PENDING)
  amount          Decimal
  amountReceived  Decimal?      // For cash payments
  change          Decimal?      // For cash payments
  reference       String?       // External payment reference
  stripePaymentId String?       // Stripe integration
  createdAt       DateTime      @default(now())
  
  tenant          Tenant        @relation(fields: [tenantId], references: [id])
  transaction     Transaction   @relation(fields: [transactionId], references: [id])
  
  @@index([tenantId])
}
```

#### 4.2 Payment UI Component

Create `components/payment/PaymentModal.tsx`:
- Cash payment with numpad
- Change calculation
- Card payment (Stripe Elements)
- Receipt printing after payment

#### 4.3 Stripe Integration

```bash
npm install @stripe/stripe-js @stripe/react-stripe-js stripe
```

Create payment routes:
- `app/api/payments/create-intent/route.ts`
- `app/api/payments/confirm/route.ts`
- `app/api/payments/webhook/route.ts`

### Week 5: Customer Management

#### 5.1 Customer Model

```prisma
model Customer {
  id            String    @id @default(cuid())
  tenantId      String
  name          String
  email         String?
  phone         String?
  address       String?
  notes         String?
  loyaltyPoints Int       @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  tenant        Tenant         @relation(fields: [tenantId], references: [id])
  transactions  Transaction[]
  
  @@unique([tenantId, email])
  @@unique([tenantId, phone])
  @@index([tenantId])
}
```

#### 5.2 Customer Features

- [ ] Customer list page (`/customers`)
- [ ] Add/Edit customer modal
- [ ] Assign customer to transaction
- [ ] Customer purchase history
- [ ] Customer search in POS

### Week 6: Discounts & Promotions

#### 6.1 Discount Models

```prisma
enum DiscountType {
  PERCENTAGE
  FIXED_AMOUNT
}

model Discount {
  id            String       @id @default(cuid())
  tenantId      String
  code          String
  name          String
  type          DiscountType
  value         Decimal
  minPurchase   Decimal?
  maxUses       Int?
  usedCount     Int          @default(0)
  startDate     DateTime?
  endDate       DateTime?
  isActive      Boolean      @default(true)
  createdAt     DateTime     @default(now())
  
  tenant        Tenant       @relation(fields: [tenantId], references: [id])
  
  @@unique([tenantId, code])
  @@index([tenantId])
}
```

#### 6.2 Discount Features

- [ ] Discount management page
- [ ] Apply discount to order
- [ ] Validate discount codes
- [ ] Track discount usage

---

## Phase 3: Operational Excellence

**Duration:** 2 weeks  
**Priority:** 🟡 High

### Week 7: Inventory Enhancements

#### 7.1 Inventory Alert System

```prisma
model InventoryAlert {
  id              String    @id @default(cuid())
  tenantId        String
  productId       String
  threshold       Int       // Minimum stock level
  isActive        Boolean   @default(true)
  lastTriggered   DateTime?
  
  tenant          Tenant       @relation(fields: [tenantId], references: [id])
  product         ProductStock @relation(fields: [productId], references: [id])
  
  @@unique([tenantId, productId])
}

model StockMovement {
  id            String    @id @default(cuid())
  tenantId      String
  productId     String
  type          String    // 'SALE', 'RESTOCK', 'ADJUSTMENT', 'RETURN'
  quantity      Int
  previousStock Int
  newStock      Int
  userId        String
  notes         String?
  createdAt     DateTime  @default(now())
  
  @@index([tenantId, productId])
}
```

#### 7.2 Features

- [ ] Set low stock thresholds per product
- [ ] Dashboard widget for low stock items
- [ ] Email notifications for low stock
- [ ] Stock movement history

### Week 8: Dynamic Categories & Barcodes

#### 8.1 Dynamic Category Model

```prisma
model Category {
  id            String    @id @default(cuid())
  tenantId      String
  name          String
  color         String?   // For UI display
  icon          String?
  sortOrder     Int       @default(0)
  isActive      Boolean   @default(true)
  
  tenant        Tenant         @relation(fields: [tenantId], references: [id])
  products      ProductStock[]
  
  @@unique([tenantId, name])
  @@index([tenantId])
}
```

#### 8.2 Barcode Support

Update `ProductStock`:
```prisma
model ProductStock {
  // ... existing fields
  barcode       String?   // ADD
  sku           String?   // ADD
  
  @@unique([tenantId, barcode])
  @@unique([tenantId, sku])
}
```

Features:
- [ ] Barcode scanning support (camera or scanner)
- [ ] SKU-based product lookup
- [ ] Quick add by barcode

---

## Phase 4: Security & Production Hardening

**Duration:** 1 week  
**Priority:** 🟡 High

### Week 9: Security Enhancements

#### 9.1 Fix Middleware Routes

**File: `middleware.ts`**
```typescript
export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/home/:path*",
    "/product/:path*",
    "/orders/:path*",
    "/records/:path*",
    "/analytics/:path*",
    "/settings/:path*",
    "/customers/:path*",
    "/technologies/:path*",
  ],
};
```

#### 9.2 Implement Rate Limiting

```bash
npm install @upstash/redis @upstash/ratelimit
```

**File: `lib/rate-limit.ts`**
```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const authRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  prefix: "ratelimit:auth",
});

export const apiRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "60 s"),
  prefix: "ratelimit:api",
});
```

#### 9.3 Add Security Headers

**File: `next.config.mjs`**
```javascript
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        { key: 'X-DNS-Prefetch-Control', value: 'on' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-XSS-Protection', value: '1; mode=block' },
        { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
      ],
    },
  ];
}
```

#### 9.4 RBAC Enforcement

**File: `lib/permissions.ts`**
```typescript
type Permission = 
  | 'products:read' | 'products:write' | 'products:delete'
  | 'orders:read' | 'orders:write'
  | 'analytics:read'
  | 'settings:read' | 'settings:write'
  | 'users:read' | 'users:write';

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  OWNER: [
    'products:read', 'products:write', 'products:delete',
    'orders:read', 'orders:write',
    'analytics:read',
    'settings:read', 'settings:write',
    'users:read', 'users:write',
  ],
  WORKER: [
    'products:read',
    'orders:read', 'orders:write',
  ],
};

export function hasPermission(role: string, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function requirePermission(role: string, permission: Permission) {
  if (!hasPermission(role, permission)) {
    throw new ApiError(403, `Permission denied: ${permission}`);
  }
}
```

---

## Phase 5: Advanced Features

**Duration:** Ongoing  
**Priority:** 🟢 Medium

### Potential Features

1. **PWA & Offline Support**
   - Service worker for offline caching
   - IndexedDB for offline transactions
   - Background sync when online

2. **Advanced Analytics**
   - Sales trends charts
   - Top products dashboard
   - Revenue by category
   - Customer insights
   - Export to CSV/Excel

3. **Shift Management**
   - Clock in/out
   - Cash drawer management
   - End-of-day reconciliation

4. **Multi-Location Support**
   - Multiple store locations per tenant
   - Location-based inventory
   - Transfer between locations

5. **Kitchen Display System (KDS)**
   - Order display for kitchen staff
   - Order status updates
   - Sound notifications

6. **Integrations**
   - Accounting software (QuickBooks, Xero)
   - E-commerce platforms
   - Delivery services

---

## Database Schema Changes

### Summary of New Models

| Model | Purpose | Priority |
|-------|---------|----------|
| `Tenant` | Multi-tenancy support | 🔴 Critical |
| `Payment` | Payment tracking | 🔴 Critical |
| `Customer` | Customer management | 🟡 High |
| `Discount` | Promotions | 🟡 High |
| `Category` | Dynamic categories | 🟢 Medium |
| `InventoryAlert` | Low stock alerts | 🟡 High |
| `StockMovement` | Stock history | 🟢 Medium |

### Fields to Add to Existing Models

| Model | New Field | Type | Purpose |
|-------|-----------|------|---------|
| `User` | `tenantId` | String | Tenant association |
| `ProductStock` | `tenantId` | String | Tenant association |
| `ProductStock` | `barcode` | String? | Barcode support |
| `ProductStock` | `sku` | String? | SKU support |
| `ProductStock` | `categoryId` | String? | Dynamic category |
| `Transaction` | `tenantId` | String | Tenant association |
| `Transaction` | `customerId` | String? | Customer tracking |
| `ShopData` | `tenantId` | String | Tenant association |

---

## API Route Updates Required

### Routes Needing Tenant Scope

| Route | Method | Current | Required Change |
|-------|--------|---------|-----------------|
| `/api/product` | GET/POST | ❌ No scope | Add `tenantId` |
| `/api/product/[id]` | GET/PUT/DELETE | ❌ No scope | Add `tenantId` |
| `/api/transactions` | GET/POST | ❌ No scope | Add `tenantId` |
| `/api/transactions/[id]` | GET/PATCH | ❌ No scope | Add `tenantId` |
| `/api/shopdata` | GET | ❌ No scope | Add `tenantId` |
| `/api/shopdata/[id]` | PUT | ❌ No scope | Add `tenantId` |
| `/api/onsale` | POST | ❌ No scope | Add `tenantId` |
| `/api/onsale/[id]` | DELETE/PUT | ❌ No scope | Add `tenantId` |
| `/api/dashboard` | GET | ❌ No scope | Add `tenantId` |
| `/api/profit` | GET | ❌ No scope | Add `tenantId` |
| `/api/productsale` | GET | ❌ No scope | Add `tenantId` |

### New Routes Required

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/tenants` | GET/POST | Tenant management |
| `/api/tenants/[id]` | GET/PUT | Tenant details |
| `/api/payments` | POST | Create payment |
| `/api/payments/[id]` | GET | Payment details |
| `/api/customers` | GET/POST | Customer management |
| `/api/customers/[id]` | GET/PUT/DELETE | Customer CRUD |
| `/api/discounts` | GET/POST | Discount management |
| `/api/discounts/[id]` | GET/PUT/DELETE | Discount CRUD |
| `/api/categories` | GET/POST | Dynamic categories |
| `/api/inventory/alerts` | GET/POST | Stock alerts |

---

## Testing Requirements

### Unit Tests (Vitest)

| Area | Tests Required |
|------|----------------|
| Tenant context helper | Ensure tenant isolation |
| Permission helpers | RBAC validation |
| Payment calculations | Change calculation, discounts |
| Validation schemas | Updated Zod schemas |

### E2E Tests (Playwright)

| Flow | Tests Required |
|------|----------------|
| Tenant Onboarding | Full registration flow |
| Multi-tenant Isolation | Data separation |
| Payment Processing | Cash and card flows |
| Customer Management | CRUD operations |
| RBAC | Permission denials |

---

## Timeline & Resource Estimation

### Development Timeline

```
Week 1-3:   Phase 1 - Multi-Tenancy    ████████████░░░░░░░░ 30%
Week 4-6:   Phase 2 - Commerce         ████████████░░░░░░░░ 60%
Week 7-8:   Phase 3 - Operations       ████░░░░░░░░░░░░░░░░ 80%
Week 9:     Phase 4 - Security         ██░░░░░░░░░░░░░░░░░░ 90%
Week 10+:   Phase 5 - Advanced         ██████████░░░░░░░░░░ 100%
```

### Estimated Effort

| Phase | Duration | Complexity | Developer Days |
|-------|----------|------------|----------------|
| Phase 1 | 3 weeks | High | 15 days |
| Phase 2 | 3 weeks | High | 15 days |
| Phase 3 | 2 weeks | Medium | 10 days |
| Phase 4 | 1 week | Medium | 5 days |
| Phase 5 | Ongoing | Variable | TBD |

**Total Minimum:** ~45 developer days (9 weeks)

---

## Quick Start Checklist

### Immediate Actions (This Week)

- [ ] Fix `lib/validation.ts` category enum mismatch
- [ ] Fix `middleware.ts` route matcher
- [ ] Fix `UNKNOW` typo → `UNKNOWN` in schema
- [ ] Rename `lib/even.ts` → `lib/eventBus.ts`
- [ ] Review and remove `console.log` statements

### Before Production

- [ ] Complete Phase 1 (Multi-Tenancy)
- [ ] Complete Phase 2 (Payments)
- [ ] Complete Phase 4 (Security)
- [ ] Add rate limiting
- [ ] Add security headers
- [ ] Full E2E test coverage

---

## Appendix: File Changes Summary

### Files to Create

```
lib/
├── tenant.ts          # Tenant context helper
├── permissions.ts     # RBAC implementation
├── rate-limit.ts      # Rate limiting
└── stripe.ts          # Stripe integration

app/api/
├── tenants/
├── payments/
├── customers/
├── discounts/
├── categories/
└── inventory/

app/
├── onboarding/
├── customers/
└── discounts/

components/
├── payment/
├── customer/
└── discount/
```

### Files to Modify

```
prisma/schema.prisma   # Add new models
lib/auth.ts            # Add tenantId to session
lib/validation.ts      # Fix category enum
middleware.ts          # Fix route matching
All API routes         # Add tenant scoping
```

---

## Conclusion

This roadmap provides a structured approach to transforming syncPos from a single-tenant demo into a production-ready multi-tenant POS system. The phases are ordered by priority and dependency, ensuring foundational features are completed before advanced ones.

**Recommended Next Step:** Begin with Phase 1, Week 1 - Database Schema Updates for Multi-Tenancy.

---

**Document Maintained By:** Development Team  
**Next Review:** After Phase 1 Completion
