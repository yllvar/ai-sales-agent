# 💰 HitPay Platform Fee Implementation Summary

**Date**: 2025-12-22  
**Status**: ✅ Production Ready / Verified  
**Feature**: Automated Platform Fees & Multi-Tenant Ledger

## 1. Objective
To implement a "Platform Gateway" model where syncPOS collects payments on behalf of tenants, calculates a service fee (commission + fixed fee + SST), and tracks the net amount owed to the merchant.

## 2. Technical Components

### 🧮 Fee Calculation Engine (`lib/payments/fee-calculator.ts`)
A mathematically verified utility that handles:
- **Base Fee**: `(Amount * Rate%) + FixedFee`
- **Minimum Floor**: Ensures the platform never earns less than a specified minimum per transaction.
- **SST Compliance**: Automatically calculates 6% Service Tax on the *platform fee*.
- **Gateway Cost Estimation**: Compares platform revenue against estimated HitPay costs (e.g., 0.25% for DuitNow QR, 2.5% for Cards).

### ⚙️ Webhook Processor (`lib/payments/hitpay-processor.ts`)
A consolidated, idempotent handler for all HitPay notifications:
- **Tenant Isolation**: Uses the new `SP-[TENANT]-[TX]-[TIME]` reference format to prevent cross-tenant data leaks.
- **Real-time Recording**: Fees are calculated and stored in the database the moment a payment is marked `COMPLETED`.
- **Audit Trail**: Every webhook is logged in the `WebhookEvent` table for reconciliation.

### 🖥️ Administrative UI
- **Per-Tenant Config**: Admins can set custom commercial terms (Rate, Fixed, Min) for each restaurant.
- **Platform Analytics**: A new 5-column financial grid on the Admin Dashboard showing **Total Volume**, **Platform Revenue**, and **Net Profit**.
- **Settlement & Payouts**: Admin can now preview and finalize batch payouts for tenants.
- **History Tracking**: Payout history and linked payments are recorded for full transparency.

### 📊 Merchant Transparency
- **Transaction Ledger**: The merchant's "Records" table now includes a **Net** column.
- **Breakdown Hints**: Merchants can see exactly how much was deducted as a platform fee for every order.

## 3. Verification & Testing

### ✅ Automated Unit Tests
- `fee-calculator.test.ts`: 8 tests covering edge cases, zero-configs, and high-value transactions.
- `hitpay-processor.test.ts`: 4 tests covering idempotency, signature verification, and error handling.

### ✅ End-to-End Simulation
Tested via `scripts/simulate-hitpay-webhook.ts` and `scripts/simulate-payout.ts`:
- **Webhook Scenario**: RM 100.00 sale.
- **Fee Logic**: RM 3.71 total fee (2.5% + RM 1.00 + 6% SST).
- **Payout Case**: 146 orders (RM 6773.80) batched into a single settlement, linked for reconciliation.

## 4. Database Schema Changes
- **Tenant**: Added `platformFeeRate`, `platformFixedFee`, `platformMinFee`, `payoutFee`.
- **Payment**: Added `platformFee`, `platformFeeSst`, `totalFee`, `netAmount`, `gatewayFee`, `payoutId`.
- **Payout**: New model for batch settlements (Period, Gross, Net, Status).

## 5. Next Steps
- [ ] Automated bank transfer integration (API-based bank payouts).
- [ ] Weekly settlement report emails for merchants.
- [ ] Support for multiple currencies (SGD/PHP) for regional expansion.
