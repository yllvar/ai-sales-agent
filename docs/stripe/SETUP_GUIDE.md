# Stripe Product Setup Guide

**Phase 2: Product Configuration**

Since we cannot access your Stripe Dashboard directly, please follow these steps to create the necessary products and prices for the new dual-subscription model.

## 1. Login to Stripe Dashboard
Go to [dashboard.stripe.com](https://dashboard.stripe.com) and ensure you are in **Test Mode** (toggle in top right).

## 2. Create Product 1: Annual Software License
This is the base subscription for ALL users.

1. Go to **Products** → **Add Product**
2. **Name:** `syncPOS Software License`
3. **Description:** `Annual software license for syncPOS platform`
4. **Image:** (Optional) Upload the syncPOS logo
5. **Tax code:** Select "Software - as a service" if available
6. **Price Information:**
   - **Pricing model:** Standard pricing
   - **Price:** `1500` MYR
   - **Recurring:** Yearly
7. Click **Save product**
8. **IMPORTANT:** Copy the **Price ID** (starts with `price_...`)
   - Example: `price_1Pxyz...`
   - Save this as `STRIPE_PRICE_SOFTWARE_ANNUAL`

## 3. Create Product 2: Pro AI Platform
This is the monthly add-on for Pro users.

1. Go to **Products** → **Add Product**
2. **Name:** `syncPOS Pro AI Platform`
3. **Description:** `Monthly AI platform fee for Pro tier (5 AI agents)`
4. **Metadata:** (Optional) Add `tier: pro`
5. **Price Information:**
   - **Pricing model:** Standard pricing
   - **Price:** `300` MYR
   - **Recurring:** Monthly
6. Click **Save product**
7. **IMPORTANT:** Copy the **Price ID** (starts with `price_...`)
   - Save this as `STRIPE_PRICE_AI_PRO_MONTHLY`

## 4. Create Product 3: Elite AI Platform
This is the monthly add-on for Elite users.

1. Go to **Products** → **Add Product**
2. **Name:** `syncPOS Elite AI Platform`
3. **Description:** `Monthly AI platform fee for Elite tier (6 AI agents)`
4. **Metadata:** (Optional) Add `tier: elite`
5. **Price Information:**
   - **Pricing model:** Standard pricing
   - **Price:** `800` MYR
   - **Recurring:** Monthly
6. Click **Save product**
7. **IMPORTANT:** Copy the **Price ID** (starts with `price_...`)
   - Save this as `STRIPE_PRICE_AI_ELITE_MONTHLY`

## 5. Update Environment Variables
Open your `.env.local` file and add the following values:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Annual Software License
STRIPE_PRICE_SOFTWARE_ANNUAL="price_1SdVT92QlkiuNHv7acP5h6bQ"  

# Monthly AI Platform Fees
STRIPE_PRICE_AI_PRO_MONTHLY="price_1SdVU02QlkiuNHv7r5eo3Vhc"    
STRIPE_PRICE_AI_ELITE_MONTHLY="price_1SdVUr2QlkiuNHv73ekFrmiv" 

# Fair Usage Limits (already configured defaults)
FAIR_USAGE_PRO_LIMIT="1500"
FAIR_USAGE_ELITE_LIMIT="5000"
OVERAGE_RATE_PRO="0.05"
OVERAGE_RATE_ELITE="0.04"
```

## 6. Configure Webhook
1. Go to **Developers** → **Webhooks** → **Add Endpoint**
2. **Endpoint URL:** `http://localhost:3000/api/webhooks/stripe` (for local dev, use Stripe CLI to forward)
   - Command: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
3. **Select Events:**
   - `checkout.session.completed`
   - `invoice.paid`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
4. Click **Add endpoint**
5. Copy the **Signing Secret** (`whsec_...`) to your `.env.local`

---
**Next Step:** Once you have updated `.env.local`, we can proceed to test the integration.
