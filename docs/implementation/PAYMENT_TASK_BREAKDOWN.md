# Payment Processing Implementation - Detailed Task Breakdown

**Date:** 2025-12-12  
**Status:** 📋 **READY FOR IMPLEMENTATION**  
**Estimated Duration:** 3-4 weeks  
**Priority:** 🔴 **CRITICAL**

---

## 📊 Overview

**Total Tasks:** 47 tasks across 6 phases  
**Estimated Hours:** 120-160 hours  
**Team Size:** 1-2 developers

---

## Phase 1: Database Schema Updates (2-3 days, 16-24 hours)

### Task 1.1: Update Tenant Model Schema
**File:** `prisma/schema.prisma`  
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Add `stripeSoftwareSubscriptionId` field (String?, unique)
- [ ] Add `stripeSoftwarePriceId` field (String?)
- [ ] Add `softwareSubscriptionStatus` field (String?, default: "inactive")
- [ ] Add `softwareCurrentPeriodEnd` field (DateTime?)
- [ ] Add `stripeAISubscriptionId` field (String?, unique)
- [ ] Add `stripeAIPriceId` field (String?)
- [ ] Add `aiSubscriptionStatus` field (String?, default: "inactive")
- [ ] Add `aiCurrentPeriodEnd` field (DateTime?)
- [ ] Add `monthlyTransactionCount` field (Int, default: 0)
- [ ] Add `monthlyAIInteractionCount` field (Int, default: 0)
- [ ] Add `usageResetDate` field (DateTime?)
- [ ] Add `fairUsageLimit` field (Int?)
- [ ] Add indexes for new subscription fields
- [ ] Mark old fields as deprecated (add comments)

**Acceptance Criteria:**
- Schema compiles without errors
- All new fields have proper types and defaults
- Indexes are created for performance

---

### Task 1.2: Create UsageLog Model
**File:** `prisma/schema.prisma`  
**Estimated Time:** 1.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Create `UsageLog` model
- [ ] Add `id` field (String, @id, @default(cuid()))
- [ ] Add `tenantId` field (String, relation to Tenant)
- [ ] Add `month` field (String, format: "YYYY-MM")
- [ ] Add `transactionCount` field (Int, default: 0)
- [ ] Add `aiInteractionCount` field (Int, default: 0)
- [ ] Add `overageTransactions` field (Int, default: 0)
- [ ] Add `overageCharges` field (Decimal, default: 0)
- [ ] Add `createdAt` and `updatedAt` timestamps
- [ ] Add unique constraint on [tenantId, month]
- [ ] Add index on tenantId
- [ ] Add relation to Tenant model

**Acceptance Criteria:**
- Model compiles without errors
- Unique constraint prevents duplicate month entries
- Relation to Tenant works correctly

---

### Task 1.3: Generate Prisma Client
**Command:** `npx prisma generate`  
**Estimated Time:** 0.5 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Run `npx prisma generate`
- [ ] Verify TypeScript types are generated
- [ ] Check for any type errors in existing code
- [ ] Fix any breaking changes

**Acceptance Criteria:**
- Prisma client generates successfully
- No TypeScript errors
- All existing queries still work

---

### Task 1.4: Create Database Migration
**Command:** `npx prisma migrate dev --name add-dual-subscription-tracking`  
**Estimated Time:** 1 hour  
**Priority:** Critical

**Subtasks:**
- [ ] Review generated migration SQL
- [ ] Verify migration doesn't break existing data
- [ ] Test migration on local database
- [ ] Document migration steps
- [ ] Create rollback plan

**Acceptance Criteria:**
- Migration runs successfully
- Existing data is preserved
- New columns are created
- Indexes are created

---

### Task 1.5: Create Data Migration Script
**File:** `scripts/migrate-subscription-data.ts` (NEW)  
**Estimated Time:** 3 hours  
**Priority:** High

**Subtasks:**
- [ ] Create script to migrate existing subscription data
- [ ] Copy `stripeSubscriptionId` to `stripeSoftwareSubscriptionId`
- [ ] Copy `stripePriceId` to `stripeSoftwarePriceId`
- [ ] Copy `subscriptionStatus` to `softwareSubscriptionStatus`
- [ ] Copy `currentPeriodEnd` to `softwareCurrentPeriodEnd`
- [ ] Set `aiSubscriptionStatus` to "inactive" for all existing tenants
- [ ] Set `fairUsageLimit` based on plan (1500 for PRO, 5000 for ELITE)
- [ ] Initialize `usageResetDate` to first of next month
- [ ] Add logging for each migration
- [ ] Add dry-run mode for testing
- [ ] Add transaction support for rollback

**Acceptance Criteria:**
- Script runs without errors
- All existing tenants have data migrated
- No data loss
- Can be run multiple times safely (idempotent)

---

### Task 1.6: Test Database Changes
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Create test tenant with new schema
- [ ] Verify all fields are accessible
- [ ] Test queries with new fields
- [ ] Test relations work correctly
- [ ] Verify indexes improve query performance
- [ ] Test migration script on test database
- [ ] Verify rollback works

**Acceptance Criteria:**
- All CRUD operations work
- Queries return expected results
- No performance degradation
- Migration is reversible

