# 🚀 CI/CD & Monitoring Documentation

> **Last Updated:** December 21, 2025  
> **Version:** 2.0.0  
> **Status:** ✅ **PRODUCTION READY**

---

## 📋 Executive Summary

This document provides a comprehensive audit and documentation of the **CI/CD pipeline** and **Sentry monitoring integration** for the syncPOS application. The infrastructure is designed for enterprise-grade reliability, security, and observability.

### Key Infrastructure Components

| Component | Technology | Status |
|-----------|------------|--------|
| **CI Pipeline** | GitHub Actions | ✅ Active |
| **E2E Testing** | Playwright | ✅ Active |
| **Deployment** | Vercel | ✅ Connected |
| **Error Monitoring** | Sentry | ✅ Integrated |
| **Dependency Updates** | Dependabot | ✅ Configured |

---

## 🔄 CI/CD Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           GitHub Repository                                   │
│                        (yllvar/POS-syarikat-papa)                            │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
                    ▼                         ▼
         ┌──────────────────┐      ┌──────────────────────┐
         │  GitHub Actions  │      │       Vercel         │
         │  (CI Pipeline)   │      │  (Build & Deploy)    │
         ├──────────────────┤      ├──────────────────────┤
         │ ✅ TypeScript    │      │ ✅ Preview Deploys   │
         │ ✅ ESLint        │      │ ✅ Production Deploy │
         │ ✅ Unit Tests    │      │ ✅ Edge Functions    │
         │ ✅ Build Check   │      │ ✅ Cron Jobs         │
         │ ✅ E2E Tests     │      └──────────────────────┘
         └────────┬─────────┘                 │
                  │                           │
                  ▼                           ▼
         ┌──────────────────┐      ┌──────────────────────┐
         │     Sentry       │      │   Production URL     │
         │  (Monitoring)    │      │   syncpos.xyz        │
         ├──────────────────┤      └──────────────────────┘
         │ ✅ Error Tracking│
         │ ✅ Performance   │
         │ ✅ Session Replay│
         │ ✅ Source Maps   │
         └──────────────────┘
```

---

## 📁 GitHub Actions Workflows

### 1. Main CI Pipeline (`ci.yml`)

**Location:** `.github/workflows/ci.yml`

**Triggers:**
- ✅ Push to `main` branch
- ✅ Pull requests to `main` branch

**Jobs (Run in Parallel):**

| Job | Name | Description | Duration |
|-----|------|-------------|----------|
| `typecheck` | 🔍 TypeScript Check | Runs `tsc --noEmit` to verify type safety | ~1-2 min |
| `lint` | 🧹 Lint & Format | ESLint + Prettier checks | ~1 min |
| `test` | 🧪 Unit Tests | Vitest with coverage report | ~2-3 min |
| `build` | 🏗️ Build Verification | Full Next.js production build | ~3-5 min |
| `ci-success` | ✅ CI Success | Final status gate | ~1 sec |

**Job Dependencies:**
```
typecheck ─┐
           ├──→ build ──→ ci-success
lint ──────┤
           │
test ──────┘
```

**Concurrency Control:**
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```
> This ensures that only one CI run per branch is active, canceling older runs.

**Key Features:**
- ✅ Uses Node.js v20
- ✅ npm cache for faster installs
- ✅ Prisma client generation
- ✅ Coverage report upload to artifacts
- ✅ Dummy environment variables for build-time validation

---

### 2. E2E Tests Pipeline (`e2e.yml`)

**Location:** `.github/workflows/e2e.yml`

**Triggers:**
- ✅ Push to `main` branch
- ✅ Manual workflow dispatch

**Job Configuration:**

| Setting | Value |
|---------|-------|
| **Browser** | Chromium only (for speed) |
| **Timeout** | 30 minutes |
| **Runner** | Ubuntu latest |

**Artifacts Saved:**
- 📊 `playwright-report/` - HTML test report (7 days retention)
- 📸 `test-results/` - Screenshots/videos on failure (7 days retention)

**Required GitHub Secrets:**
```
DATABASE_URL          # Neon PostgreSQL connection (pooled)
DIRECT_URL           # Neon PostgreSQL direct connection
NEXTAUTH_SECRET      # NextAuth.js secret key
STRIPE_SECRET_KEY    # Stripe API key
RESEND_API_KEY       # Email service API key
```

