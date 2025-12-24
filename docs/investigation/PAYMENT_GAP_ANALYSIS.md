# Payment Processing Gap Analysis & Implementation Plan

**Date:** 2025-12-12  
**Status:** 🔍 **INVESTIGATION COMPLETE**  
**Priority:** 🔴 **CRITICAL - BLOCKING NEW PRICING MODEL**

---

## 📊 Executive Summary

### Current State
- ✅ **Working:** Annual subscription billing (old pricing model)
- ❌ **Missing:** Monthly recurring AI platform fees (new pricing model)
- ❌ **Missing:** Dual billing structure (annual + monthly)
- ❌ **Missing:** Fair Usage Policy tracking
- ❌ **Missing:** Tier-specific AI agent access control

### Required Changes
- **Database Schema:** Add fields for monthly AI subscription
- **Stripe Products:** Create new products/prices for AI platform fees
- **Checkout Flow:** Support dual subscriptions (annual + monthly)
- **Webhook Handlers:** Handle multiple subscriptions per tenant
- **Usage Tracking:** Implement Fair Usage Policy monitoring

---

## 🔍 Investigation Findings

### 1. Database Schema Analysis

**Current Schema (`Tenant` model):**
```prisma
model Tenant {
  // Stripe Subscription Fields
  stripeCustomerId      String?   @unique        // ✅ OK
  stripeSubscriptionId  String?   @unique        // ❌ PROBLEM: Only 1 subscription
  stripePriceId         String?                  // ❌ PROBLEM: Only 1 price
  plan                  String?                  // ✅ OK (BASIC, PRO, ELITE)
  subscriptionStatus    String?                  // ✅ OK
  currentPeriodStart    DateTime?                // ✅ OK
  currentPeriodEnd      DateTime?                // ✅ OK
  cancelAtPeriodEnd     Boolean   @default(false) // ✅ OK
}
```

**Problems Identified:**
1. ❌ **Single Subscription ID:** Can only track ONE subscription (annual OR monthly, not both)
2. ❌ **Single Price ID:** Can't track both annual software + monthly AI fees
3. ❌ **No AI Subscription Tracking:** No way to know if monthly AI fee is active
4. ❌ **No Usage Tracking:** No Fair Usage Policy monitoring
5. ❌ **No Tier-Specific Fields:** Can't differentiate between Basic/Pro/Elite features

---

### 2. Current Pricing Model (OLD)

**Stripe Products in Use:**
```
CLOUD_STARTER    → RM 1,500/year (annual only)
BUSINESS_READY   → RM 1,500/year + RM 2,300 hardware (annual only)
ENTERPRISE_PRO   → RM 1,500/year + RM 4,800 hardware (annual only)
```

**Checkout Flow:**
- Creates ONE subscription with ONE price
- Metadata includes plan name
- Webhook creates tenant with single subscription ID

---

### 3. New Pricing Model (REQUIRED)

**New Structure:**
```
syncPOS Basic:
  - Annual Software: RM 1,500/year (one-time annual)
  - Monthly AI: Included (no separate charge)
  - Total Year 1: RM 1,500

syncPOS Pro:
  - Annual Software: RM 1,500/year (one-time annual)
  - Monthly AI Platform: RM 300/month (recurring)
  - Total Year 1: RM 5,100

syncPOS Elite:
  - Annual Software: RM 1,500/year (one-time annual)
  - Monthly AI Platform: RM 800/month (recurring)
  - Total Year 1: RM 11,100
```

**Required Stripe Products:**
```
Product 1: syncPOS Software License (Annual)
  - Price: RM 1,500/year
  - Billing: Annual
  - Used by: All tiers

Product 2: syncPOS Pro AI Platform
  - Price: RM 300/month
  - Billing: Monthly recurring
  - Used by: Pro tier only

Product 3: syncPOS Elite AI Platform
  - Price: RM 800/month
  - Billing: Monthly recurring
  - Used by: Elite tier only
```

---

### 4. Checkout Flow Gaps

**Current Flow:**
```
1. User selects plan → Single price ID
2. Stripe checkout → Single subscription created
3. Webhook → Stores single subscription ID
4. Tenant created → One subscription tracked
```

**Required Flow:**
```
1. User selects tier (Basic/Pro/Elite)
2. Stripe checkout → Create MULTIPLE subscriptions:
   - Annual software subscription (all tiers)
   - Monthly AI subscription (Pro/Elite only)
3. Webhook → Handle MULTIPLE subscription IDs
4. Tenant created → Track BOTH subscriptions
```

