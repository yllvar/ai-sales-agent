# CI/CD Pipeline Documentation

> Last Updated: December 2025

## 🚀 Overview

This project uses **GitHub Actions + Vercel** for continuous integration and deployment.

```
┌────────────────────────────────────────────────────────────┐
│                     Push to GitHub                          │
└────────────────────────────┬───────────────────────────────┘
                             │
             ┌───────────────┴───────────────┐
             ▼                               ▼
┌────────────────────────┐     ┌────────────────────────────┐
│    GitHub Actions      │     │          Vercel            │
│   (Quality Checks)     │     │    (Build & Deploy)        │
├────────────────────────┤     ├────────────────────────────┤
│ ✅ TypeScript Check    │     │ ✅ Auto Build              │
│ ✅ ESLint + Prettier   │     │ ✅ Preview Deploy (PRs)    │
│ ✅ Unit Tests (Vitest) │     │ ✅ Production Deploy       │
│ ✅ Build Validation    │     │ ✅ Edge Optimization       │
└────────────────────────┘     └────────────────────────────┘
```

---

## 📁 Workflow Files

### 1. `ci.yml` - Main CI Pipeline

**Triggers:** Every push and PR to `main`

| Job | Description | Duration |
|-----|-------------|----------|
| `typecheck` | TypeScript compilation check | ~1-2 min |
| `lint` | ESLint + Prettier verification | ~1 min |
| `test` | Vitest unit tests with coverage | ~2-3 min |
| `build` | Next.js production build | ~3-5 min |

**Total runtime:** ~5-7 minutes (jobs run in parallel)

### 2. `e2e.yml` - E2E Tests

**Triggers:** Push to `main`, manual dispatch

| Job | Description | Duration |
|-----|-------------|----------|
| `e2e-tests` | Playwright tests (Chromium) | ~10-15 min |

**Artifacts saved:**
- `playwright-report/` - HTML test report
- `test-results/` - Screenshots/videos on failure

### 3. `dependabot.yml` - Automated Updates

**Schedule:** Every Monday at 9am (MYT)

- Groups minor/patch updates together
- Ignores major version updates
- Limited to 5 PRs at a time

---

## 🔧 Required GitHub Secrets

For E2E tests to work, add these secrets in GitHub:

| Secret | Description |
|--------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string (pooled) |
| `DIRECT_URL` | Neon PostgreSQL direct connection |
| `NEXTAUTH_SECRET` | NextAuth.js secret key |

**To add secrets:**
1. Go to GitHub repo → Settings → Secrets and variables → Actions
2. Click "New repository secret"
3. Add each secret

> ⚠️ **Note:** E2E tests will fail without these secrets configured.

---

## 🌐 Vercel Integration

Vercel is connected to this repository and automatically:

- **Preview Deployments**: Creates a unique URL for each PR
- **Production Deployments**: Deploys to production on merge to `main`
- **Build Optimization**: Caches dependencies for faster builds

### Vercel Dashboard

- Project: `pos-syarikat-papa`
- Live URL: [syncpos.xyz](https://syncpos.xyz)

---

## 📊 Workflow Status Badges

Add these badges to your README:

```markdown
![CI](https://github.com/yllvar/POS-syarikat-papa/actions/workflows/ci.yml/badge.svg)
![E2E Tests](https://github.com/yllvar/POS-syarikat-papa/actions/workflows/e2e.yml/badge.svg)
```

---

## 🏃 Running Locally

### Unit Tests
```bash
npm run test              # Run once
npm run test:watch        # Watch mode
npm run test:coverage     # With coverage
npm run test:ui           # Vitest UI
```

### E2E Tests
```bash
npm run test:e2e          # Run all browsers
npm run test:e2e:ui       # Interactive UI mode
npm run test:e2e:debug    # Debug mode
npm run test:e2e:report   # View HTML report
```

### Linting
```bash
npm run lint              # ESLint check
npx prettier --check .    # Prettier check
npx prettier --write .    # Auto-fix formatting
```

---

## 🔄 Workflow Tips

### Skip CI for Minor Changes

Add `[skip ci]` to commit message:
```bash
git commit -m "docs: update readme [skip ci]"
```

### Run E2E Tests Manually

1. Go to Actions tab in GitHub
2. Select "E2E Tests" workflow
3. Click "Run workflow"

### View Test Reports

After workflow runs:
1. Go to the workflow run
2. Scroll to "Artifacts"
3. Download `playwright-report` or `coverage-report`

---

## 🛡️ Branch Protection (Recommended)

Configure in GitHub → Settings → Branches → Add rule:

- **Branch name pattern:** `main`
- ✅ Require status checks before merging
  - Required checks: `typecheck`, `lint`, `test`, `build`
- ✅ Require branches to be up to date
- ✅ Require pull request reviews (optional)

---

## 📈 Coverage Thresholds

Configured in `vitest.config.mts`:

| Metric | Threshold |
|--------|-----------|
| Statements | 80% |
| Branches | 70% |
| Functions | 80% |
| Lines | 80% |

---

## 🔍 Troubleshooting

### Build fails with "Module not found"
```bash
# Regenerate Prisma client
npx prisma generate
```

### E2E tests timeout
- Increase timeout in `playwright.config.ts`
- Check if dev server is starting correctly

### Prettier conflicts with ESLint
```bash
# Run both fixes
npm run lint -- --fix
npx prettier --write .
```