---

### Task 1.7: Update TypeScript Types
**Files:** Various  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Update tenant type definitions
- [ ] Update API response types
- [ ] Update component prop types
- [ ] Fix any TypeScript errors
- [ ] Update JSDoc comments

**Acceptance Criteria:**
- No TypeScript errors
- All types are accurate
- IntelliSense works correctly

---

### Task 1.8: Update Database Seed Script
**File:** `prisma/seed.ts`  
**Estimated Time:** 1 hour  
**Priority:** Low

**Subtasks:**
- [ ] Update seed script to use new fields
- [ ] Add sample data for dual subscriptions
- [ ] Add sample usage data
- [ ] Test seed script runs successfully

**Acceptance Criteria:**
- Seed script runs without errors
- Creates realistic test data
- Includes all new fields

---

### Task 1.9: Documentation
**File:** `docs/database/SCHEMA_CHANGES.md` (NEW)  
**Estimated Time:** 1 hour  
**Priority:** Medium

**Subtasks:**
- [ ] Document all schema changes
- [ ] Explain new fields and their purpose
- [ ] Document migration process
- [ ] Add examples of queries
- [ ] Document rollback procedure

**Acceptance Criteria:**
- Documentation is clear and complete
- Includes code examples
- Explains rationale for changes

---

## Phase 2: Stripe Product Configuration (2-3 days, 16-24 hours)

### Task 2.1: Create Stripe Products (Test Mode)
**Location:** Stripe Dashboard (Test Mode)  
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Log into Stripe Dashboard (Test Mode)
- [ ] Create Product: "syncPOS Software License"
  - [ ] Set name: "syncPOS Software License"
  - [ ] Set description: "Annual software license for syncPOS platform"
  - [ ] Add metadata: `type: "software", billing: "annual"`
- [ ] Create Product: "syncPOS Pro AI Platform"
  - [ ] Set name: "syncPOS Pro AI Platform"
  - [ ] Set description: "Monthly AI platform fee for Pro tier (5 AI agents)"
  - [ ] Add metadata: `type: "ai", tier: "pro", agents: "5"`
- [ ] Create Product: "syncPOS Elite AI Platform"
  - [ ] Set name: "syncPOS Elite AI Platform"
  - [ ] Set description: "Monthly AI platform fee for Elite tier (6 AI agents)"
  - [ ] Add metadata: `type: "ai", tier: "elite", agents: "6"`
- [ ] Screenshot product IDs for documentation

**Acceptance Criteria:**
- All 3 products created
- Metadata is correct
- Products are in test mode

---

### Task 2.2: Create Stripe Prices (Test Mode)
**Location:** Stripe Dashboard (Test Mode)  
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Create Price for "syncPOS Software License"
  - [ ] Set amount: RM 1,500 (150000 cents)
  - [ ] Set currency: MYR
  - [ ] Set billing period: Yearly
  - [ ] Set recurring: Yes
  - [ ] Copy Price ID: `price_xxxxx`
- [ ] Create Price for "syncPOS Pro AI Platform"
  - [ ] Set amount: RM 300 (30000 cents)
  - [ ] Set currency: MYR
  - [ ] Set billing period: Monthly
  - [ ] Set recurring: Yes
  - [ ] Copy Price ID: `price_xxxxx`
- [ ] Create Price for "syncPOS Elite AI Platform"
  - [ ] Set amount: RM 800 (80000 cents)
  - [ ] Set currency: MYR
  - [ ] Set billing period: Monthly
  - [ ] Set recurring: Yes
  - [ ] Copy Price ID: `price_xxxxx`
- [ ] Document all Price IDs

**Acceptance Criteria:**
- All 3 prices created
- Amounts are correct
- Billing periods are correct
- Price IDs are documented

---

### Task 2.3: Update Environment Variables
**File:** `.env.local`  
**Estimated Time:** 0.5 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Add `STRIPE_PRICE_SOFTWARE_ANNUAL=price_xxxxx`
- [ ] Add `STRIPE_PRICE_AI_PRO_MONTHLY=price_xxxxx`
- [ ] Add `STRIPE_PRICE_AI_ELITE_MONTHLY=price_xxxxx`
- [ ] Add `FAIR_USAGE_PRO_LIMIT=1500`
- [ ] Add `FAIR_USAGE_ELITE_LIMIT=5000`
- [ ] Add `OVERAGE_RATE_PRO=0.05`
- [ ] Add `OVERAGE_RATE_ELITE=0.04`
- [ ] Update `.env.example` with new variables
- [ ] Document in README

**Acceptance Criteria:**
- All variables are set
- Values are correct
- Documentation is updated

---

### Task 2.4: Create Stripe Webhook Endpoint
**Location:** Stripe Dashboard  
**Estimated Time:** 1 hour  
**Priority:** Critical

**Subtasks:**
- [ ] Go to Stripe Dashboard → Developers → Webhooks
- [ ] Add endpoint: `https://your-domain.com/api/webhooks/stripe`
- [ ] Select events to listen to:
  - [ ] `checkout.session.completed`
  - [ ] `invoice.paid`
  - [ ] `invoice.payment_failed`
  - [ ] `customer.subscription.created`
  - [ ] `customer.subscription.updated`
  - [ ] `customer.subscription.deleted`
