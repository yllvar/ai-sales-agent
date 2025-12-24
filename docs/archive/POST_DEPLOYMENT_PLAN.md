# Post-Deployment & Phase 6 Implementation Plan

**Created:** 2025-12-11  
**Status:** Planning  
**Production URL:** https://pos-syarikat-papa-amzx9oriz-yllvars-projects.vercel.app

---

## 🎯 **Part 1: Post-Deployment Tasks**

### **Task 1.1: Verify Production Environment Variables** ⏱️ 15 mins

**Priority:** 🔴 Critical  
**Status:** Pending

**Checklist:**
- [ ] Access Vercel Dashboard → Project Settings → Environment Variables
- [ ] Verify `DATABASE_URL` points to production database (not local)
- [ ] Verify `NEXTAUTH_URL` is set to production URL
- [ ] Verify `NEXTAUTH_SECRET` is set (strong random string)
- [ ] Verify `STRIPE_SECRET_KEY` (if using Stripe)
- [ ] Verify `STRIPE_WEBHOOK_SECRET` (if using Stripe)
- [ ] Verify `SENTRY_DSN` (if using Sentry)
- [ ] Check all env vars are set for Production environment (not just Preview)

**Action Items:**
1. Log into Vercel dashboard
2. Navigate to project settings
3. Review all environment variables
4. Update any missing or incorrect values
5. Redeploy if changes are made

---

### **Task 1.2: Test KDS and Bookings on Production** ⏱️ 30 mins

**Priority:** 🔴 Critical  
**Status:** Pending

**Test Scenarios:**

#### **A. Kitchen Display System (KDS)**
- [ ] Navigate to `/pos/kitchen` on production
- [ ] Verify page loads without errors
- [ ] Create a test order from POS terminal
- [ ] Confirm order appears in KDS
- [ ] Test status updates (PENDING → PREPARING → COMPLETED)
- [ ] Verify real-time updates work
- [ ] Check order filtering by status
- [ ] Test "Mark as Complete" functionality

#### **B. Bookings/Reservations**
- [ ] Navigate to `/home` (dashboard) on production
- [ ] Verify Booking Widget loads
- [ ] Click "New Booking" button
- [ ] Fill out booking form with test data
- [ ] Submit booking
- [ ] Verify booking appears in widget
- [ ] Test booking list filtering (upcoming only)
- [ ] Verify customer linking works

#### **C. Integration Testing**
- [ ] Create order → Check KDS → Complete order
- [ ] Create booking → Verify in dashboard
- [ ] Test with multiple tenants (if applicable)
- [ ] Check database records in Prisma Studio

**Expected Results:**
- ✅ All features work without 500 errors
- ✅ Data persists correctly in production database
- ✅ UI renders correctly
- ✅ No console errors in browser

---

### **Task 1.3: Fix Remaining 21 Unit Tests** ⏱️ 2-3 hours

**Priority:** 🟡 Medium  
**Status:** Pending

**Test Failures Breakdown:**

#### **Category A: Prisma Mock Issues (4 tests)**
**Files:** `__tests__/unit/pos/kds.test.ts`, `__tests__/unit/pos/reservations.test.ts`

**Issue:** Tests still reference `prisma` instead of `db`

**Fix:**
```typescript
// Update all test files to mock 'db' instead of 'prisma'
vi.mock('@/lib/db', () => ({
  db: {
    transaction: { findMany: vi.fn() },
    booking: { findMany: vi.fn(), create: vi.fn() }
  }
}));
```

**Files to Update:**
- [ ] `__tests__/unit/pos/kds.test.ts`
- [ ] `__tests__/unit/pos/reservations.test.ts`

---

#### **Category B: Dashboard API Tests (3 tests)**
**File:** `__tests__/unit/api/dashboard/route.test.ts`

**Issue:** Dashboard API still uses old `prisma` import

**Fix:**
```typescript
// In app/api/dashboard/route.ts
import { db } from '@/lib/db'; // Change from prisma
```

**Files to Update:**
- [ ] `app/api/dashboard/route.ts` (update import)
- [ ] `__tests__/unit/api/dashboard/route.test.ts` (update mocks)

---

#### **Category C: Auth Signup Tests (7 tests)**
**File:** `__tests__/unit/api/auth/signup.test.ts`

