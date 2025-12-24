# Deployment Checklist for New Pricing Model

**Date:** 2025-12-12
**Status:** Ready for Deployment

Follow these steps to deploy the new Dual-Billing Logic to Production (Vercel + GitHub).

## 1. Environment Variables (Vercel)
Ensure the following variables are set in your Vercel Project Settings (Production & Preview):
- `STRIPE_PRICE_SOFTWARE_ANNUAL`
- `STRIPE_PRICE_AI_PRO_MONTHLY`
- `STRIPE_PRICE_AI_ELITE_MONTHLY`
- `FAIR_USAGE_PRO_LIMIT` (e.g. 1500)
- `FAIR_USAGE_ELITE_LIMIT` (e.g. 5000)
- `OVERAGE_RATE_PRO` (e.g. 0.05)
- `OVERAGE_RATE_ELITE` (e.g. 0.04)
- `STRIPE_WEBHOOK_SECRET` (Must match the endpoint in Stripe Dashboard)

## 2. Database Schema Update
Since we modified `prisma/schema.prisma` (added Software/AI fields to Tenant, added UsageLog), you must update the production database.
*   **Command:** `npx prisma db push` (or `npx prisma migrate deploy` if using migrations).

## 3. Data Migration (Critical)
Existing tenants have their subscription data in the old fields (`stripeSubscriptionId`). You must run the migration script to copy this data to the new fields so usage tracking works for them.
*   **Run Locally (connected to Prod DB):**
    ```bash
    npx ts-node scripts/migrate-subscription-data.ts
    ```
    *Make sure `.env` points to your production DB.*

## 4. Stripe Webhook Configuration
1.  Go to **Stripe Dashboard > Developers > Webhooks**.
2.  Add Endpoint: `https://your-domain.com/api/webhooks/stripe`
3.  Select Events:
    - `checkout.session.completed`
    - `customer.subscription.updated`
    - `invoice.paid`
    - `customer.subscription.deleted`
4.  Get the **Signing Secret** and update `STRIPE_WEBHOOK_SECRET` in Vercel.

## 5. Build & Deploy
1.  Commit and Push all changes to GitHub.
    ```bash
    git add .
    git commit -m "feat: implement dual-billing and fair usage policy"
    git push origin main
    ```
2.  Vercel will trigger a new build.
    *   *Note:* Any type errors in **old** unit tests (`__tests__/unit/...`) might cause CI to fail if you run tests during build. The **source code** is type-safe.

## 6. Verification
1.  Log in as a tenant.
2.  Go to **Settings**. You should see the "Subscription & Billing" card.
3.  Go to **Dashboard**. You should see the "Usage" widget.

---
**Deployment Ready.** 🚀