- [ ] Copy webhook signing secret
- [ ] Add to `.env.local`: `STRIPE_WEBHOOK_SECRET=whsec_xxxxx`
- [ ] Test webhook with Stripe CLI

**Acceptance Criteria:**
- Webhook endpoint is created
- All events are selected
- Signing secret is saved
- Webhook receives test events

---

### Task 2.5: Test Stripe Products
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Create test checkout session with software price only
- [ ] Verify checkout page displays correctly
- [ ] Complete test payment
- [ ] Verify subscription is created
- [ ] Create test checkout with software + AI price
- [ ] Verify both line items appear
- [ ] Complete test payment
- [ ] Verify subscription has both items
- [ ] Test webhook events are received
- [ ] Verify amounts are correct

**Acceptance Criteria:**
- Checkout works for all combinations
- Subscriptions are created correctly
- Webhooks are received
- Amounts match expected values

---

### Task 2.6: Create Price Mapping Helper
**File:** `lib/stripe-prices.ts` (NEW)  
**Estimated Time:** 1.5 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Create helper function to get price IDs by tier
- [ ] Add type definitions for tiers
- [ ] Add validation for price IDs
- [ ] Add error handling
- [ ] Add JSDoc comments
- [ ] Export helper functions

**Code:**
```typescript
export function getPriceIdsForTier(tier: 'BASIC' | 'PRO' | 'ELITE') {
  const prices = [];
  
  // All tiers get software license
  prices.push(process.env.STRIPE_PRICE_SOFTWARE_ANNUAL!);
  
  // Pro gets monthly AI
  if (tier === 'PRO') {
    prices.push(process.env.STRIPE_PRICE_AI_PRO_MONTHLY!);
  }
  
  // Elite gets monthly AI
  if (tier === 'ELITE') {
    prices.push(process.env.STRIPE_PRICE_AI_ELITE_MONTHLY!);
  }
  
  return prices;
}
```

**Acceptance Criteria:**
- Helper function works for all tiers
- Returns correct price IDs
- Handles missing env vars gracefully

---

### Task 2.7: Create Production Stripe Products
**Location:** Stripe Dashboard (Live Mode)  
**Estimated Time:** 1 hour  
**Priority:** High (Do AFTER testing)

**Subtasks:**
- [ ] Switch to Live Mode in Stripe Dashboard
- [ ] Repeat Task 2.1 for production
- [ ] Repeat Task 2.2 for production
- [ ] Update production environment variables
- [ ] Create production webhook endpoint
- [ ] Test with real (small) payment

**Acceptance Criteria:**
- Production products match test products
- Production prices match test prices
- Production webhook is configured
- Test payment works

---

### Task 2.8: Documentation
**File:** `docs/stripe/PRODUCT_CONFIGURATION.md` (NEW)  
**Estimated Time:** 1.5 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Document all Stripe products
- [ ] Document all price IDs (test and production)
- [ ] Document webhook configuration
- [ ] Add screenshots from Stripe Dashboard
- [ ] Document testing procedure
- [ ] Add troubleshooting guide

**Acceptance Criteria:**
- Documentation is complete
- Includes screenshots
- Easy to follow for new developers

---

## Phase 3: Update Checkout Flow (2-3 days, 16-24 hours)

### Task 3.1: Update Checkout API Route
**File:** `app/api/admin/stripe/checkout/route.ts`  
**Estimated Time:** 3 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Import price mapping helper
- [ ] Update validation schema to accept tier instead of plan
- [ ] Replace single price ID with multiple line items
- [ ] Add logic to determine which prices to include based on tier
- [ ] Update metadata to include tier information
- [ ] Add error handling for missing price IDs
- [ ] Update success/cancel URLs
- [ ] Add logging for debugging
- [ ] Update JSDoc comments

**Code Changes:**
```typescript
// OLD
const priceId = PRICE_IDS[plan];
line_items: [{ price: priceId, quantity: 1 }]

// NEW
const priceIds = getPriceIdsForTier(tier);
line_items: priceIds.map(priceId => ({ price: priceId, quantity: 1 }))
```

**Acceptance Criteria:**
- API accepts tier parameter
- Creates checkout with multiple line items
- Metadata includes tier
- Error handling works

---

### Task 3.2: Create Public Checkout API
**File:** `app/api/stripe/checkout/route.ts` (NEW)  
**Estimated Time:** 2.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Create new API route for public checkout (from DreamBuilder)
- [ ] Add validation for businessName, ownerEmail, tier
- [ ] Implement same logic as admin checkout
- [ ] Add rate limiting
- [ ] Add CSRF protection
- [ ] Add logging
- [ ] Add error handling
- [ ] Update DreamBuilder to use new endpoint

**Acceptance Criteria:**
- Public can create checkout sessions
- Validation works correctly
- Rate limiting prevents abuse
- DreamBuilder integration works

---

### Task 3.3: Update DreamBuilder Modal
**File:** `components/landing-page/dream-builder/dream-builder.tsx`  
**Estimated Time:** 1.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Update API endpoint from `/api/admin/stripe/checkout` to `/api/stripe/checkout`
- [ ] Update request body to use tier instead of plan
- [ ] Update price display to show Year 1 total
- [ ] Add loading states
- [ ] Add error handling
- [ ] Update success message