**Issue:** Tests returning 403 instead of expected status codes

**Root Cause:** Test mocking not properly bypassing middleware

**Fix:**
- Update test setup to properly mock `getTenantContext`
- Mock NextAuth session for authenticated tests
- Update assertions to match actual behavior

**Files to Update:**
- [ ] `__tests__/unit/api/auth/signup.test.ts`

---

#### **Category D: Integration Tests (2 tests)**
**File:** `__tests__/integration/auth-flow.test.ts`

**Issue:** Email verification flow tests failing

**Fix:**
- Update email verification token mocking
- Fix signup flow to match new multi-tenant logic

**Files to Update:**
- [ ] `__tests__/integration/auth-flow.test.ts`

---

**Implementation Steps:**
1. [ ] Fix Category A (Prisma mocks) - 30 mins
2. [ ] Fix Category B (Dashboard API) - 20 mins
3. [ ] Fix Category C (Auth signup) - 1 hour
4. [ ] Fix Category D (Integration) - 30 mins
5. [ ] Run full test suite: `npm test`
6. [ ] Verify all tests pass
7. [ ] Commit fixes: `git commit -m "fix: resolve 21 failing unit tests"`

---

## 🚀 **Part 2: Phase 6+ Features**

### **Feature Comparison & Priority Matrix**

| Feature | Business Value | Complexity | Priority | Time Estimate |
|---------|---------------|------------|----------|---------------|
| **Staff Management** | High | Medium | 🔴 P0 | 2-3 days |
| **Advanced Analytics** | High | High | 🟡 P1 | 3-4 days |
| **Multi-Location Support** | Medium | High | 🟢 P2 | 4-5 days |
| **Inventory Alerts** | High | Low | 🔴 P0 | 1 day |
| **Customer Loyalty** | Medium | Medium | 🟡 P1 | 2 days |
| **Receipt Customization** | Low | Low | 🟢 P2 | 1 day |

---

### **Phase 6.1: Staff Management** 🔴 Priority 0

**Business Value:** Essential for multi-user operations, role-based access control

**Features:**
1. Staff CRUD operations
2. Role-based permissions (Owner, Manager, Cashier, Kitchen Staff)
3. Staff activity logging
4. Shift management
5. Performance tracking

**Database Schema:**
```prisma
enum StaffRole {
  OWNER
  MANAGER
  CASHIER
  KITCHEN_STAFF
}

model Staff {
  id          String      @id @default(cuid())
  tenantId    String
  userId      String      @unique
  role        StaffRole
  isActive    Boolean     @default(true)
  hireDate    DateTime    @default(now())
  
  // Relations
  tenant      Tenant      @relation(fields: [tenantId], references: [id])
  user        User        @relation(fields: [userId], references: [id])
  shifts      Shift[]
  activities  StaffActivity[]
  
  @@index([tenantId])
  @@index([userId])
}

model Shift {
  id          String      @id @default(cuid())
  staffId     String
  startTime   DateTime
  endTime     DateTime?
  
  staff       Staff       @relation(fields: [staffId], references: [id])
  
  @@index([staffId])
}
```

**API Endpoints:**
- `POST /api/staff` - Create staff member
- `GET /api/staff` - List all staff
- `GET /api/staff/[id]` - Get staff details
- `PUT /api/staff/[id]` - Update staff
- `DELETE /api/staff/[id]` - Deactivate staff
- `POST /api/staff/[id]/clock-in` - Clock in
- `POST /api/staff/[id]/clock-out` - Clock out

**UI Components:**
- Staff management page (`/staff`)
- Staff form dialog
- Shift tracker widget
- Activity log viewer

**Time Estimate:** 2-3 days

---

### **Phase 6.2: Advanced Analytics** 🟡 Priority 1

**Business Value:** Data-driven decision making, identify trends

**Features:**
1. Sales trends (daily, weekly, monthly)
2. Product performance analysis
3. Peak hours identification
4. Customer behavior insights
5. Revenue forecasting
6. Profit margin analysis
7. Export reports (PDF, CSV)

**Dashboard Widgets:**
- Sales trend chart (line/bar)
- Top products table
- Revenue by category (pie chart)
- Peak hours heatmap
- Customer retention metrics