**Problem:**
- ❌ Current checkout only supports ONE subscription
- ❌ Webhook only stores ONE subscription ID
- ❌ Database schema only has ONE subscription field

---

### 5. Webhook Handler Gaps

**Current Handlers:**
```typescript
✅ checkout.session.completed → Creates tenant (single subscription)
✅ invoice.paid → Renews subscription
✅ customer.subscription.deleted → Cancels subscription
✅ customer.subscription.updated → Updates subscription status
```

**Missing Handlers:**
```typescript
❌ Handle multiple subscriptions per tenant
❌ Differentiate between annual vs monthly subscription events
❌ Handle partial cancellation (cancel AI, keep software)
❌ Handle tier upgrades/downgrades
❌ Track usage for Fair Usage Policy
```

---

### 6. Fair Usage Policy Gaps

**Required:**
- Track AI interactions per tenant
- Monitor transaction count per month
- Alert when approaching limits
- Calculate overage charges
- Block AI features when limit exceeded

**Current:**
- ❌ No usage tracking
- ❌ No limit enforcement
- ❌ No overage billing

---

## 🎯 Recommended Architecture

### Option 1: Multiple Subscriptions (RECOMMENDED)

**Pros:**
- ✅ Clean separation of annual vs monthly billing
- ✅ Easy to cancel AI subscription independently
- ✅ Stripe handles billing cycles automatically
- ✅ Clear invoice line items for customers

**Cons:**
- ⚠️ More complex database schema
- ⚠️ More complex webhook handling
- ⚠️ Need to track multiple subscription IDs

**Implementation:**
```prisma
model Tenant {
  // Annual Software Subscription
  stripeSoftwareSubscriptionId  String?   // Annual RM 1,500
  stripeSoftwarePriceId         String?
  softwareSubscriptionStatus    String?
  softwareCurrentPeriodEnd      DateTime?

  // Monthly AI Platform Subscription
  stripeAISubscriptionId        String?   // Monthly RM 300 or RM 800
  stripeAIPriceId               String?
  aiSubscriptionStatus          String?
  aiCurrentPeriodEnd            DateTime?

  // Shared
  stripeCustomerId              String?   @unique
  plan                          String?   // BASIC, PRO, ELITE
}
```

---

### Option 2: Single Subscription with Multiple Line Items

**Pros:**
- ✅ Simpler database schema
- ✅ Single subscription to manage
- ✅ Easier webhook handling

**Cons:**
- ❌ Can't cancel AI independently
- ❌ Mixed billing cycles (annual + monthly) in one subscription
- ❌ More complex Stripe configuration

**Not Recommended** due to mixed billing cycles.

---

## 📋 Implementation Plan

### Phase 1: Database Schema Updates

**1.1 Update Tenant Model**
```prisma
model Tenant {
  // Existing fields...
  
  // NEW: Separate subscription tracking
  stripeSoftwareSubscriptionId  String?   @unique
  stripeSoftwarePriceId         String?
  softwareSubscriptionStatus    String?   @default("inactive")
  softwareCurrentPeriodEnd      DateTime?
  
  stripeAISubscriptionId        String?   @unique
  stripeAIPriceId               String?
  aiSubscriptionStatus          String?   @default("inactive")
  aiCurrentPeriodEnd            DateTime?
  
  // Existing customer ID
  stripeCustomerId              String?   @unique
  
  // Plan tier
  plan                          String?   // BASIC, PRO, ELITE
  
  // Fair Usage Policy
  monthlyTransactionCount       Int       @default(0)
  monthlyAIInteractionCount     Int       @default(0)
  usageResetDate                DateTime?
  fairUsageLimit                Int?      // 1500 for Pro, 5000 for Elite
  
  // DEPRECATED (keep for migration)
  stripeSubscriptionId          String?   @unique
  stripePriceId                 String?
  subscriptionStatus            String?
  currentPeriodStart            DateTime?
  currentPeriodEnd              DateTime?
}
```

**1.2 Create Usage Tracking Model**
```prisma
model UsageLog {
  id                String    @id @default(cuid())
  tenantId          String
  tenant            Tenant    @relation(fields: [tenantId], references: [id])
  
  month             String    // "2025-12"
  transactionCount  Int       @default(0)
  aiInteractionCount Int      @default(0)
  
  // Overage tracking
  overageTransactions Int     @default(0)
  overageCharges      Decimal @default(0)
  
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  
  @@unique([tenantId, month])
  @@index([tenantId])
}
```

---

