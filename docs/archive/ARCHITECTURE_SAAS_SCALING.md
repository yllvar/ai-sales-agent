# SaaS Scaling Architecture & Roadmap (Phase 6-8)

**Overview:**
This document outlines the architectural roadmap to scale the POS platform into a robust Multi-Tenant SaaS capable of supporting 30-50+ tenants, each with their own staff, inventory, and analytics.

**Contextual Engineering Philosophy:**
All features will be built with **Strict Tenant Isolation** as a first principle. Data for one tenant must NEVER be accessible to another. Performance and testability are prioritized before new features.

---

## 🏗️ Phase 6: Multi-User Staff Management (Availability: P0)

**Goal:** Allow Tenant Owners to manage their own workforce with granular permissions.

### 1. Database Schema Extensions

We will enhance the existing `User` and `UserRole` models.

```prisma
// Update existing enum
enum UserRole {
  OWNER         // Full access (Billing, Settings, All Data)
  MANAGER       // Manage Staff, Analytics, Inventory (No Billing)
  CASHIER       // POS & Orders only
  KITCHEN       // KDS only
  UNKNOWN       // Default state
}

// Add Invitation model for secure onboarding
model StaffInvitation {
  id          String    @id @default(cuid())
  tenantId    String
  email       String
  role        UserRole
  token       String    @unique
  expires     DateTime
  status      String    @default("PENDING") // PENDING, ACCEPTED, EXPIRED
  createdAt   DateTime  @default(now())
  
  tenant      Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  @@unique([tenantId, email])
}

// Update User model
model User {
  // ... existing fields
  isActive    Boolean   @default(true) // Soft delete/disable staff
  lastLogin   DateTime?
}
```

### 2. Security & Middleware
- **RBAC Middleware:** Implement `requireRole(['OWNER', 'MANAGER'])` wrapper for API routes.
- **Tenant Context:** Ensure `getTenantContext` validates that the `currentUser.tenantId` matches the requested resource.

### 3. API Endpoints
- `POST /api/staff/invite` - Send email invitation (simulated or real).
- `GET /api/staff` - List all staff for current tenant.
- `PATCH /api/staff/[id]` - specific staff updates (change role, deactivate).
- `DELETE /api/staff/[id]` - Remove staff access.

---

## 📦 Phase 7: Advanced Inventory Control (Availability: P0)

**Goal:** Prevent stockouts and track inventory movement.

### 1. Database Schema Extensions

Enhance `ProductStock` and add logging.

```prisma
model ProductStock {
  // ... existing fields
  lowStockThreshold Int     @default(10) // Alert trigger point
  sku               String? // Barcode scanning support
}

// New Model: Audit Trail
model InventoryLog {
  id          String   @id @default(cuid())
  tenantId    String
  productId   String
  changeAmount Int      // +10 or -5
  reason      String   // "RESTOCK", "SALE", "DAMAGE", "RETURN"
  userId      String   // Who made the change?
  createdAt   DateTime @default(now())

  tenant      Tenant       @relation(fields: [tenantId], references: [id])
  product     ProductStock @relation(fields: [productId], references: [id])
  user        User         @relation(fields: [userId], references: [id])
  
  @@index([tenantId, productId])
}
```

### 2. Logic (Contextual)
- **Auto-Logging:** Every `transaction` completion automatically creates an `InventoryLog` entry for "SALE".
- **Alert System:** Dashboard widget queries `ProductStock` where `stock <= lowStockThreshold`.

---

## 📊 Phase 8: Tenant Analytics (Availability: P1)

**Goal:** Provide actionable insights per tenant.

### 1. New API Aggregations
- **Sales Trends:** Aggregate `Transaction` data by day/week.
- **Top Products:** Aggregate `OnSaleProduct` count by `productId`.
- **Staff Performance:** Aggregate `Transaction` total by `userId`.

---

## 🛠️ Immediate Action Plan (Pre-Implementation)

Before coding Phase 6, we must stabilize the base.

### Task 1: Fix Technical Debt (Test Suite)
**Priority:** Critical
**Why:** We cannot safely refactor Auth/User models if 21 tests are failing.
**Action:** Fix mocking issues in `kds.test.ts`, `reservations.test.ts`, and `signup.test.ts`.

### Task 2: Production Health Check
**Priority:** Critical
**Why:** Verify current multi-tenant isolation works on Vercel.
**Action:** Manual verification of KDS and Booking isolation.

### Task 3: Apply Schema Updates
**Priority:** High
**Why:** Prepare database for Phase 6 & 7.
**Action:** Write migration for `UserRole`, `StaffInvitation`, and `InventoryLog`.

---

## 📅 Roadmap Execution

1.  **Day 1 (Today):** Fix Test Suite & Verify Production.
2.  **Day 2:** Schema Migration (Phase 6 & 7 combined) & API Types.
3.  **Day 3:** Staff Management UI & Integration.
4.  **Day 4:** Inventory Alerts & Logging.
5.  **Day 5:** Analytics Dashboard.

