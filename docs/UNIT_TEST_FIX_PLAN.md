# Unit Test Fix Plan

**Date:** 2025-12-10
**Objective:** Stabilize unit tests by aligning them with the current multi-tenant architecture.
**Status:** 🟢 Completed

## 1. Infrastructure Setup

The priority is to create reusable mocks for the tenant context system.

- [x] **Create `__mocks__/lib/tenant.ts`**
    - Mocked `getTenantContext` directly in test files using `vi.mock` for better isolation and control per test suite.

## 2. Fix API Route Tests (Critical)

These tests are failing because they fundamentally misunderstand the current code structure (expecting single-tenant logic).

### 2.1. `POST /api/transactions`
- [x] **Target:** `__tests__/unit/api/transactions/route.test.ts`
- [x] **Changes Required:**
    - Mocked `getTenantContext` to return a test `tenantId`.
    - Updated Prisma `create` expectation to include `tenantId`.
    - Mocked Prisma `findUnique` and `create` methods properly.
    - Resolved infinite loop issues in `generateUniqueId`.

### 2.2. `GET /api/shopdata`
- [x] **Target:** `__tests__/unit/api/shopdata/route.test.ts`
- [x] **Changes Required:**
    - Mocked `getTenantContext`.
    - Changed Prisma mock from `findMany` to `findUnique` (scoped by `tenantId`).
    - Updated response assertions to match the single object return type.

### 2.3. `API /api/product`
- [x] **Target:** `__tests__/unit/api/product/route.test.ts`
- [x] **Changes Required:**
    - Updated mocks to scope product queries/mutations to `tenantId`.
    - Fixed validation logic discrepancies.

## 3. General Cleanup

- [x] **Remove Legacy Mocks:** Cleaned up `requireAuth` mocks in updated tests.
- [x] **Run Full Suite:** Executed `npm test` equivalent with 100% pass rate (233 passed).

## 4. Execution Order

1.  Create `__mocks__/lib/tenant.ts` (or inline mocks via `vi.mock`). (Done)
2.  Refactor `shopdata` tests (simpler case). (Done)
3.  Refactor `transactions` tests (complex case with ID generation). (Done)
4.  Verify and fix other API tests. (Done)

## 5. Payment Gateway & Integration
- [x] **New Test:** `__tests__/integration/payment-flow.test.ts`
    - Verified `POST /api/payments/create` logic.
    - Verified `POST /api/payments/webhook` logic (HitPay signature, idempotency).
    - Confirmed multi-tenant strict isolation (cross-tenant payment attempts fail).
- [x] **Verified Transaction Flow:** `__tests__/integration/transaction-flow.test.ts` passing.

## 6. Authentication Multi-Tenancy
- [x] **Analysis:** Identified that `POST /signup` was creating orphaned users without a tenant.
- [x] **Refactor:** Updated `app/api/auth/signup/route.ts` to using `prisma.$transaction`:
    - Create `Tenant` (from new `businessName` field).
    - Create `User` linked to Tenant with `OWNER` role.
    - Create default `ShopData`.
- [x] **Tests:** Updated `__tests__/integration/auth-flow.test.ts` to mock this transaction and verify orphan prevention.
- [x] **Frontend:** Updated `app/auth/signup/page.tsx` to include Business Name input.
