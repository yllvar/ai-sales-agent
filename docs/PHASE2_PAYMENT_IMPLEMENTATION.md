# Phase 2: Payment Processing Implementation Plan

**Document Version:** 1.0  
**Created:** December 9, 2025  
**Payment Gateway:** HitPay Malaysia  
**Status:** 📋 Planning → Ready to Implement

---

## Table of Contents

1. [Overview](#overview)
2. [Week 4: Payment Infrastructure](#week-4-payment-infrastructure)
3. [Week 5: In-App Payment UI](#week-5-in-app-payment-ui)
4. [Week 6: E-Wallet & QR Payments](#week-6-e-wallet--qr-payments)
5. [Database Schema](#database-schema)
6. [API Routes](#api-routes)
7. [Testing Plan](#testing-plan)

---

## Overview

### Goals

1. **Cash Payments** - Handle cash with change calculation
2. **Card Payments** - Integrate HitPay for card processing
3. **E-Wallet Payments** - TnG, GrabPay, SPayLater via HitPay
4. **DuitNow QR** - Generate and display QR codes for payment
5. **Payment Tracking** - Record all payment methods and status

### Payment Methods Supported

| Method | Type | Priority | Implementation |
|--------|------|----------|----------------|
| Cash | In-app | 🔴 Week 4 | Built-in calculation |
| Credit/Debit Card | HitPay | 🔴 Week 4 | HitPay Payment Request |
| Touch 'n Go | HitPay | 🟡 Week 6 | HitPay Payment Request |
| GrabPay | HitPay | 🟡 Week 6 | HitPay Payment Request |
| SPayLater | HitPay | 🟡 Week 6 | HitPay Payment Request |
| DuitNow QR | HitPay | 🟡 Week 6 | HitPay QR Code API |

### Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        syncPos Frontend                           │
├──────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  Cash Modal │  │ Card Modal  │  │  E-Wallet / QR Modal   │  │
│  │  (Built-in) │  │  (HitPay)   │  │      (HitPay)          │  │
│  └──────┬──────┘  └──────┬──────┘  └───────────┬─────────────┘  │
│         │                │                      │                 │
│         ▼                ▼                      ▼                 │
│  ┌──────────────────────────────────────────────────────────────┐│
│  │               Payment Service (lib/payment.ts)                ││
│  └──────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                      syncPos Backend (API)                        │
├──────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │ /api/payments   │  │ /api/payments   │  │ /api/payments   │  │
│  │     /cash       │  │    /create      │  │    /webhook     │  │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘  │
│           │                    │                     │           │
│           ▼                    ▼                     ▼           │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              HitPay Client (lib/hitpay.ts)                   ││
│  └─────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   HitPay API    │
                    │  (External)     │
                    └─────────────────┘
```

---

## Week 4: Payment Infrastructure

### Day 1-2: Database Schema & HitPay Client

#### Task 4.1.1: Update Prisma Schema

**File:** `prisma/schema.prisma`

Add payment-related models:

```prisma
enum PaymentMethod {
  CASH
  CARD
  TNG           // Touch 'n Go
  GRABPAY
  SPAYLATER
  DUITNOW_QR
  FPX
  OTHER
}

enum PaymentStatus {
  PENDING       // Payment initiated
  PROCESSING    // Waiting for gateway
  COMPLETED     // Successfully paid
  FAILED        // Payment failed
  REFUNDED      // Money returned
  CANCELLED     // User cancelled
}

model Payment {
  id              String        @id @default(cuid())
  tenantId        String
  transactionId   String        
  
  // Payment details
  method          PaymentMethod
  status          PaymentStatus @default(PENDING)
  amount          Decimal       @db.Decimal(10, 2)
  currency        String        @default("MYR")
  
  // Cash payment specific
  amountReceived  Decimal?      @db.Decimal(10, 2)
  change          Decimal?      @db.Decimal(10, 2)
  
  // HitPay specific
  hitpayPaymentId String?       @unique
  hitpayReference String?
  paymentUrl      String?       // Redirect URL for online payments
  qrCodeData      String?       // QR code for DuitNow
  
  // Metadata
  failureReason   String?
  metadata        Json?         // Additional gateway data
  
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  completedAt     DateTime?
  
  // Relations
  tenant          Tenant        @relation(fields: [tenantId], references: [id])
  transaction     Transaction   @relation(fields: [transactionId], references: [id])
  
  @@index([tenantId])
  @@index([transactionId])
  @@index([hitpayPaymentId])
  @@index([status])
}
```

Update Transaction model to include payment relation:

```prisma
model Transaction {
  // ... existing fields
  
  // Add this relation
  payments        Payment[]
  
  // Add payment status helpers
  isPaid          Boolean       @default(false)
  paidAt          DateTime?
}
```

**Checklist:**
- [ ] Add PaymentMethod enum
- [ ] Add PaymentStatus enum  
- [ ] Add Payment model
- [ ] Update Transaction model
- [ ] Run `npx prisma db push`
- [ ] Run `npx prisma generate`

---

#### Task 4.1.2: Create HitPay API Client

**File:** `lib/hitpay.ts`

```typescript
// HitPay API Client for syncPos
// Documentation: https://hit-pay.com/docs.html

interface HitPayConfig {
  apiKey: string;
  salt: string;
  environment: 'sandbox' | 'production';
}

interface CreatePaymentRequest {
  amount: number;
  currency?: string;
  email?: string;
  name?: string;
  phone?: string;
  purpose: string;
  reference_number: string;
  redirect_url?: string;
  webhook?: string;
  allow_repeated_payments?: boolean;
  expires_after?: string;
}

interface HitPayPaymentResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  amount: string;
  currency: string;
  status: string;
  purpose: string;
  reference_number: string;
  payment_methods: string[];
  url: string;
  redirect_url: string;
  webhook: string;
  send_email: boolean;
  allow_repeated_payments: boolean;
  expiry_date: string;
  created_at: string;
  updated_at: string;
}

interface HitPayWebhookPayload {
  payment_id: string;
  payment_request_id: string;
  phone: string;
  amount: string;
  currency: string;
  status: string;
  reference_number: string;
  hmac: string;
}
```

**Functions to implement:**
- [ ] `createPaymentRequest()` - Create HitPay payment
- [ ] `getPaymentStatus()` - Check payment status
- [ ] `verifyWebhookSignature()` - Validate webhook HMAC
- [ ] `generateQRCode()` - For DuitNow QR
- [ ] `cancelPayment()` - Cancel pending payment
- [ ] `refundPayment()` - Process refunds

---

#### Task 4.1.3: Create Payment Configuration

**File:** `lib/payment-config.ts`

```typescript
export const PAYMENT_CONFIG = {
  // Supported payment methods per type
  methods: {
    IN_STORE: ['CASH', 'CARD', 'TNG', 'GRABPAY', 'DUITNOW_QR'],
    ONLINE: ['CARD', 'TNG', 'GRABPAY', 'SPAYLATER', 'FPX'],
  },
  
  // Display names
  methodNames: {
    CASH: 'Cash',
    CARD: 'Credit/Debit Card',
    TNG: "Touch 'n Go",
    GRABPAY: 'GrabPay',
    SPAYLATER: 'SPayLater',
    DUITNOW_QR: 'DuitNow QR',
    FPX: 'Online Banking (FPX)',
  },
  
  // Icons (lucide-react)
  methodIcons: {
    CASH: 'Banknote',
    CARD: 'CreditCard',
    TNG: 'Wallet',
    GRABPAY: 'Smartphone',
    SPAYLATER: 'Clock',
    DUITNOW_QR: 'QrCode',
    FPX: 'Building2',
  },
  
  // Currency
  defaultCurrency: 'MYR',
  currencySymbol: 'RM',
  
  // Timeouts
  paymentTimeout: 15 * 60 * 1000, // 15 minutes
  qrCodeTimeout: 5 * 60 * 1000,   // 5 minutes
};
```

---

### Day 3-4: Cash Payment Implementation

#### Task 4.2.1: Cash Payment API Route

**File:** `app/api/payments/cash/route.ts`

```typescript
// POST /api/payments/cash
// Body: { transactionId, amountReceived }
// Response: { payment, change }
```

**Logic:**
1. Validate transaction exists and belongs to tenant
2. Validate amountReceived >= transaction total
3. Calculate change
4. Create Payment record with method=CASH, status=COMPLETED
5. Update Transaction as paid
6. Return payment details

**Checklist:**
- [ ] Create route file
- [ ] Implement tenant verification
- [ ] Implement change calculation
- [ ] Create Payment record
- [ ] Update Transaction.isPaid
- [ ] Return receipt data

---

#### Task 4.2.2: Cash Payment Modal Component

**File:** `components/payment/CashPaymentModal.tsx`

**Features:**
- [ ] Display order total prominently
- [ ] Number pad for entering received amount
- [ ] Quick amount buttons (RM5, RM10, RM20, RM50, RM100)
- [ ] Real-time change calculation
- [ ] "Exact Amount" button
- [ ] Confirm payment button (disabled if amount < total)
- [ ] Cancel button
- [ ] Success animation on completion
- [ ] Print receipt option

**UI Mockup:**
```
┌─────────────────────────────────────┐
│          💵 Cash Payment            │
├─────────────────────────────────────┤
│                                     │
│   Order Total:        RM 45.50      │
│                                     │
│   Amount Received:    RM 50.00      │
│                                     │
│   Change:             RM  4.50      │
│                                     │
├─────────────────────────────────────┤
│  [RM5] [RM10] [RM20] [RM50] [RM100] │
├─────────────────────────────────────┤
│  ┌─────┬─────┬─────┐               │
│  │  1  │  2  │  3  │               │
│  ├─────┼─────┼─────┤               │
│  │  4  │  5  │  6  │  [EXACT]      │
│  ├─────┼─────┼─────┤               │
│  │  7  │  8  │  9  │               │
│  ├─────┼─────┼─────┤               │
│  │  .  │  0  │  ⌫  │               │
│  └─────┴─────┴─────┘               │
├─────────────────────────────────────┤
│  [Cancel]        [✓ Confirm Payment]│
└─────────────────────────────────────┘
```

---

### Day 5: Card Payment (HitPay)

#### Task 4.3.1: Create Payment Request API

**File:** `app/api/payments/create/route.ts`

```typescript
// POST /api/payments/create
// Body: { transactionId, method, customerEmail?, customerPhone? }
// Response: { paymentUrl, paymentId }
```

**Logic:**
1. Validate transaction belongs to tenant
2. Call HitPay createPaymentRequest
3. Create Payment record with status=PENDING
4. Return HitPay payment URL
5. Frontend redirects or shows in iframe

---

#### Task 4.3.2: Payment Webhook Handler

**File:** `app/api/payments/webhook/route.ts`

```typescript
// POST /api/payments/webhook
// Called by HitPay when payment status changes
```

**Logic:**
1. Verify HMAC signature using salt
2. Parse webhook payload
3. Find Payment by hitpayPaymentId
4. Update Payment status
5. If COMPLETED: Update Transaction.isPaid
6. Log payment event
7. Return 200 OK

**Security:**
- [ ] Verify HMAC signature
- [ ] Validate payment_id exists
- [ ] Check amount matches
- [ ] Idempotency (don't process twice)

---

#### Task 4.3.3: Payment Status Check API

**File:** `app/api/payments/[id]/route.ts`

```typescript
// GET /api/payments/[id]
// Returns current payment status
```

**For polling payment status in UI**

---

### Day 6-7: Checkout Flow Integration

#### Task 4.4.1: Payment Selection Modal

**File:** `components/payment/PaymentMethodModal.tsx`

```
┌─────────────────────────────────────┐
│        Select Payment Method        │
├─────────────────────────────────────┤
│                                     │
│  Total: RM 45.50                    │
│                                     │
│  ┌─────────────────────────────────┐│
│  │ 💵 Cash                      → ││
│  └─────────────────────────────────┘│
│  ┌─────────────────────────────────┐│
│  │ 💳 Credit/Debit Card         → ││
│  └─────────────────────────────────┘│
│  ┌─────────────────────────────────┐│
│  │ 📱 E-Wallet (TnG, GrabPay)   → ││
│  └─────────────────────────────────┘│
│  ┌─────────────────────────────────┐│
│  │ 📲 DuitNow QR                → ││
│  └─────────────────────────────────┘│
│                                     │
│           [Cancel Order]            │
└─────────────────────────────────────┘
```

---

#### Task 4.4.2: Update Order Flow

**File:** `components/order/components/detail.tsx`

Modify checkout button to:
1. Show payment method selection modal
2. Handle each payment type appropriately
3. Show payment status while processing
4. Show receipt on completion

---

## Week 5: In-App Payment UI

### Day 8-9: Payment Processing States

#### Task 5.1.1: Payment Processing Modal

**File:** `components/payment/PaymentProcessingModal.tsx`

States to handle:
- [ ] `PENDING` - Waiting for customer
- [ ] `PROCESSING` - Payment in progress
- [ ] `COMPLETED` - Success with receipt
- [ ] `FAILED` - Error with retry option
- [ ] `CANCELLED` - User cancelled
- [ ] `TIMEOUT` - Payment expired

---

#### Task 5.1.2: Receipt Component

**File:** `components/receipt/Receipt.tsx`

Display after successful payment:
- [ ] Transaction ID
- [ ] Date/Time
- [ ] Items with quantities
- [ ] Subtotal
- [ ] Tax (if applicable)
- [ ] Total
- [ ] Payment method
- [ ] Amount paid
- [ ] Change (if cash)
- [ ] Print button
- [ ] Email receipt option

---

### Day 10-11: Transaction History Enhancement

#### Task 5.2.1: Update Records Page

Show payment information in transaction records:
- [ ] Payment method icon
- [ ] Payment status badge
- [ ] Paid/Unpaid filter

---

#### Task 5.2.2: Transaction Detail with Payment

**File:** `app/(root)/records/[id]/page.tsx`

Add payment section:
- [ ] Payment method used
- [ ] Payment status
- [ ] HitPay reference (if applicable)
- [ ] Refund button (for OWNER role)

---

### Day 12-13: Settings & Configuration

#### Task 5.3.1: Payment Settings Page

**File:** `app/(root)/settings/payments/page.tsx`

Allow OWNER to configure:
- [ ] Enable/disable payment methods
- [ ] View HitPay connection status
- [ ] Test connection button
- [ ] Default payment method

---

## Week 6: E-Wallet & QR Payments

### Day 14-15: E-Wallet Integration

#### Task 6.1.1: E-Wallet Payment Modal

**File:** `components/payment/EWalletPaymentModal.tsx`

For TnG, GrabPay, SPayLater:
- [ ] Select e-wallet type
- [ ] Generate HitPay payment URL
- [ ] Show QR code for scanning
- [ ] Poll for payment status
- [ ] Handle timeout

---

### Day 16-17: DuitNow QR

#### Task 6.2.1: DuitNow QR Modal

**File:** `components/payment/DuitNowQRModal.tsx`

- [ ] Generate DuitNow QR code via HitPay
- [ ] Display large QR code for scanning
- [ ] Show countdown timer
- [ ] Auto-refresh when expired
- [ ] Poll for payment completion

---

### Day 18-19: Testing & Polish

#### Task 6.3.1: End-to-End Testing

Test scenarios:
- [ ] Cash payment with exact amount
- [ ] Cash payment with change
- [ ] Card payment success
- [ ] Card payment failure
- [ ] Card payment cancellation
- [ ] E-wallet payment
- [ ] DuitNow QR payment
- [ ] Payment timeout handling
- [ ] Webhook reliability

---

## Database Schema Summary

```prisma
// Add to schema.prisma

enum PaymentMethod {
  CASH
  CARD
  TNG
  GRABPAY
  SPAYLATER
  DUITNOW_QR
  FPX
  OTHER
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
  CANCELLED
}

model Payment {
  id              String        @id @default(cuid())
  tenantId        String
  transactionId   String        
  method          PaymentMethod
  status          PaymentStatus @default(PENDING)
  amount          Decimal       @db.Decimal(10, 2)
  currency        String        @default("MYR")
  amountReceived  Decimal?      @db.Decimal(10, 2)
  change          Decimal?      @db.Decimal(10, 2)
  hitpayPaymentId String?       @unique
  hitpayReference String?
  paymentUrl      String?
  qrCodeData      String?
  failureReason   String?
  metadata        Json?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  completedAt     DateTime?
  
  tenant          Tenant        @relation(fields: [tenantId], references: [id])
  transaction     Transaction   @relation(fields: [transactionId], references: [id])
  
  @@index([tenantId])
  @@index([transactionId])
  @@index([hitpayPaymentId])
  @@index([status])
}
```

---

## API Routes Summary

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/payments/cash` | POST | Process cash payment |
| `/api/payments/create` | POST | Create HitPay payment request |
| `/api/payments/[id]` | GET | Get payment status |
| `/api/payments/webhook` | POST | HitPay webhook handler |
| `/api/payments/refund` | POST | Process refund (OWNER only) |

---

## Testing Plan

### Unit Tests
- [ ] HitPay client functions
- [ ] HMAC signature verification
- [ ] Change calculation
- [ ] Payment validation

### Integration Tests
- [ ] Cash payment flow
- [ ] Card payment flow (sandbox)
- [ ] Webhook processing
- [ ] Transaction status updates

### E2E Tests
- [ ] Complete checkout with cash
- [ ] Complete checkout with card (sandbox)
- [ ] Payment failure handling
- [ ] Receipt generation

---

## Files to Create

| File | Purpose |
|------|---------|
| `lib/hitpay.ts` | HitPay API client |
| `lib/payment-config.ts` | Payment configuration |
| `app/api/payments/cash/route.ts` | Cash payment handler |
| `app/api/payments/create/route.ts` | Create payment request |
| `app/api/payments/[id]/route.ts` | Get payment status |
| `app/api/payments/webhook/route.ts` | Webhook handler |
| `app/api/payments/refund/route.ts` | Refund handler |
| `components/payment/PaymentMethodModal.tsx` | Payment selection |
| `components/payment/CashPaymentModal.tsx` | Cash payment UI |
| `components/payment/CardPaymentModal.tsx` | Card payment UI |
| `components/payment/EWalletPaymentModal.tsx` | E-wallet UI |
| `components/payment/DuitNowQRModal.tsx` | DuitNow QR UI |
| `components/payment/PaymentProcessingModal.tsx` | Processing states |
| `components/receipt/Receipt.tsx` | Receipt display |

---

## Timeline Summary

| Week | Focus | Key Deliverables |
|------|-------|------------------|
| **Week 4** | Infrastructure | Schema, HitPay client, Cash payments, Card payments |
| **Week 5** | UI Polish | Payment modals, Processing states, Receipts |
| **Week 6** | E-Wallets | TnG, GrabPay, DuitNow QR, Testing |

---

## ✅ PHASE 2 WEEK 4 COMPLETE

All payment infrastructure and UI components have been implemented!

---

## Implementation Summary

1. ✅ HitPay account created
2. ✅ API credentials configured
3. ✅ Database schema updated (Payment model, enums, indexes)
4. ✅ HitPay client implemented (`lib/hitpay.ts`)
5. ✅ Payment configuration created (`lib/payment-config.ts`)
6. ✅ Cash payment API route (`/api/payments/cash`)
7. ✅ Cash payment modal UI (`CashPaymentModal.tsx`)
8. ✅ Card payment flow (HitPay integration)
9. ✅ Payment method selection modal (`PaymentMethodModal.tsx`)
10. ✅ Integrated into checkout flow (`detail.tsx`)
11. ✅ E-Wallet payments (`EWalletPaymentModal.tsx`)
12. ✅ DuitNow QR payments (`DuitNowQRModal.tsx`)

---

## Progress Tracker

### Day 1-2: Database Schema & HitPay Client ✅ COMPLETE

- [x] Add PaymentMethod enum
- [x] Add PaymentStatus enum (with EXPIRED)
- [x] Add Payment model
- [x] Update Transaction model (isPaid, paidAt, payments relation)
- [x] Run `npx prisma db push`
- [x] Run `npx prisma generate`
- [x] Create `lib/hitpay.ts` with full API client
- [x] Create `lib/payment-config.ts` with configuration

### Day 3-4: Cash Payment ✅ COMPLETE

- [x] POST `/api/payments/cash` - Process cash payments
- [x] `CashPaymentModal.tsx` - Cash payment UI with numpad
- [x] Quick amount buttons (RM5, RM10, RM20, RM50, RM100, RM200)
- [x] Real-time change calculation
- [x] Success animation with receipt

### Day 5: Card Payment (HitPay) ✅ COMPLETE

- [x] POST `/api/payments/create` - Create HitPay payment request
- [x] POST `/api/payments/webhook` - Handle HitPay callbacks
- [x] GET `/api/payments/[id]` - Check payment status
- [x] `CardPaymentModal.tsx` - Card payment UI
- [x] HMAC signature verification
- [x] Status polling with countdown timer
- [x] Payment expiry handling

### Day 6-7: Checkout Flow & E-Wallets ✅ COMPLETE

- [x] `PaymentMethodModal.tsx` - Payment type selection
- [x] `EWalletPaymentModal.tsx` - TnG, GrabPay, SPayLater
- [x] `DuitNowQRModal.tsx` - QR code with timer
- [x] Integrated into `detail.tsx` checkout flow
- [x] New "Checkout" button with payment modal
- [x] Currency formatting (RM)
- [x] Updated tax display

### Files Created

| File | Status | Description |
|------|--------|-------------|
| `lib/hitpay.ts` | ✅ Done | HitPay API client with all methods |
| `lib/payment-config.ts` | ✅ Done | Payment configuration & helpers |
| `app/api/payments/cash/route.ts` | ✅ Done | Cash payment handler |
| `app/api/payments/create/route.ts` | ✅ Done | Create HitPay payment request |
| `app/api/payments/webhook/route.ts` | ✅ Done | HitPay webhook handler |
| `app/api/payments/[id]/route.ts` | ✅ Done | Payment status endpoint |
| `components/payment/CashPaymentModal.tsx` | ✅ Done | Cash payment UI |
| `components/payment/CardPaymentModal.tsx` | ✅ Done | Card payment UI |
| `components/payment/EWalletPaymentModal.tsx` | ✅ Done | E-wallet payment UI |
| `components/payment/DuitNowQRModal.tsx` | ✅ Done | DuitNow QR payment UI |
| `components/payment/PaymentMethodModal.tsx` | ✅ Done | Payment selection modal |
| `components/payment/index.ts` | ✅ Done | Component exports |

---

## Week 5: Payment UI Polish ✅ COMPLETE

### Completed Tasks

- [x] Payment processing states/animations (`PaymentProcessingAnimation.tsx`)
- [x] Receipt component enhancements (`Receipt.tsx`)
- [x] Transaction history with payment info (TableBody/TableHead updated)
- [x] Payment settings page (`PaymentSettingsCard.tsx`)

### Files Created

| File | Status | Description |
|------|--------|-------------|
| `components/receipt/Receipt.tsx` | ✅ Done | Enhanced printable receipt |
| `components/receipt/index.ts` | ✅ Done | Receipt exports |
| `components/setting/components/PaymentSettingsCard.tsx` | ✅ Done | Payment method toggle settings |
| `components/payment/PaymentProcessingAnimation.tsx` | ✅ Done | Processing states & animations |
| `components/ui/switch.tsx` | ✅ Done | Switch component (shadcn) |

### Updated Files

| File | Changes |
|------|---------|
| `data/records.ts` | Added payment info to query |
| `components/tablerecords/components/TableBody.tsx` | Payment method & status columns |
| `components/tablerecords/components/TableHead.tsx` | New column headers |
| `components/tablerecords/table.tsx` | Updated data interface |
| `components/setting/setting.tsx` | Added PaymentSettingsCard |

---

## Week 6: Testing & Deployment 🔄 IN PROGRESS

### Completed Tasks

- [x] End-to-end test framework (`__e2e__/helpers/payment.ts`)
- [x] Payment test suite (`__e2e__/tests/payment/payment-flow.spec.ts`)
- [x] Webhook test suite (`__e2e__/tests/payment/webhook.spec.ts`)
- [ ] Sandbox payment testing (requires HitPay sandbox credentials)
- [ ] Production deployment

### E2E Test Cases Created

| Test ID | Description | Status |
|---------|-------------|--------|
| PAY-001 | Cash payment with exact amount | ✅ Ready |
| PAY-002 | Cash payment with change calculation | ✅ Ready |
| PAY-003 | Cash payment with quick amount buttons | ✅ Ready |
| PAY-004 | Payment modal displays correctly | ✅ Ready |
| PAY-005 | Can cancel payment and return to order | ✅ Ready |
| PAY-006 | Cash numpad input works correctly | ✅ Ready |
| PAY-007 | Completed payment appears in records | ✅ Ready |

### Webhook Test Cases

| Test ID | Description | Status |
|---------|-------------|--------|
| WH-001 | Webhook rejects invalid signature | ⏸️ Skip (needs integration) |
| WH-002 | Webhook handles completed status | ⏸️ Skip (needs integration) |
| WH-003 | Webhook is idempotent | ⏸️ Skip (needs integration) |
| WH-004 | HMAC signature generation is correct | ✅ Ready |
| WH-005 | Mock payload generation works | ✅ Ready |

### Files Created

| File | Description |
|------|-------------|
| `__e2e__/helpers/payment.ts` | Payment helper functions for E2E |
| `__e2e__/tests/payment/payment-flow.spec.ts` | Payment flow test suite (7 tests) |
| `__e2e__/tests/payment/webhook.spec.ts` | Webhook reliability tests (5 tests) |

### Files Updated

| File | Changes |
|------|---------|
| `__e2e__/helpers/order.ts` | Added `completeCheckoutWithPayment()` |

---

## Running Tests

```bash
# Run ALL E2E tests
npm run test:e2e

# Run payment flow tests only
npx playwright test payment-flow

# Run webhook tests only
npx playwright test webhook

# Run with Playwright UI (visual debugging)
npm run test:e2e:ui

# Run with headed browser (see the browser)
npx playwright test --headed

# Generate test report
npm run test:e2e:report
```

---

## Remaining Tasks

### For Production Deployment

1. **Configure HitPay Production Credentials**
   ```bash
   # In .env.production
   HITPAY_API_KEY=your_production_key
   HITPAY_SALT=your_production_salt
   HITPAY_ENV=production
   ```

2. **Set Webhook URL in HitPay Dashboard**
   - URL: `https://your-domain.com/api/payments/webhook`
   - Enable for: payment.completed, payment.failed

3. **Deploy to Vercel**
   ```bash
   vercel --prod
   ```

4. **Test Production Payments**
   - Test with small real payment
   - Verify webhook receives callback
   - Check payment appears in records

---

*🔄 Week 6 IN PROGRESS - E2E tests complete, pending sandbox testing & deployment*