---

### 3. Dependabot Configuration (`dependabot.yml`)

**Location:** `.github/dependabot.yml`

**NPM Dependencies:**
| Setting | Value |
|---------|-------|
| **Schedule** | Weekly (Monday 9:00 AM MYT) |
| **PR Limit** | 5 open PRs max |
| **Commit Prefix** | `deps` |
| **Labels** | `dependencies`, `automated` |
| **Grouping** | Minor + Patch updates together |
| **Ignored** | Major version updates |

**GitHub Actions:**
| Setting | Value |
|---------|-------|
| **Schedule** | Weekly (Monday) |
| **PR Limit** | 3 open PRs max |
| **Commit Prefix** | `ci` |
| **Labels** | `ci`, `automated` |

---

## 🛡️ Sentry Monitoring Integration

### Configuration Files

| File | Purpose | Runtime |
|------|---------|---------|
| `instrumentation.ts` | Server-side & Edge Sentry init | Node.js / Edge |
| `instrumentation-client.ts` | Client-side Sentry init | Browser |
| `next.config.mjs` | Webpack plugin & source maps | Build time |
| `lib/logger.ts` | Centralized logging with Sentry | All |

---

### Server-Side Configuration (`instrumentation.ts`)

```typescript
// Key Configuration
{
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: production ? 0.1 : 1.0,  // 10% in prod
  replaysSessionSampleRate: 0.1,              // 10% of sessions
  replaysOnErrorSampleRate: 1.0,              // 100% on errors
  integrations: [
    Sentry.prismaIntegration(),  // Database query tracking
  ],
}
```

**Filtering Rules:**
- ✅ Ignores `ECONNRESET` and `ETIMEDOUT` (common in serverless)
- ✅ Filters `ResizeObserver loop` errors
- ✅ Excludes `/api/health` and `/monitoring` transactions

---

### Client-Side Configuration (`instrumentation-client.ts`)

```typescript
// Key Configuration
{
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: production ? 0.1 : 1.0,
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,       // Privacy: mask text
      blockAllMedia: true,     // Privacy: block images/videos
      maskAllInputs: true,     // Privacy: mask form inputs
    }),
  ],
}
```

**Ignored Errors:**
- ResizeObserver loop errors
- Non-Error promise rejections
- Network/fetch failures
- Browser extension errors
- ISP-injected code errors

**Denied URLs:**
- Browser extensions (`chrome://`, `moz-extension://`)

---

### Next.js Sentry Webpack Plugin (`next.config.mjs`)

```javascript
const sentryWebpackPluginOptions = {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  reactComponentAnnotation: { enabled: true },
  tunnelRoute: "/monitoring",        // Ad-blocker bypass
  hideSourceMaps: true,              // Production security
  disableLogger: true,               // Reduce bundle size
  automaticVercelMonitors: true,     // Vercel Cron monitoring
};
```

---

### Centralized Logger (`lib/logger.ts`)

The logger provides structured logging with automatic Sentry integration:

| Level | Console (Dev) | Sentry (Prod) |
|-------|---------------|---------------|
| `debug` | ✅ | ❌ (not sent) |
| `info` | ✅ | 📍 Breadcrumb |
| `warn` | ✅ | ⚠️ Warning message |
| `error` | ✅ | 🔴 Exception + stack trace |
| `fatal` | ✅ | 🚨 Fatal exception |

**Additional Features:**
- `setUser()` - Attach user context (id, email, tenantId, role)
- `clearUser()` - Clear user context on logout
- `setTags()` - Custom filtering tags
- `setContext()` - Custom context data
- `createRouteLogger()` - Route-specific logger factory
- `createFeatureLogger()` - Feature-specific logger factory

---

### Test Sentry Endpoint

**URL:** `/api/test-sentry`

**Query Parameters:**
| Type | Description |
|------|-------------|
| `info` | Test info breadcrumb |
| `warn` | Test warning capture |
| `error` | Test error with stack trace |
| `fatal` | Test fatal error |
| `crash` | Test unhandled exception |
| `user` | Test user context |
| `tags` | Test custom tags |

**Test Script:** `./test-sentry.sh`

---

## 🌐 Vercel Deployment Configuration

### `vercel.json`