**Acceptance Criteria:**
- DreamBuilder calls correct endpoint
- Sends correct tier parameter
- Displays correct pricing
- Error handling works

---

### Task 3.4: Create Checkout Test Suite
**File:** `__tests__/api/stripe/checkout.test.ts` (NEW)  
**Estimated Time:** 3 hours  
**Priority:** High

**Subtasks:**
- [ ] Test Basic tier checkout (software only)
- [ ] Test Pro tier checkout (software + AI)
- [ ] Test Elite tier checkout (software + AI)
- [ ] Test invalid tier
- [ ] Test missing required fields
- [ ] Test invalid email format
- [ ] Mock Stripe API calls
- [ ] Test error handling
- [ ] Test metadata is correct
- [ ] Test line items are correct

**Acceptance Criteria:**
- All tests pass
- Edge cases are covered
- Mocks work correctly
- 100% code coverage for checkout logic

---

### Task 3.5: Update Pricing Page CTAs
**File:** `components/landing-page/pricing.tsx`  
**Estimated Time:** 1 hour  
**Priority:** Medium

**Subtasks:**
- [ ] Update "Choose Plan" buttons to trigger DreamBuilder
- [ ] Pass tier to DreamBuilder
- [ ] Add loading states
- [ ] Add analytics tracking
- [ ] Test all 3 tier buttons

**Acceptance Criteria:**
- All buttons work
- Correct tier is passed
- DreamBuilder opens with correct plan pre-selected

---

### Task 3.6: Create Checkout Success Page
**File:** `app/auth/success/page.tsx`  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Retrieve session ID from URL
- [ ] Fetch checkout session from Stripe
- [ ] Display success message
- [ ] Show subscription details
- [ ] Show next steps (check email)
- [ ] Add link to set password
- [ ] Add analytics tracking
- [ ] Handle errors gracefully

**Acceptance Criteria:**
- Page displays after successful checkout
- Shows correct subscription info
- Links work correctly
- Error states handled

---

### Task 3.7: Integration Testing
**Estimated Time:** 3 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Test Basic tier end-to-end
- [ ] Test Pro tier end-to-end
- [ ] Test Elite tier end-to-end
- [ ] Verify Stripe subscriptions are created correctly
- [ ] Verify webhook events are received
- [ ] Verify tenant is created with correct data
- [ ] Test with test credit cards
- [ ] Test payment failures
- [ ] Test cancellation flow

**Acceptance Criteria:**
- All tiers work end-to-end
- Subscriptions are created correctly
- Webhooks work
- Tenants are created correctly

---

### Task 3.8: Documentation
**File:** `docs/stripe/CHECKOUT_FLOW.md` (NEW)  
**Estimated Time:** 1.5 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Document checkout flow diagram
- [ ] Document API endpoints
- [ ] Document request/response formats
- [ ] Add code examples
- [ ] Document error codes
- [ ] Add troubleshooting guide

**Acceptance Criteria:**
- Flow is clearly documented
- Includes diagrams
- Code examples work
- Easy to understand

---

## Phase 4: Update Webhook Handlers (2-3 days, 16-24 hours)

### Task 4.1: Update Checkout Completed Handler
**File:** `app/api/webhooks/stripe/route.ts`  
**Estimated Time:** 4 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Retrieve full subscription object
- [ ] Identify software vs AI subscription items
- [ ] Extract software subscription details
- [ ] Extract AI subscription details (if exists)
- [ ] Update tenant creation to use new fields
- [ ] Set `stripeSoftwareSubscriptionId`
- [ ] Set `stripeAISubscriptionId` (if Pro/Elite)
- [ ] Set `softwareSubscriptionStatus`
- [ ] Set `aiSubscriptionStatus`
- [ ] Set `fairUsageLimit` based on tier
- [ ] Initialize `usageResetDate`
- [ ] Add comprehensive logging
- [ ] Add error handling

**Code Changes:**
```typescript
// Extract subscription items
const softwareItem = subscription.items.data.find(item =>
  item.price.id === process.env.STRIPE_PRICE_SOFTWARE_ANNUAL
);

const aiItem = subscription.items.data.find(item =>
  item.price.id === process.env.STRIPE_PRICE_AI_PRO_MONTHLY ||
  item.price.id === process.env.STRIPE_PRICE_AI_ELITE_MONTHLY
);

// Create tenant with both subscriptions
const tenant = await tx.tenant.create({
  data: {
    // ... other fields ...
    stripeSoftwareSubscriptionId: subscription.id,
    stripeSoftwarePriceId: softwareItem?.price.id,
    softwareSubscriptionStatus: subscription.status,
    
    stripeAISubscriptionId: aiItem ? subscription.id : null,
    stripeAIPriceId: aiItem?.price.id,
    aiSubscriptionStatus: aiItem ? subscription.status : 'inactive',
    
    fairUsageLimit: tier === 'PRO' ? 1500 : tier === 'ELITE' ? 5000 : null,
  },
});
```

