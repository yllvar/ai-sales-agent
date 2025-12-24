# Step 2: Deploy to Staging - Complete Guide

**Estimated Time:** 15-20 minutes  
**Status:** Ready after Step 1 complete

---

## 🎯 OBJECTIVE
Deploy your POS application to Vercel staging environment for testing before production.

---

## 📋 PREREQUISITES
- ✅ Step 1 complete (Sentry activated)
- ✅ GitHub account
- ✅ Vercel account (free tier is fine)
- ✅ All environment variables ready

---

## 🔧 STEP-BY-STEP INSTRUCTIONS

### 1. Prepare Your Repository (5 minutes)

#### Option A: Create New GitHub Repository

1. **Go to GitHub:**
   ```
   https://github.com/new
   ```

2. **Create repository:**
   ```
   Repository name: pos-syarikat-papa
   Description: POS System for Syarikat Papa
   Visibility: Private (recommended)
   ✓ Do NOT initialize with README (you already have one)
   ```

3. **Push your code:**
   ```bash
   cd /Users/apple/POS-syarikat-papa
   
   # Initialize git if not already done
   git init
   
   # Add all files
   git add .
   
   # Commit
   git commit -m "Production-ready POS application with Sentry monitoring"
   
   # Add remote
   git remote add origin https://github.com/YOUR_USERNAME/pos-syarikat-papa.git
   
   # Push
   git branch -M main
   git push -u origin main
   ```

#### Option B: Use Existing Repository

```bash
# Commit latest changes
git add .
git commit -m "Add Sentry monitoring and production configs"
git push
```

---

### 2. Set Up Vercel Account (2 minutes)

1. **Go to Vercel:**
   ```
   https://vercel.com/signup
   ```

2. **Sign up with GitHub** (recommended)
   - Click "Continue with GitHub"
   - Authorize Vercel

---

### 3. Import Your Project (3 minutes)

1. **Click "Add New Project"**

2. **Import Git Repository:**
   - Select your GitHub repository: `pos-syarikat-papa`
   - Click "Import"

3. **Configure Project:**
   ```
   Framework Preset: Next.js (auto-detected)
   Root Directory: ./
   Build Command: npm run build (default)
   Output Directory: .next (default)
   Install Command: npm install (default)
   ```

4. **DON'T DEPLOY YET** - Click "Environment Variables" first

---

### 4. Add Environment Variables (5 minutes)

**IMPORTANT:** Add ALL these variables before deploying

1. **Click "Environment Variables" tab**

2. **Add each variable:**

#### Database (Neon)
```
DATABASE_URL = your-neon-database-url
DIRECT_URL = your-neon-direct-url
```

#### NextAuth
```
NEXTAUTH_SECRET = your-nextauth-secret
NEXTAUTH_URL = https://your-app.vercel.app (Vercel will provide this)
```

#### Email (Resend)
```
RESEND_API_KEY = your-resend-api-key
RESEND_FROM_EMAIL = noreply@your-domain.com
```

#### Weather API
```
WEATHER_API = your-openweathermap-api-key
```

#### Sentry (from Step 1)
```
SENTRY_DSN = your-sentry-dsn
NEXT_PUBLIC_SENTRY_DSN = your-sentry-dsn
SENTRY_ORG = your-org-slug
SENTRY_PROJECT = pos-syarikat-papa
SENTRY_AUTH_TOKEN = your-sentry-auth-token
```

#### System
```
NODE_ENV = production
```

3. **For each variable:**
   - Name: Variable name
   - Value: Variable value
   - Environment: Select "Production" AND "Preview"
   - Click "Add"

---

### 5. Deploy to Staging (2 minutes)

1. **After adding all variables, click "Deploy"**

2. **Wait for deployment** (2-3 minutes)
   - You'll see build logs
   - Sentry will upload source maps
   - Database migrations will run

3. **Deployment complete!**
   - You'll get a URL like: `https://pos-syarikat-papa-xxx.vercel.app`

---

### 6. Update NEXTAUTH_URL (1 minute)

1. **Copy your Vercel URL**

2. **Go to Project Settings → Environment Variables**