### Phase 2: Stripe Product Configuration

**2.1 Create Stripe Products**

**In Stripe Dashboard:**
```
Product 1: syncPOS Software License
  - Price ID: price_software_annual_1500
  - Amount: RM 1,500
  - Billing: Yearly
  - Recurring: Yes (annual renewal)

Product 2: syncPOS Pro AI Platform
  - Price ID: price_ai_pro_monthly_300
  - Amount: RM 300
  - Billing: Monthly
  - Recurring: Yes

Product 3: syncPOS Elite AI Platform
  - Price ID: price_ai_elite_monthly_800
  - Amount: RM 800
  - Billing: Monthly
  - Recurring: Yes
```

**2.2 Environment Variables**
```env
# Annual Software License
STRIPE_PRICE_SOFTWARE_ANNUAL=price_software_annual_1500

# Monthly AI Platform Fees
STRIPE_PRICE_AI_PRO_MONTHLY=price_ai_pro_monthly_300
STRIPE_PRICE_AI_ELITE_MONTHLY=price_ai_elite_monthly_800

# Fair Usage Limits
FAIR_USAGE_PRO_LIMIT=1500
FAIR_USAGE_ELITE_LIMIT=5000
OVERAGE_RATE_PRO=0.05
OVERAGE_RATE_ELITE=0.04
```

---

### Phase 3: Update Checkout Flow

**3.1 Update Checkout API**

**File:** `app/api/admin/stripe/checkout/route.ts`

**Changes:**
```typescript
// NEW: Create multiple subscriptions
export async function POST(req: NextRequest) {
  // ... validation ...
  
  const { plan } = validation.data; // BASIC, PRO, ELITE
  
  // Determine which subscriptions to create
  const lineItems = [];
  
  // All tiers get annual software
  lineItems.push({
    price: process.env.STRIPE_PRICE_SOFTWARE_ANNUAL,
    quantity: 1,
  });
  
  // Pro tier gets monthly AI
  if (plan === 'PRO') {
    lineItems.push({
      price: process.env.STRIPE_PRICE_AI_PRO_MONTHLY,
      quantity: 1,
    });
  }
  
  // Elite tier gets monthly AI
  if (plan === 'ELITE') {
    lineItems.push({
      price: process.env.STRIPE_PRICE_AI_ELITE_MONTHLY,
      quantity: 1,
    });
  }
  
  // Create checkout session with multiple line items
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: lineItems,
    // ... rest of config ...
  });
}
```

---

### Phase 4: Update Webhook Handlers

**4.1 Handle Multiple Subscriptions**

**File:** `app/api/webhooks/stripe/route.ts`

**Changes:**
```typescript
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  // Get subscription
  const subscription = await stripe.subscriptions.retrieve(
    session.subscription as string
  );
  
  // Separate software vs AI subscriptions
  const softwareItem = subscription.items.data.find(item =>
    item.price.id === process.env.STRIPE_PRICE_SOFTWARE_ANNUAL
  );
  
  const aiItem = subscription.items.data.find(item =>
    item.price.id === process.env.STRIPE_PRICE_AI_PRO_MONTHLY ||
    item.price.id === process.env.STRIPE_PRICE_AI_ELITE_MONTHLY
  );
  
  // Create tenant with both subscription IDs
  const tenant = await tx.tenant.create({
    data: {
      // ... other fields ...
      stripeCustomerId: subscription.customer,
      
      // Software subscription
      stripeSoftwareSubscriptionId: subscription.id,
      stripeSoftwarePriceId: softwareItem?.price.id,
      softwareSubscriptionStatus: subscription.status,
      softwareCurrentPeriodEnd: new Date(subscription.current_period_end * 1000),
      
      // AI subscription (if exists)
      stripeAISubscriptionId: aiItem ? subscription.id : null,
      stripeAIPriceId: aiItem?.price.id,
      aiSubscriptionStatus: aiItem ? subscription.status : 'inactive',
      aiCurrentPeriodEnd: aiItem ? new Date(subscription.current_period_end * 1000) : null,
      
      // Fair Usage Policy
      fairUsageLimit: plan === 'PRO' ? 1500 : plan === 'ELITE' ? 5000 : null,
    },
  });
}
```

---

### Phase 5: Usage Tracking Implementation

**5.1 Create Usage Tracking API**

**File:** `app/api/usage/track/route.ts` (NEW)

