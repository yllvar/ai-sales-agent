# HitPay Platform Integration: Multi-Tenant Strategy & implementation Plan

## 1. Executive Summary
This document outlines the architecture, current state, and future roadmap for the HitPay payment integration within the **syncPOS** multi-tenant ecosystem. Currently, syncPOS operates on a **Platform-Owned Gateway** model, where all tenant transactions are processed through a central HitPay account.

## 2. Architecture Overview: Platform Gateway Model
In this model, syncPOS acts as the **Merchant of Record (MoR)** for all sub-tenants.

- **Centralized Gateway:** All payments use a single `HITPAY_API_KEY` and `HITPAY_SALT`.
- **Dynamic Attribution:** Tenants are identified via the `purpose` field in HitPay and `tenantId` in the local database.
- **Webhook Hub:** A central endpoint receives notifications and routes them to the correct transaction/tenant.

## 3. Technical Audit & Gap Analysis
Based on the current codebase audit, the following gaps have been identified:

| Gap ID | Category | Description | Status |
| :--- | :--- | :--- | :--- |
| **G-01** | **Redundancy** | Two conflicting webhook routes with different parsing logic. | ✅ **RESOLVED** (Consolidated in `lib/payments/hitpay-processor.ts`) |
| **G-02** | **Isolation** | Reference number collision risk. | ✅ **RESOLVED** (New `SP-[TENANT]-[TX]-[TIME]` format) |
| **G-03** | **Financial** | Lack of a "Tenant Ledger" to track platform fees. | ✅ **RESOLVED** (Database schema + Fee Calculator + Admin LEDGER) |
| **G-04** | **Regional** | Hardcoded to `MYR` currency. | ⚠️ **PARTIAL** (Still default MYR, but logic is ready) |
| **G-05** | **Settlement** | Manual payout tracking is error-prone. | ✅ **RESOLVED** (Payout Engine + Settlement UI) |
| **G-06** | **Compliance**| No consolidated SST liability reporting. | ❌ **OPEN** (Need platform-wide tax aggregate view) |
| **G-07** | **Refunds**   | Fees not adjusted for partial/full refunds. | ❌ **OPEN** (Fees are currently locked in at payment time) |
| **G-08** | **Bank Info** | No place to store tenant bank details. | ✅ **RESOLVED** (Added to Tenant model) |

---

## 4. Implementation Roadmap

### Phase 1: Stabilization & Security (Completed ✅)
*Goal: Remove redundancy and ensure 100% tenant isolation.*
- [x] **Action 1.1:** Consolidate webhooks into a single idempotent handler supporting JSON and Form Data.
- [x] **Action 1.2:** Implement Tenant-Safe References: `SP-[TENANT]-[TX]-[RAND]`.
- [x] **Action 1.3:** Standardize on a single database client (`prisma`).

### Phase 2: Platform Fee Management (Completed ✅)
*Goal: Automated tracking of commissions and gateway fees.*
- [x] **Action 2.1:** Update the `Payment` model to include `platformFee`, `netAmount`, `gatewayFee`, and `platformFeeSst`.
- [x] **Action 2.2:** Add fee configuration fields to the `Tenant` model (`platformFeeRate`, `platformFixedFee`, `platformMinFee`).
- [x] **Action 2.3:** Implement `calculateTransactionFees` and `estimateGatewayFee` utilities.
- [x] **Verified:** Tested via `simulate-hitpay-webhook.ts` and Vitest suite.

### Phase 3: Financial Reporting & Settlement (Completed ✅)
*Goal: Transparency for tenants and automated payouts.*
- [x] **Action 3.1:** Create Platform Analytics API (`/api/admin/stats`) and Admin Dashboard financials.
- [x] **Action 3.2:** Build a "Merchant Ledger" view in the transaction records.
- [x] Reporting: Weekly/Monthly financial reports for merchants.
- [x] Settlement UI: Admin dashboard for finalizing and tracking payouts.
- [x] **Action 3.3:** Detailed "Payouts" table to track actual bank transfers.
- [x] **Action 3.4:** Automated payout reconciliation via `payout-engine.ts`.

### Phase 4: Optimization & Compliance (Planned ✨)
*Goal: Scalability and professional financial audits.*
- [ ] **Action 4.1:** **SST Liability Dashboard**: A dedicated view for admins to see total tax to be remitted (6% of all platform fees).
- [ ] **Action 4.2:** **Refund Fee Logic**: Automatic reversal or "Credit Note" generation for platform fees when a refund is processed.
- [ ] **Action 4.3:** **Bank Batch Export**: Generate CSV/XML bank files (e.g., CIMB/Maybank format) from finalized Payouts.
- [ ] **Action 4.4:** **Tenant Bank UI**: Allow merchants to input their own payout details in their dashboard.
- [ ] **Action 4.5:** **Idempotency Hardening**: Use Redis distributed locks for webhook processing to prevent race conditions on bulk notifications.

---

## 5. Execution Plan (Step-by-Step)

### Step 1: Webhook Consolidation
1.  Create `lib/payments/hitpay-processor.ts` as a shared utility for processing payloads.
2.  Decommission `/api/payments/webhook` (FormData version).
3.  Update `/api/webhooks/hitpay` to handle various payload formats and use the shared processor.

### Step 2: Reference Number Upgrades
1.  Modify `lib/hitpay.ts` -> `generatePaymentReference`:
    ```typescript
    export function generatePaymentReference(tenantId: string, transactionId: string): string {
      const tenantShort = tenantId.slice(-4).toUpperCase();
      const txShort = transactionId.slice(-8).toUpperCase();
      return `SP-${tenantShort}-${txShort}-${Date.now().toString(36).toUpperCase()}`;
    }
    ```
2.  Update the webhook search logic to use the full reference number for a `unique` match instead of `endsWith`.

### Step 3: Ledger Implementation
1.  Modify `prisma/schema.prisma` to add financial tracking:
    ```prisma
    model Payment {
      // ... existing fields ...
      gatewayFee    Decimal? @db.Decimal(10, 2)
      platformFee   Decimal? @db.Decimal(10, 2)
      netAmount     Decimal? @db.Decimal(10, 2)
    }
    ```

---

## 6. Security & Compliance
- **HMAC Verification:** All webhooks MUST pass signature verification using the `HITPAY_SALT`.
- **Idempotency:** The system must check `processedAt` on the `WebhookEvent` model to prevent double-crediting orders.
- **Encryption:** (Required for Phase 3) If tenant keys are ever stored, they must be encrypted at rest using AES-256.

## 7. Execution Timeline
- **Phase 1:** 2 Days (Code Cleanup & Refactoring)
- **Phase 2:** 3 Days (Fee Logic & DB Migration)
- **Phase 3:** 5 Days (Ledger UI & Reporting)

---
**Approved by:** syncPOS Engineering Team  
**Date:** 2025-12-21