**Region:** Singapore (`sin1`)

**Cron Jobs:**
| Endpoint | Schedule | Description |
|----------|----------|-------------|
| `/api/cron/anomaly-scan` | Every 4 hours | AI anomaly detection |
| `/api/cron/daily-summary` | 8:00 AM daily | Daily reports |
| `/api/cron/weekly-report` | 9:00 AM Monday | Weekly analytics |

**Security Headers:**
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `X-XSS-Protection: 1; mode=block`

**Cache Headers:**
- Static assets: 1 year (`max-age=31536000, immutable`)
- `/_next/static/*`: 1 year (immutable)

---

## 📊 Environment Variables Required

### For CI Pipeline (GitHub Secrets)

| Variable | Required For | Description |
|----------|--------------|-------------|
| `DATABASE_URL` | E2E Tests | Pooled Neon PostgreSQL URL |
| `DIRECT_URL` | E2E Tests | Direct Neon PostgreSQL URL |
| `NEXTAUTH_SECRET` | E2E Tests | NextAuth.js secret |
| `STRIPE_SECRET_KEY` | E2E Tests | Stripe API key |
| `RESEND_API_KEY` | E2E Tests | Resend email API key |

### For Production (Vercel Environment)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL (pooled) |
| `DIRECT_URL` | Neon PostgreSQL (direct) |
| `NEXTAUTH_SECRET` | NextAuth secret key |
| `NEXTAUTH_URL` | Production URL |
| `SENTRY_DSN` | Sentry Data Source Name |
| `NEXT_PUBLIC_SENTRY_DSN` | Client-side Sentry DSN |
| `SENTRY_ORG` | Sentry organization slug |
| `SENTRY_PROJECT` | Sentry project name |
| `SENTRY_AUTH_TOKEN` | Sentry auth token (source maps) |
| `STRIPE_SECRET_KEY` | Stripe API key |
| `RESEND_API_KEY` | Resend email API key |
| `WEATHER_API` | OpenWeatherMap API key |

---

## ✅ CI/CD Audit Results

### Strengths

| Area | Assessment | Score |
|------|------------|-------|
| **Pipeline Structure** | Parallel jobs, proper dependencies | 🟢 Excellent |
| **Concurrency Control** | Auto-cancels outdated runs | 🟢 Excellent |
| **Test Coverage** | Unit + E2E + Coverage reports | 🟢 Excellent |
| **Artifact Management** | Reports saved with retention | 🟢 Excellent |
| **Dependency Management** | Dependabot with grouping | 🟢 Excellent |
| **Sentry Integration** | Full stack coverage | 🟢 Excellent |
| **Privacy Controls** | Session replay masking | 🟢 Excellent |
| **Error Filtering** | Noise reduction configured | 🟢 Excellent |

### Recommendations for Improvement

| Priority | Recommendation | Impact |
|----------|----------------|--------|
| 🟡 Medium | Add branch protection rules | Enforce PR reviews |
| 🟡 Medium | Enable PR-triggered E2E tests | Earlier bug detection |
| 🟢 Low | Add Codecov integration | Coverage tracking |
| 🟢 Low | Add Lighthouse CI | Performance regression detection |
| 🟢 Low | Add security scanning (CodeQL) | Vulnerability detection |

---

## 📈 Monitoring Dashboard

### Sentry Features Enabled

| Feature | Status | Configuration |
|---------|--------|---------------|
| **Error Tracking** | ✅ Active | Auto-capture + manual logging |
| **Performance Monitoring** | ✅ Active | 10% sample rate in production |
| **Session Replay** | ✅ Active | 10% sessions, 100% on errors |
| **Prisma Integration** | ✅ Active | Database query tracking |
| **React Component Annotation** | ✅ Active | Component names in breadcrumbs |
| **Source Maps** | ✅ Active | Hidden from client, uploaded in CI |
| **Ad-blocker Bypass** | ✅ Active | Tunnel route: `/monitoring` |
| **Vercel Cron Monitors** | ✅ Active | Automatic cron monitoring |

### Error Filtering Summary

**Ignored Errors:**
- ResizeObserver loop errors
- Non-Error promise rejections
- Generic network failures (`Failed to fetch`)
- Browser extension errors