```typescript
export async function POST(req: NextRequest) {
  const { tenantId, type } = await req.json(); // type: 'transaction' | 'ai_interaction'
  
  const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
  
  // Increment usage
  if (type === 'transaction') {
    await db.tenant.update({
      where: { id: tenantId },
      data: { monthlyTransactionCount: { increment: 1 } },
    });
  } else if (type === 'ai_interaction') {
    await db.tenant.update({
      where: { id: tenantId },
      data: { monthlyAIInteractionCount: { increment: 1 } },
    });
  }
  
  // Check Fair Usage Policy
  const updatedTenant = await db.tenant.findUnique({ where: { id: tenantId } });
  
  if (updatedTenant.fairUsageLimit && 
      updatedTenant.monthlyTransactionCount > updatedTenant.fairUsageLimit) {
    // Calculate overage
    const overage = updatedTenant.monthlyTransactionCount - updatedTenant.fairUsageLimit;
    const rate = updatedTenant.plan === 'PRO' ? 0.05 : 0.04;
    const overageCharge = overage * rate;
    
    // Log overage (will be billed at end of month)
    await db.usageLog.upsert({
      where: {
        tenantId_month: {
          tenantId,
          month: new Date().toISOString().slice(0, 7), // "2025-12"
        },
      },
      update: {
        overageTransactions: overage,
        overageCharges: overageCharge,
      },
      create: {
        tenantId,
        month: new Date().toISOString().slice(0, 7),
        transactionCount: updatedTenant.monthlyTransactionCount,
        aiInteractionCount: updatedTenant.monthlyAIInteractionCount,
        overageTransactions: overage,
        overageCharges: overageCharge,
      },
    });
  }
  
  return NextResponse.json({ success: true });
}
```

---

## 🚨 Critical Gaps Summary

### 1. Database Schema
- ❌ **Missing:** Separate fields for software vs AI subscriptions
- ❌ **Missing:** Usage tracking fields
- ❌ **Missing:** Fair Usage Policy limits

### 2. Stripe Configuration
- ❌ **Missing:** New product/price IDs for AI platform fees
- ❌ **Missing:** Environment variables for new prices

### 3. Checkout Flow
- ❌ **Missing:** Support for multiple line items in one subscription
- ❌ **Missing:** Tier-based price selection logic

### 4. Webhook Handlers
- ❌ **Missing:** Logic to separate software vs AI subscriptions
- ❌ **Missing:** Handling of multiple subscription items
- ❌ **Missing:** Fair Usage Policy initialization

### 5. Usage Tracking
- ❌ **Missing:** API to track transactions
- ❌ **Missing:** API to track AI interactions
- ❌ **Missing:** Monthly reset logic
- ❌ **Missing:** Overage calculation
- ❌ **Missing:** Overage billing

### 6. Agent Access Control
- ❌ **Missing:** Middleware to check tier before allowing AI agent access
- ❌ **Missing:** UI to show which agents are available per tier

---

## 📅 Implementation Timeline

### Week 1: Database & Stripe Setup
- [ ] Day 1-2: Update Prisma schema
- [ ] Day 2-3: Run migrations
- [ ] Day 3-4: Create Stripe products/prices
- [ ] Day 4-5: Update environment variables

### Week 2: Checkout & Webhooks
- [ ] Day 1-2: Update checkout flow
- [ ] Day 3-4: Update webhook handlers
- [ ] Day 5: Test end-to-end flow

### Week 3: Usage Tracking
- [ ] Day 1-2: Create usage tracking API
- [ ] Day 3-4: Integrate with AI agents
- [ ] Day 5: Test Fair Usage Policy

### Week 4: Testing & Deployment
- [ ] Day 1-2: Integration testing
- [ ] Day 3-4: User acceptance testing
- [ ] Day 5: Production deployment

---

## ⚠️ Migration Strategy

### For Existing Customers

**Option 1: Grandfather Old Pricing**
- Keep existing customers on old annual-only pricing
- New customers get new pricing model
- Migrate on renewal

**Option 2: Force Migration**
- Migrate all customers to new pricing
- Prorate charges
- Send notification emails

**Recommended:** Option 1 (less disruptive)

---

## 🎯 Next Steps

1. **Review this document** with stakeholders
2. **Approve architecture** (Option 1: Multiple Subscriptions)
3. **Create Stripe products** in test mode
4. **Update database schema** (Phase 1)
5. **Implement checkout flow** (Phase 3)
6. **Test end-to-end** before production

---

**Status:** ✅ Investigation Complete  
**Next:** Await approval to proceed with implementation

---

**This is a CRITICAL blocker for the new pricing model to work correctly.**