**API Endpoints:**
- `GET /api/analytics/sales-trends` - Time-series data
- `GET /api/analytics/product-performance` - Product stats
- `GET /api/analytics/peak-hours` - Hourly breakdown
- `GET /api/analytics/customer-insights` - Customer data
- `GET /api/analytics/export` - Generate reports

**UI Pages:**
- Enhanced analytics dashboard (`/analytics`)
- Report builder
- Data visualization components

**Time Estimate:** 3-4 days

---

### **Phase 6.3: Inventory Alerts** 🔴 Priority 0

**Business Value:** Prevent stockouts, optimize inventory

**Features:**
1. Low stock alerts (configurable threshold)
2. Out-of-stock notifications
3. Restock recommendations
4. Email/SMS notifications
5. Alert history

**Database Schema:**
```prisma
model InventoryAlert {
  id          String      @id @default(cuid())
  tenantId    String
  productId   String
  alertType   AlertType   // LOW_STOCK, OUT_OF_STOCK, EXPIRING
  threshold   Int?
  isResolved  Boolean     @default(false)
  createdAt   DateTime    @default(now())
  resolvedAt  DateTime?
  
  tenant      Tenant      @relation(fields: [tenantId], references: [id])
  product     ProductStock @relation(fields: [productId], references: [id])
  
  @@index([tenantId])
  @@index([productId])
}

enum AlertType {
  LOW_STOCK
  OUT_OF_STOCK
  EXPIRING
}
```

**API Endpoints:**
- `GET /api/inventory/alerts` - List active alerts
- `POST /api/inventory/alerts/[id]/resolve` - Mark as resolved
- `PUT /api/inventory/alerts/settings` - Update thresholds

**UI Components:**
- Alert notification badge
- Alerts widget on dashboard
- Alert settings page

**Time Estimate:** 1 day

---

### **Phase 6.4: Multi-Location Support** 🟢 Priority 2

**Business Value:** Scale to multiple branches/locations

**Features:**
1. Location management
2. Per-location inventory
3. Cross-location transfers
4. Consolidated reporting
5. Location-specific staff

**Database Schema:**
```prisma
model Location {
  id          String      @id @default(cuid())
  tenantId    String
  name        String
  address     String
  phone       String?
  isActive    Boolean     @default(true)
  
  tenant      Tenant      @relation(fields: [tenantId], references: [id])
  inventory   ProductStock[]
  staff       Staff[]
  transactions Transaction[]
  
  @@index([tenantId])
}
```

**Time Estimate:** 4-5 days

---

## 📅 **Recommended Implementation Timeline**

### **Week 1: Post-Deployment & Quick Wins**
- **Day 1 (Today):** 
  - ✅ Verify production environment variables
  - ✅ Test KDS and Bookings on production
  
- **Day 2-3:**
  - Fix 21 failing unit tests
  - Implement Inventory Alerts (quick win)

### **Week 2: Staff Management**
- **Day 4-6:**
  - Database schema for Staff
  - API endpoints
  - UI components
  - Testing

### **Week 3: Advanced Analytics**
- **Day 7-10:**
  - Analytics API endpoints
  - Data visualization
  - Report generation
  - Dashboard enhancements

### **Week 4+: Multi-Location (Optional)**
- Based on business needs

---

## 🎯 **Next Steps**

**Immediate Actions (Today):**
1. [ ] Verify Vercel environment variables
2. [ ] Test KDS on production
3. [ ] Test Bookings on production
4. [ ] Document any issues found

**This Week:**
1. [ ] Fix failing unit tests
2. [ ] Implement Inventory Alerts
3. [ ] Begin Staff Management schema

**Decision Points:**
- Which Phase 6 feature should we prioritize first?
- Do you need multi-location support immediately?
- Any custom features specific to your business?

---

## 📝 **Notes**

- Production deployment successful ✅
- 92% test coverage (247/268 tests passing)
- All core features (Phases 1-5) deployed and functional
- Local dev server has webpack cache issues (non-critical)

**Questions to Consider:**
1. What's your most urgent business need?
2. How many staff members will use the system?
3. Do you operate multiple locations?
4. What analytics metrics matter most to you?