**Acceptance Criteria:**
- Handler processes both subscription items
- Tenant is created with correct data
- Logging is comprehensive
- Error handling works

---

### Task 4.2: Update Invoice Paid Handler
**File:** `app/api/webhooks/stripe/route.ts`  
**Estimated Time:** 2.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Determine if invoice is for software or AI subscription
- [ ] Update appropriate subscription fields
- [ ] Handle annual renewal (software)
- [ ] Handle monthly renewal (AI)
- [ ] Reset usage counters on software renewal
- [ ] Add logging
- [ ] Add error handling

**Acceptance Criteria:**
- Correctly identifies subscription type
- Updates correct fields
- Usage counters reset on annual renewal

---

### Task 4.3: Update Subscription Updated Handler
**File:** `app/api/webhooks/stripe/route.ts`  
**Estimated Time:** 2.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Determine which subscription was updated
- [ ] Update software subscription status if changed
- [ ] Update AI subscription status if changed
- [ ] Handle tier upgrades (Basic → Pro → Elite)
- [ ] Handle tier downgrades (Elite → Pro → Basic)
- [ ] Update `fairUsageLimit` on tier change
- [ ] Add logging
- [ ] Add error handling

**Acceptance Criteria:**
- Handles upgrades correctly
- Handles downgrades correctly
- Fair usage limit updates on tier change

---

### Task 4.4: Update Subscription Deleted Handler
**File:** `app/api/webhooks/stripe/route.ts`  
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Determine which subscription was deleted
- [ ] If software subscription deleted, suspend tenant
- [ ] If AI subscription deleted, downgrade to Basic tier
- [ ] Update subscription status fields
- [ ] Add logging
- [ ] Add error handling
- [ ] Send notification email

**Acceptance Criteria:**
- Software cancellation suspends tenant
- AI cancellation downgrades to Basic
- Notifications are sent

---

### Task 4.5: Create Payment Failed Handler
**File:** `app/api/webhooks/stripe/route.ts`  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Add handler for `invoice.payment_failed` event
- [ ] Determine which subscription failed
- [ ] Update subscription status to "past_due"
- [ ] Send payment failed notification email
- [ ] Add retry logic
- [ ] Add logging

**Acceptance Criteria:**
- Handler processes payment failures
- Status is updated correctly
- Notifications are sent

---

### Task 4.6: Create Webhook Test Suite
**File:** `__tests__/api/webhooks/stripe.test.ts` (NEW)  
**Estimated Time:** 4 hours  
**Priority:** High

**Subtasks:**
- [ ] Test checkout.session.completed with Basic tier
- [ ] Test checkout.session.completed with Pro tier
- [ ] Test checkout.session.completed with Elite tier
- [ ] Test invoice.paid for software renewal
- [ ] Test invoice.paid for AI renewal
- [ ] Test subscription.updated (upgrade)
- [ ] Test subscription.updated (downgrade)
- [ ] Test subscription.deleted (software)
- [ ] Test subscription.deleted (AI)
- [ ] Test invoice.payment_failed
- [ ] Mock Stripe webhook events
- [ ] Test signature verification
- [ ] Test error handling

**Acceptance Criteria:**
- All webhook events are tested
- Edge cases are covered
- Mocks work correctly
- 100% code coverage for webhook handlers

---

### Task 4.7: Webhook Monitoring Setup
**Estimated Time:** 1.5 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Add Sentry error tracking for webhooks
- [ ] Add logging to external service (e.g., Logtail)
- [ ] Create webhook monitoring dashboard
- [ ] Set up alerts for failed webhooks
- [ ] Document monitoring setup

**Acceptance Criteria:**
- Errors are tracked
- Logs are centralized
- Alerts work
- Dashboard shows webhook health

---

### Task 4.8: Documentation
**File:** `docs/stripe/WEBHOOK_HANDLERS.md` (NEW)  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Document all webhook events handled
- [ ] Document handler logic for each event
- [ ] Add flow diagrams
- [ ] Document error handling
- [ ] Add troubleshooting guide
- [ ] Document testing procedure

**Acceptance Criteria:**
- All events are documented
- Logic is clear
- Diagrams are helpful
- Easy to troubleshoot

---

## Phase 5: Usage Tracking Implementation (3-4 days, 24-32 hours)

### Task 5.1: Create Usage Tracking API
**File:** `app/api/usage/track/route.ts` (NEW)  
**Estimated Time:** 3 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Create POST endpoint to track usage
- [ ] Accept `tenantId` and `type` (transaction | ai_interaction)
- [ ] Increment appropriate counter
- [ ] Check Fair Usage Policy limit
- [ ] Calculate overage if exceeded
- [ ] Create/update UsageLog entry
- [ ] Add authentication
- [ ] Add rate limiting
- [ ] Add error handling
- [ ] Add logging

**Acceptance Criteria:**
- API tracks usage correctly
- Overage is calculated correctly
- Authentication works
- Rate limiting prevents abuse

---