**Ignored Transactions:**
- `/api/health` endpoints
- `/monitoring` endpoint

**Filtered Network Errors:**
- `ECONNRESET`
- `ETIMEDOUT`

---

## 🛡️ Security Considerations

### Headers (via `next.config.mjs` & `vercel.json`)

| Header | Value | Protection |
|--------|-------|------------|
| `Strict-Transport-Security` | 63072000s, includeSubDomains, preload | HTTPS enforcement |
| `X-Frame-Options` | SAMEORIGIN | Clickjacking prevention |
| `X-Content-Type-Options` | nosniff | MIME sniffing prevention |
| `X-XSS-Protection` | 1; mode=block | XSS attack mitigation |
| `Referrer-Policy` | origin-when-cross-origin | Referrer leakage prevention |
| `Permissions-Policy` | camera=(), microphone=(self), geolocation=() | Feature restrictions |
| `X-DNS-Prefetch-Control` | on | Performance optimization |

### Source Map Security

- ✅ Source maps hidden from client bundles (`hideSourceMaps: true`)
- ✅ Source maps uploaded to Sentry only in CI
- ✅ Sentry logger tree-shaken (`disableLogger: true`)

---

## 🔧 Local Development Commands

### Running CI Checks Locally

```bash
# TypeScript check
npx tsc --noEmit

# Linting
npm run lint
npx prettier --check "**/*.{js,jsx,ts,tsx,json,css,md}"

# Unit tests
npm run test              # Single run
npm run test:watch        # Watch mode
npm run test:coverage     # With coverage

# E2E tests
npm run test:e2e          # All browsers
npm run test:e2e:ui       # Interactive UI
npm run test:e2e:debug    # Debug mode

# Build verification
npm run build
```

### Testing Sentry Integration

```bash
# Run test script
./test-sentry.sh

# Or manually test endpoints
curl "http://localhost:3000/api/test-sentry?type=info"
curl "http://localhost:3000/api/test-sentry?type=error"
curl "http://localhost:3000/api/test-sentry?type=fatal"
```

---

## 📅 Maintenance Schedule

| Task | Frequency | Automation |
|------|-----------|------------|
| **Dependency Updates** | Weekly (Monday) | ✅ Dependabot |
| **CI Workflow Updates** | Weekly (Monday) | ✅ Dependabot |
| **Security Patches** | As needed | Manual review |
| **Sentry Alerts Review** | Daily | Manual |
| **Performance Analysis** | Weekly | Manual |

---

## 🚨 Incident Response

### When CI Fails

1. Check GitHub Actions tab for failure details
2. Download artifacts for test reports
3. Fix locally and push fix
4. CI will re-run automatically

### When Sentry Reports Errors

1. Check Sentry dashboard for error details
2. Review stack trace and breadcrumbs
3. Check session replay if available
4. Fix, test locally, and deploy

### When E2E Tests Fail

1. Download `test-results` artifact
2. Review screenshots/videos
3. Run `npm run test:e2e:debug` locally
4. Fix and push

---

## 📚 Related Documentation

| Document | Location |
|----------|----------|
| CI/CD Pipeline | `docs/CI_CD_PIPELINE.md` |
| Sentry Setup (Archive) | `docs/archive/SENTRY_COMPLETE.md` |
| Deployment Guide | `docs/deployment/DEPLOYMENT_GUIDE.md` |
| Testing Guide | `docs/TESTING_GUIDE.md` |
| Complete Testing Guide | `COMPLETE_TESTING_GUIDE.md` |

---

## ✨ Summary

The syncPOS application has a **production-grade CI/CD pipeline** with:

- 🔄 **Automated Quality Gates**: TypeScript, ESLint, Prettier, Vitest
- 🎭 **End-to-End Testing**: Playwright with Chromium
- 📦 **Dependency Management**: Dependabot with smart grouping
- 🚀 **Continuous Deployment**: Vercel with preview/production environments
- 🛡️ **Error Monitoring**: Sentry with full-stack coverage
- 📊 **Performance Monitoring**: 10% sample rate, Prisma integration
- 🎥 **Session Replay**: Privacy-focused error debugging
- 🔒 **Security**: Comprehensive headers, source map protection

**Overall CI/CD Health: 🟢 Excellent**

---

*Generated by CI/CD Audit - December 21, 2025*