3. **Edit `NEXTAUTH_URL`:**
   ```
   Old: https://your-app.vercel.app
   New: https://pos-syarikat-papa-xxx.vercel.app
   ```

4. **Save and Redeploy:**
   - Go to Deployments tab
   - Click "..." on latest deployment
   - Click "Redeploy"

---

### 7. Run Database Migrations (2 minutes)

Your Prisma migrations should run automatically, but verify:

1. **Check build logs** for:
   ```
   ✓ Prisma schema loaded
   ✓ Migrations applied
   ```

2. **If migrations didn't run:**
   ```bash
   # Connect to your Neon database
   # Run migrations manually
   npx prisma migrate deploy
   ```

---

## ✅ VERIFICATION CHECKLIST

After deployment, verify:

- [ ] Deployment successful (green checkmark)
- [ ] App URL accessible
- [ ] Homepage loads correctly
- [ ] No console errors
- [ ] Sentry source maps uploaded
- [ ] Environment variables set correctly

---

## 🧪 QUICK SMOKE TEST

1. **Visit your staging URL:**
   ```
   https://pos-syarikat-papa-xxx.vercel.app
   ```

2. **Check homepage loads**

3. **Try to access a protected route:**
   ```
   https://pos-syarikat-papa-xxx.vercel.app/dashboard
   ```
   - Should redirect to sign-in

4. **Check Sentry is working:**
   - Any errors should appear in Sentry dashboard

---

## 🎯 STAGING ENVIRONMENT READY

Your staging environment is now:
- ✅ Deployed on Vercel
- ✅ Connected to production database
- ✅ Sentry monitoring active
- ✅ All environment variables set
- ✅ Ready for comprehensive testing

---

## 📝 IMPORTANT NOTES

### Staging vs Production

**Staging (Current):**
- URL: `pos-syarikat-papa-xxx.vercel.app`
- Purpose: Testing before production
- Database: Can use same as production OR separate test database
- Monitoring: Same Sentry project (different environment tag)

**Production (Next):**
- URL: Your custom domain
- Purpose: Live users
- Database: Production database
- Monitoring: Same Sentry project

### Vercel Deployment Branches

- **main branch** → Production deployment
- **Other branches** → Preview deployments (staging)

To keep staging separate:
```bash
# Create staging branch
git checkout -b staging
git push origin staging

# Set staging branch as default in Vercel
# Project Settings → Git → Production Branch → staging
```

---

## 🆘 TROUBLESHOOTING

### Issue: Build fails
**Solutions:**
1. Check build logs for specific error
2. Verify all environment variables are set
3. Check `package.json` scripts are correct
4. Ensure `next.config.mjs` is valid

### Issue: Database connection fails
**Solutions:**
1. Verify `DATABASE_URL` and `DIRECT_URL` are correct
2. Check Neon database is accessible
3. Verify connection string has `?sslmode=require`
4. Check IP allowlist in Neon (should allow all for Vercel)

### Issue: NextAuth not working
**Solutions:**
1. Verify `NEXTAUTH_URL` matches your Vercel URL
2. Check `NEXTAUTH_SECRET` is set
3. Ensure database has NextAuth tables (run migrations)
4. Check Resend API key is valid

### Issue: Sentry not receiving errors
**Solutions:**
1. Check `SENTRY_DSN` is correct
2. Verify `SENTRY_AUTH_TOKEN` has correct scopes
3. Check build logs for source map upload
4. Trigger a test error and wait 1-2 minutes

### Issue: Environment variables not working
**Solutions:**
1. Ensure variables are set for "Production" AND "Preview"
2. Redeploy after adding variables
3. Check variable names match exactly (case-sensitive)
4. No quotes needed in Vercel UI

---

## ✅ COMPLETION

When your staging URL loads successfully and you can access the homepage, you're done!

**Next Step:** Proceed to Step 3 - Test Everything

---

## 📋 STAGING DEPLOYMENT SUMMARY

```
Staging URL: https://pos-syarikat-papa-xxx.vercel.app
Status: ✅ Deployed
Database: Connected
Monitoring: Active
Environment: Production (staging branch)
Ready for: Comprehensive testing
```

---

**Last Updated:** December 8, 2025 01:15 UTC+8