### Task 5.2: Integrate Usage Tracking in Transaction API
**File:** `app/api/transactions/route.ts`  
**Estimated Time:** 1.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Import usage tracking function
- [ ] Call tracking API after successful transaction
- [ ] Handle tracking errors gracefully (don't fail transaction)
- [ ] Add logging
- [ ] Test integration

**Acceptance Criteria:**
- Usage is tracked on every transaction
- Errors don't break transactions
- Logging works

---

### Task 5.3: Integrate Usage Tracking in AI Agent APIs
**Files:** `app/api/agents/*/route.ts`  
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Update Conversational BI API to track usage
- [ ] Update Voice Ordering API to track usage
- [ ] Update Predictive Inventory API to track usage
- [ ] Update Dynamic Upsell API to track usage
- [ ] Update Workflow SOP API to track usage
- [ ] Update Anomaly Detection API to track usage
- [ ] Add error handling
- [ ] Test all integrations

**Acceptance Criteria:**
- All AI agent calls are tracked
- Usage counters increment correctly
- Errors are handled gracefully

---

### Task 5.4: Create Usage Limit Middleware
**File:** `middleware/usage-limit.ts` (NEW)  
**Estimated Time:** 2.5 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Create middleware to check usage limits
- [ ] Fetch tenant's current usage
- [ ] Compare against `fairUsageLimit`
- [ ] Block request if limit exceeded
- [ ] Return 429 (Too Many Requests) with helpful message
- [ ] Add bypass for admin users
- [ ] Add logging
- [ ] Add error handling

**Acceptance Criteria:**
- Middleware blocks requests when limit exceeded
- Returns helpful error message
- Admins can bypass limit
- Logging works

---

### Task 5.5: Apply Middleware to AI Agent Routes
**Files:** `app/api/agents/*/route.ts`  
**Estimated Time:** 1.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Apply middleware to all AI agent routes
- [ ] Test middleware blocks requests correctly
- [ ] Test error messages are helpful
- [ ] Verify bypass works for admins

**Acceptance Criteria:**
- Middleware is applied to all routes
- Blocks work correctly
- Error messages are clear

---

### Task 5.6: Create Usage Dashboard Component
**File:** `components/dashboard/usage-dashboard.tsx` (NEW)  
**Estimated Time:** 4 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Create component to display usage stats
- [ ] Show current month's transaction count
- [ ] Show current month's AI interaction count
- [ ] Show Fair Usage Policy limit
- [ ] Show percentage used
- [ ] Show overage amount (if any)
- [ ] Add progress bars
- [ ] Add warning when approaching limit
- [ ] Add styling
- [ ] Make responsive

**Acceptance Criteria:**
- Dashboard displays all usage stats
- Progress bars work
- Warnings show when appropriate
- Responsive on mobile

---

### Task 5.7: Create Usage API Endpoint
**File:** `app/api/usage/current/route.ts` (NEW)  
**Estimated Time:** 1.5 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Create GET endpoint to fetch current usage
- [ ] Return transaction count
- [ ] Return AI interaction count
- [ ] Return Fair Usage Policy limit
- [ ] Return overage amount
- [ ] Add authentication
- [ ] Add caching
- [ ] Add error handling

**Acceptance Criteria:**
- API returns correct usage data
- Authentication works
- Caching improves performance

---

### Task 5.8: Create Monthly Reset Cron Job
**File:** `app/api/cron/reset-usage/route.ts` (NEW)  
**Estimated Time:** 2.5 hours  
**Priority:** High

**Subtasks:**
- [ ] Create cron job to run on 1st of each month
- [ ] Reset `monthlyTransactionCount` to 0 for all tenants
- [ ] Reset `monthlyAIInteractionCount` to 0 for all tenants
- [ ] Update `usageResetDate` to current date
- [ ] Archive previous month's data to UsageLog
- [ ] Add logging
- [ ] Add error handling
- [ ] Configure Vercel Cron

**Acceptance Criteria:**
- Cron job runs on schedule
- Counters are reset correctly
- Data is archived
- Logging works

---

### Task 5.9: Create Overage Billing Cron Job
**File:** `app/api/cron/bill-overage/route.ts` (NEW)  
**Estimated Time:** 3 hours  
**Priority:** High

**Subtasks:**
- [ ] Create cron job to run on last day of month
- [ ] Fetch all tenants with overage
- [ ] Calculate overage charges
- [ ] Create Stripe invoice items for overage
- [ ] Send overage notification emails
- [ ] Add logging
- [ ] Add error handling
- [ ] Configure Vercel Cron

**Acceptance Criteria:**
- Cron job runs on schedule
- Overage is calculated correctly
- Stripe invoices are created
- Notifications are sent

---

### Task 5.10: Create Usage Notification System
**File:** `lib/usage-notifications.ts` (NEW)  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Create function to send usage warning at 80% limit
- [ ] Create function to send usage warning at 100% limit
- [ ] Create function to send overage notification
- [ ] Integrate with email service
- [ ] Add email templates
- [ ] Add logging

**Acceptance Criteria:**
- Notifications are sent at correct thresholds
- Emails are well-formatted
- Logging works

---

### Task 5.11: Create Usage Test Suite
**File:** `__tests__/api/usage/track.test.ts` (NEW)  
**Estimated Time:** 3 hours  
**Priority:** High

**Subtasks:**
- [ ] Test tracking transactions
- [ ] Test tracking AI interactions
- [ ] Test overage calculation
- [ ] Test limit enforcement
- [ ] Test monthly reset
- [ ] Test overage billing
- [ ] Mock database calls
- [ ] Test error handling

**Acceptance Criteria:**
- All usage tracking is tested
- Edge cases are covered
- 100% code coverage

---

### Task 5.12: Documentation
**File:** `docs/usage/USAGE_TRACKING.md` (NEW)  
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Document usage tracking system
- [ ] Document Fair Usage Policy
- [ ] Document overage calculation
- [ ] Document cron jobs
- [ ] Add flow diagrams
- [ ] Add troubleshooting guide

**Acceptance Criteria:**
- System is fully documented
- Diagrams are clear
- Easy to understand

---

## Phase 6: Testing & Deployment (3-4 days, 24-32 hours)

### Task 6.1: End-to-End Testing (Basic Tier)
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Sign up for Basic tier
- [ ] Complete checkout
- [ ] Verify subscription created (software only)
- [ ] Verify tenant created with correct data
- [ ] Verify no AI subscription
- [ ] Verify Fair Usage Policy not applied
- [ ] Test login
- [ ] Test accessing dashboard
- [ ] Verify only Basic AI agents are accessible

**Acceptance Criteria:**
- Full flow works end-to-end
- Data is correct
- No errors

---

### Task 6.2: End-to-End Testing (Pro Tier)
**Estimated Time:** 3 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Sign up for Pro tier
- [ ] Complete checkout
- [ ] Verify subscription created (software + AI)
- [ ] Verify tenant created with correct data
- [ ] Verify AI subscription is active
- [ ] Verify Fair Usage Policy limit is 1,500
- [ ] Test login
- [ ] Test accessing dashboard
- [ ] Verify 5 AI agents are accessible
- [ ] Test usage tracking
- [ ] Test approaching limit (80%)
- [ ] Test exceeding limit
- [ ] Verify overage calculation

**Acceptance Criteria:**
- Full flow works end-to-end
- Both subscriptions work
- Usage tracking works
- Overage works

---

### Task 6.3: End-to-End Testing (Elite Tier)
**Estimated Time:** 3 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Sign up for Elite tier
- [ ] Complete checkout
- [ ] Verify subscription created (software + AI)
- [ ] Verify tenant created with correct data
- [ ] Verify AI subscription is active
- [ ] Verify Fair Usage Policy limit is 5,000
- [ ] Test login
- [ ] Test accessing dashboard
- [ ] Verify all 6 AI agents are accessible
- [ ] Test usage tracking
- [ ] Test approaching limit (80%)
- [ ] Test exceeding limit
- [ ] Verify overage calculation

**Acceptance Criteria:**
- Full flow works end-to-end
- Both subscriptions work
- Usage tracking works
- All agents accessible

---

### Task 6.4: Test Tier Upgrades
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Test Basic → Pro upgrade
- [ ] Verify AI subscription is created
- [ ] Verify Fair Usage Policy is applied
- [ ] Verify 5 AI agents become accessible
- [ ] Test Pro → Elite upgrade
- [ ] Verify AI subscription is updated
- [ ] Verify Fair Usage Policy limit increases
- [ ] Verify 6th AI agent becomes accessible

**Acceptance Criteria:**
- Upgrades work smoothly
- Subscriptions are updated correctly
- Access control works

---

### Task 6.5: Test Tier Downgrades
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Test Elite → Pro downgrade
- [ ] Verify AI subscription is updated
- [ ] Verify Fair Usage Policy limit decreases
- [ ] Verify 6th AI agent becomes inaccessible
- [ ] Test Pro → Basic downgrade
- [ ] Verify AI subscription is cancelled
- [ ] Verify Fair Usage Policy is removed
- [ ] Verify only Basic AI agents are accessible

**Acceptance Criteria:**
- Downgrades work correctly
- Subscriptions are updated
- Access is restricted appropriately

---

### Task 6.6: Test Subscription Cancellations
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Test cancelling software subscription
- [ ] Verify tenant is suspended
- [ ] Verify access is blocked
- [ ] Test cancelling AI subscription (Pro/Elite)
- [ ] Verify downgrade to Basic
- [ ] Verify AI agents become inaccessible
- [ ] Test reactivation

**Acceptance Criteria:**
- Cancellations work correctly
- Access is restricted appropriately
- Reactivation works

---

### Task 6.7: Test Payment Failures
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Test failed payment for software subscription
- [ ] Verify status changes to "past_due"
- [ ] Verify notification email is sent
- [ ] Test retry logic
- [ ] Test failed payment for AI subscription
- [ ] Verify appropriate handling

**Acceptance Criteria:**
- Payment failures are handled gracefully
- Notifications are sent
- Retry logic works

---

### Task 6.8: Performance Testing
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Test checkout with 100 concurrent users
- [ ] Test webhook processing with high volume
- [ ] Test usage tracking with high volume
- [ ] Identify bottlenecks
- [ ] Optimize slow queries
- [ ] Add database indexes if needed

**Acceptance Criteria:**
- System handles high load
- No performance degradation
- Bottlenecks are identified and fixed

---

### Task 6.9: Security Testing
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Test authentication on all new endpoints
- [ ] Test authorization (tenant isolation)
- [ ] Test rate limiting
- [ ] Test CSRF protection
- [ ] Test SQL injection prevention
- [ ] Test webhook signature verification
- [ ] Run security audit

**Acceptance Criteria:**
- All endpoints are secure
- No vulnerabilities found
- Audit passes

---

### Task 6.10: Create Deployment Checklist
**File:** `docs/deployment/PAYMENT_DEPLOYMENT_CHECKLIST.md` (NEW)  
**Estimated Time:** 1.5 hours  
**Priority:** Critical

**Subtasks:**
- [ ] List all pre-deployment tasks
- [ ] List all deployment steps
- [ ] List all post-deployment verification steps
- [ ] Add rollback procedure
- [ ] Add troubleshooting guide

**Acceptance Criteria:**
- Checklist is comprehensive
- Easy to follow
- Includes rollback plan

---

### Task 6.11: Database Migration (Production)
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Backup production database
- [ ] Run migration script in production
- [ ] Verify migration succeeded
- [ ] Run data migration script
- [ ] Verify existing tenants have data migrated
- [ ] Monitor for errors
- [ ] Test existing tenant logins

**Acceptance Criteria:**
- Migration runs successfully
- No data loss
- Existing tenants work correctly

---

### Task 6.12: Deploy to Production
**Estimated Time:** 2 hours  
**Priority:** Critical

**Subtasks:**
- [ ] Deploy code to Vercel
- [ ] Update environment variables in Vercel
- [ ] Configure production webhook endpoint
- [ ] Test production checkout
- [ ] Monitor error logs
- [ ] Monitor webhook events
- [ ] Verify Stripe integration works

**Acceptance Criteria:**
- Deployment succeeds
- No errors in production
- Webhooks work
- Checkout works

---

### Task 6.13: Post-Deployment Monitoring
**Estimated Time:** 4 hours (spread over 24 hours)  
**Priority:** Critical

**Subtasks:**
- [ ] Monitor error logs for 24 hours
- [ ] Monitor webhook success rate
- [ ] Monitor checkout conversion rate
- [ ] Monitor database performance
- [ ] Monitor API response times
- [ ] Check for any customer complaints
- [ ] Verify usage tracking works
- [ ] Verify cron jobs run

**Acceptance Criteria:**
- No critical errors
- Webhooks succeed >99%
- Performance is acceptable
- No customer issues

---

### Task 6.14: Create Runbook
**File:** `docs/operations/PAYMENT_RUNBOOK.md` (NEW)  
**Estimated Time:** 2 hours  
**Priority:** High

**Subtasks:**
- [ ] Document common issues and solutions
- [ ] Document how to handle failed webhooks
- [ ] Document how to manually create subscriptions
- [ ] Document how to refund customers
- [ ] Document how to handle overage disputes
- [ ] Add contact information for escalation

**Acceptance Criteria:**
- Runbook covers common scenarios
- Solutions are clear
- Easy to follow in emergency

---

### Task 6.15: Final Documentation Review
**Estimated Time:** 2 hours  
**Priority:** Medium

**Subtasks:**
- [ ] Review all documentation created
- [ ] Ensure consistency across docs
- [ ] Add cross-references
- [ ] Update README
- [ ] Create video walkthrough (optional)
- [ ] Get documentation reviewed by team

**Acceptance Criteria:**
- Documentation is complete
- Easy to navigate
- Accurate and up-to-date

---

## 📊 Summary

### Total Tasks by Phase
- **Phase 1 (Database):** 9 tasks, 16-24 hours
- **Phase 2 (Stripe):** 8 tasks, 16-24 hours
- **Phase 3 (Checkout):** 8 tasks, 16-24 hours
- **Phase 4 (Webhooks):** 8 tasks, 16-24 hours
- **Phase 5 (Usage):** 12 tasks, 24-32 hours
- **Phase 6 (Testing):** 15 tasks, 24-32 hours

**Total:** 60 tasks, 112-160 hours (3-4 weeks for 1 developer)

---

## 🎯 Critical Path

**Must be done in order:**
1. Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6

**Can be parallelized:**
- Documentation tasks can be done alongside implementation
- Testing can start as soon as features are implemented

---

## ✅ Success Criteria

### Phase 1 Success
- [ ] Database schema updated
- [ ] Migrations run successfully
- [ ] Existing data migrated

### Phase 2 Success
- [ ] Stripe products created
- [ ] Price IDs configured
- [ ] Environment variables set

### Phase 3 Success
- [ ] Checkout creates dual subscriptions
- [ ] DreamBuilder integration works
- [ ] All tiers tested

### Phase 4 Success
- [ ] Webhooks handle dual subscriptions
- [ ] Tenant data is correct
- [ ] All events tested

### Phase 5 Success
- [ ] Usage tracking works
- [ ] Fair Usage Policy enforced
- [ ] Overage billing works

### Phase 6 Success
- [ ] All tests pass
- [ ] Production deployment successful
- [ ] No critical issues

---

**Status:** ✅ **READY TO START IMPLEMENTATION**  
**Next Step:** Begin Phase 1, Task 1.1

---

**This task breakdown provides a clear roadmap for implementing the new payment processing system.**
