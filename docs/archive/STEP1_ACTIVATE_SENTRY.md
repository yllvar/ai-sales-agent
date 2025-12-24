# Step 1: Activate Sentry - Complete Guide

**Estimated Time:** 5-10 minutes  
**Status:** Ready to start

---

## 🎯 OBJECTIVE
Set up Sentry account and configure error monitoring for your POS application.

---

## 📋 PREREQUISITES
- ✅ Sentry installed (`@sentry/nextjs`)
- ✅ Configuration files created
- ✅ `.env.production` template ready

---

## 🔧 STEP-BY-STEP INSTRUCTIONS

### 1. Create Sentry Account (2 minutes)

1. **Go to Sentry:**
   ```
   https://sentry.io/signup/
   ```

2. **Sign up with:**
   - Email and password, OR
   - GitHub account (recommended)

3. **Verify your email** if required

---

### 2. Create Your Project (2 minutes)

1. **After login, click "Create Project"**

2. **Select Platform:**
   - Choose: **"Next.js"**
   - This ensures correct setup for your app

3. **Configure Project:**
   ```
   Project Name: pos-syarikat-papa
   Team: Default (or create new)
   Alert Frequency: On every new issue (recommended)
   ```

4. **Click "Create Project"**

---

### 3. Get Your DSN (1 minute)

After project creation, you'll see a setup page with your DSN.

**Your DSN looks like:**
```
https://1234567890abcdef1234567890abcdef@o123456.ingest.us.sentry.io/1234567
```

**Copy this DSN** - you'll need it in the next step.

**Alternative way to find DSN:**
1. Go to: Settings → Projects → [your-project]
2. Click: "Client Keys (DSN)"
3. Copy the DSN value

---

### 4. Update Local Environment (2 minutes)

1. **Open your `.env.local` file** (create if it doesn't exist)

2. **Add these variables:**
   ```env
   # Sentry Configuration
   SENTRY_DSN="paste-your-dsn-here"
   NEXT_PUBLIC_SENTRY_DSN="paste-your-dsn-here"
   SENTRY_ORG="your-organization-slug"
   SENTRY_PROJECT="pos-syarikat-papa"
   ```

3. **Get Organization Slug:**
   - Go to: Settings → General Settings
   - Copy the "Organization Slug" (usually your username or org name)

4. **Save the file**

---

### 5. Get Auth Token for Source Maps (2 minutes)

1. **Go to:**
   ```
   https://sentry.io/settings/account/api/auth-tokens/
   ```

2. **Click "Create New Token"**

3. **Configure Token:**
   ```
   Name: POS App Source Maps
   Scopes: 
   ✓ project:releases
   ✓ project:write
   ✓ org:read
   ```

4. **Click "Create Token"**

5. **Copy the token** (starts with `sntrys_...`)

6. **Add to `.env.local`:**
   ```env
   SENTRY_AUTH_TOKEN="sntrys_your_token_here"
   ```

---

### 6. Test Sentry Integration (3 minutes)

1. **Restart your dev server:**
   ```bash
   # Stop current server (Ctrl+C)
   npm run dev
   ```

2. **Create a test API route** (or use existing):
   ```typescript
   // app/api/test-sentry/route.ts
   import { NextResponse } from 'next/server';
   import * as Sentry from "@sentry/nextjs";

   export async function GET() {
     // Test error
     Sentry.captureException(new Error("Test error from POS app - DELETE ME"));
     
     return NextResponse.json({ 
       message: "Test error sent to Sentry! Check your dashboard." 
     });
   }
   ```

3. **Trigger the test:**
   ```bash
   # In browser or curl
   curl http://localhost:3000/api/test-sentry
   ```

4. **Check Sentry Dashboard:**
   - Go to: https://sentry.io/
   - Select your project
   - Click "Issues" tab
   - You should see: "Test error from POS app - DELETE ME"

5. **If you see the error:** ✅ **Sentry is working!**

---

### 7. Clean Up Test (1 minute)

1. **Delete the test route:**
   ```bash
   rm app/api/test-sentry/route.ts
   ```

2. **Resolve the test issue in Sentry:**
   - Click on the test error
   - Click "Resolve"

---

## ✅ VERIFICATION CHECKLIST

After completing all steps, verify:

- [ ] Sentry account created
- [ ] Project "pos-syarikat-papa" created
- [ ] DSN copied and added to `.env.local`
- [ ] Organization slug added to `.env.local`
- [ ] Auth token created and added to `.env.local`
- [ ] Test error appeared in Sentry dashboard
- [ ] Test route deleted
- [ ] Dev server running without errors

---

## 📝 YOUR .env.local SHOULD LOOK LIKE:

```env
# Database (from your existing .env)
DATABASE_URL="your-existing-database-url"
DIRECT_URL="your-existing-direct-url"

# NextAuth (from your existing .env)
NEXTAUTH_SECRET="your-existing-secret"
NEXTAUTH_URL="http://localhost:3000"

# Email (from your existing .env)
RESEND_API_KEY="your-existing-resend-key"
RESEND_FROM_EMAIL="your-existing-email"

# Weather API (from your existing .env)
WEATHER_API="your-existing-weather-key"

# Sentry (NEW - add these)
SENTRY_DSN="https://xxx@xxx.ingest.sentry.io/xxx"
NEXT_PUBLIC_SENTRY_DSN="https://xxx@xxx.ingest.sentry.io/xxx"
SENTRY_ORG="your-org-slug"
SENTRY_PROJECT="pos-syarikat-papa"
SENTRY_AUTH_TOKEN="sntrys_your_token_here"
```

---

## 🎯 WHAT HAPPENS NEXT

Once Sentry is activated:

1. **All errors will be tracked** automatically
2. **Performance monitoring** will be active
3. **Session replays** will be recorded (for errors)
4. **You'll get email alerts** for new issues
5. **Source maps** will be uploaded on build

---

## 🆘 TROUBLESHOOTING

### Issue: "DSN not found" error
**Solution:** Make sure DSN is in both `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`

### Issue: No errors showing in Sentry
**Solution:** 
1. Check `.env.local` has correct DSN
2. Restart dev server
3. Trigger test error again
4. Wait 1-2 minutes for processing

### Issue: Build fails with Sentry error
**Solution:** 
1. Check `SENTRY_AUTH_TOKEN` is correct
2. Verify token has correct scopes
3. Check `SENTRY_ORG` and `SENTRY_PROJECT` match your Sentry settings

---

## ✅ COMPLETION

When you see your test error in Sentry dashboard, you're done!

**Next Step:** Proceed to Step 2 - Deploy to Staging

---

**Last Updated:** December 8, 2025 01:15 UTC+8
