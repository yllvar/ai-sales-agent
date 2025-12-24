# Production Deployment Guide (Phase 5-8)

To deploy the latest changes (Audit Logs, Shop Settings, Inventory History), follow these steps:

## 1. Database Migration
One or more schema changes have been made (AuditLog, ShopData updates, etc.). You must run migration in production.

```bash
# Apply migrations to production database
npx prisma migrate deploy
```

> **Note**: If `npx prisma migrate deploy` fails or if you haven't created a migration file yet in dev, first run `npx prisma migrate dev` locally to generate the SQL migration file.

## 2. Environment Variables
Ensure the following are set in Vercel/Production:
- `DATABASE_URL`: Connection string.
- `DIRECT_URL`: Direct connection string (if using Neon/Supabase pooling).
- `NEXTAUTH_SECRET`: Secret key.
- `NEXTAUTH_URL`: Production URL (e.g. https://pos-syarikat-papa.vercel.app).

## 3. Build Verification
The application uses strict type checking. Ensure no type errors exist.
```bash
npm run build
```

## 4. Post-Deployment Verification
1.  Log in as Owner.
2.  Go to `/settings`.
    - Verify "Receipt Customization" card appears.
    - Verify "Security & Compliance" card appears.
3.  Go to `/settings/audit-logs`.
    - Verify page loads.
4.  Go to `/pos/kitchen`.
    - Verify KDS loads orders.
5.  Go to `/inventory/history`.
    - Verify history log loads.
