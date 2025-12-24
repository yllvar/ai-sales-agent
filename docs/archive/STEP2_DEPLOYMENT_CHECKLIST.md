# STEP 2 DEPLOYMENT - QUICK CHECKLIST

**Status:** In Progress  
**GitHub:** ✅ Code Pushed  
**Next:** Vercel Deployment

---

## ✅ COMPLETED

- [x] Code committed
- [x] Pushed to GitHub (main branch)
- [x] Repository: github.com/yllvar/POS-syarikat-papa

---

## 🚀 NEXT: DEPLOY TO VERCEL

### A. Create Vercel Account (if needed)

1. **Go to:** https://vercel.com/signup
2. **Sign up with GitHub** (recommended)
3. **Authorize Vercel** to access your repositories

### B. Import Project

1. **Go to:** https://vercel.com/new
2. **Click:** "Import Git Repository"
3. **Select:** `yllvar/POS-syarikat-papa`
4. **Click:** "Import"

### C. Configure Project

**Framework Preset:** Next.js (auto-detected)  
**Root Directory:** `./`  
**Build Command:** `npm run build`  
**Output Directory:** `.next`  
**Install Command:** `npm install`

**⚠️ IMPORTANT:** Click "Environment Variables" BEFORE deploying!

---

## 🔑 ENVIRONMENT VARIABLES TO ADD

**Add ALL of these before clicking Deploy:**

### Database (Neon)
```
DATABASE_URL = [your-neon-connection-string]
DIRECT_URL = [your-neon-direct-url]
```

### NextAuth
```
NEXTAUTH_SECRET = [your-nextauth-secret]
NEXTAUTH_URL = https://[will-be-provided-by-vercel].vercel.app
```
**Note:** You'll update NEXTAUTH_URL after first deployment

### Email (Resend)
```
RESEND_API_KEY = [your-resend-api-key]
RESEND_FROM_EMAIL = [your-email]
```

### Weather API
```
WEATHER_API = [your-openweathermap-key]
```

### Sentry (from Step 1)
```
SENTRY_DSN = [your-sentry-dsn]
NEXT_PUBLIC_SENTRY_DSN = [your-sentry-dsn]
SENTRY_ORG = [your-org-slug]
SENTRY_PROJECT = pos-syarikat-papa
SENTRY_AUTH_TOKEN = [your-sentry-auth-token]
```

### System
```
NODE_ENV = production
```

**For each variable:**
- Name: [variable name]
- Value: [variable value]
- Environment: ✓ Production AND ✓ Preview
- Click "Add"

---

## 📝 WHERE TO FIND YOUR VALUES

### Database URLs (Neon)
- Go to: https://console.neon.tech/
- Select your project
- Copy connection strings from dashboard

### NextAuth Secret
- From your `.env` or `.env.local` file
- Or generate new: `openssl rand -base64 32`

### Resend API Key
- Go to: https://resend.com/api-keys
- Copy your API key

### Weather API
- From your `.env` or `.env.local` file

### Sentry Values
- From your `.env.local` file (you just set these up in Step 1)

---

## 🚀 DEPLOY

1. **After adding ALL environment variables**
2. **Click "Deploy"**
3. **Wait 2-3 minutes** for build to complete
4. **You'll get a URL** like: `https://pos-syarikat-papa-xxx.vercel.app`

---

## 🔄 UPDATE NEXTAUTH_URL

After first deployment:

1. **Copy your Vercel URL**
2. **Go to:** Project Settings → Environment Variables
3. **Edit `NEXTAUTH_URL`:**
   - Old: `https://[will-be-provided-by-vercel].vercel.app`
   - New: `https://pos-syarikat-papa-xxx.vercel.app` (your actual URL)
4. **Save**
5. **Redeploy:**
   - Go to Deployments tab
   - Click "..." on latest deployment
   - Click "Redeploy"

---

## ✅ VERIFICATION

After deployment, check:

- [ ] Deployment shows green checkmark
- [ ] Visit your staging URL
- [ ] Homepage loads
- [ ] No console errors
- [ ] Sentry source maps uploaded (check build logs)

---

## 🎯 WHEN COMPLETE

Once your staging URL is accessible:

1. **Copy the URL**
2. **Open:** `STEP3_TEST_EVERYTHING.md`
3. **Begin comprehensive testing**

---

## 🆘 TROUBLESHOOTING

**Build fails?**
- Check build logs for specific error
- Verify all environment variables are set
- Ensure both "Production" AND "Preview" are checked

**Database connection fails?**
- Verify DATABASE_URL and DIRECT_URL are correct
- Check connection string has `?sslmode=require`
- Verify Neon database is accessible

**Sentry errors?**
- Check SENTRY_AUTH_TOKEN has correct scopes
- Verify SENTRY_ORG and SENTRY_PROJECT match Sentry dashboard
- Check build logs for source map upload status

---

## 📊 DEPLOYMENT STATUS

```
Step 2 Progress:
├── ✅ Code committed
├── ✅ Pushed to GitHub
├── ⏳ Vercel account setup
├── ⏳ Project imported
├── ⏳ Environment variables added
├── ⏳ First deployment
├── ⏳ NEXTAUTH_URL updated
└── ⏳ Redeployment

Status: In Progress
Next: Complete Vercel deployment
```

---

**Last Updated:** December 8, 2025 01:20 UTC+8
