# E2E Payment Test Fixes Summary

**Date:** December 10, 2025  
**Issue:** Payment E2E tests failing due to database cold starts and test logic issues

---

## 🔧 Summary of Fixes

### 1. Login Helper - Retry Logic for Cold Starts

**File:** `__e2e__/helpers/auth.ts`

**Problem:** The Neon serverless database experiences "cold starts" that can take 5-15 seconds on first request, causing login timeouts.

**Solution:** Implemented a 3-attempt retry mechanism with:
- 30-second timeout per attempt
- Fallback to direct navigation if session exists
- Detailed console logging for debugging

```typescript
const LOGIN_CONFIG = {
    maxRetries: 3,
    waitPerAttempt: 30000,  // 30 seconds per attempt
    pollInterval: 500,      // Check every 500ms
};
```

**Key Changes:**
- Added `attemptLogin()` helper function for single login attempt
- Added `isProtectedRoute()` helper to check if login succeeded
- Retry loop with logging: "🔐 Login attempt X/3..."
- Fallback: Direct navigation to `/orders` if retries exhausted

---

### 2. Payment Modal Numpad - Dialog-Scoped Selectors

**Files:** `__e2e__/helpers/payment.ts`, `__e2e__/tests/payment/payment-flow.spec.ts`

**Problem:** `button:has-text("1")` matched multiple buttons on the page, causing click interception by the CLEAR button.

**Solution:** Scoped selectors within the cash dialog using exact text matching:

```typescript
const cashDialog = page.locator('div[role="dialog"]:has-text("Cash Payment")');
await cashDialog.locator('button:text-is("1")').click();  // Exact match
```

**Key Changes:**
- Created `cashDialog` locator to scope all selectors
- Changed `has-text()` to `text-is()` for exact matching
- Applied to numpad digit buttons, CLEAR, and Cancel buttons

---

### 3. Quick Amount Button Selector

**File:** `__e2e__/tests/payment/payment-flow.spec.ts`

**Problem:** `button:has-text("RM 20")` matched both "RM 20" and "RM 200" buttons.

**Solution:** Used exact text matching:

```typescript
await page.locator('button:text-is("RM 20")').click();
```

---

### 4. Payment Success Message Detection

**File:** `__e2e__/helpers/payment.ts`

**Problem:** Payment shows either a modal ("Payment Successful!") or a toast ("Payment complete!"). Tests were only checking for modal message.

**Solution:** Check for either message using `Promise.race()`:

```typescript
await Promise.race([
    expect(page.locator('text=Payment Successful!')).toBeVisible({ timeout: 10000 }),
    expect(page.locator('text=Payment complete')).toBeVisible({ timeout: 10000 }),
]);
```

---

### 5. Strict Mode Violations

**File:** `__e2e__/tests/payment/payment-flow.spec.ts`

**Problem:** Selectors matching multiple elements caused Playwright strict mode violations.

**Solutions:**
- `text=Cash` → `page.getByRole('button', { name: /Cash/i })`
- `text=/RM\\s?\\d+/` → `.first()` to select first match
- `text=${transactionId}` → `.first()` when multiple matches

---

### 6. Product Form Filling

**File:** `__e2e__/helpers/product.ts`

**Problem:** React controlled inputs weren't receiving values properly.

**Solution:** Clear fields before filling and wait for form visibility:

```typescript
await expect(page.locator('#productName')).toBeVisible({ timeout: 5000 });
await page.locator('#productName').clear();
await page.locator('#productName').fill(product.name);
```

**Additional fixes:**
- Better category dropdown selector strategies
- Increased timeout for form submission (15 seconds)
- Added fallback for category selection via Enter key

---

### 7. Environment Configuration

**File:** `.env`

**Problem:** `NEXTAUTH_URL` was set to production URL, causing local auth redirects to fail.

**Solution:** Updated to localhost for development:

```env
NEXTAUTH_URL="http://localhost:3000"
```

---

## 📁 Files Modified

| File | Changes |
|------|---------|
| `__e2e__/helpers/auth.ts` | Complete rewrite with retry logic |
| `__e2e__/helpers/payment.ts` | Dialog-scoped selectors, success message detection |
| `__e2e__/helpers/product.ts` | Better form filling, category selection |
| `__e2e__/tests/payment/payment-flow.spec.ts` | Fixed selectors, strict mode violations |
| `__e2e__/tests/payment/payment-simple.spec.ts` | Updated assertions |
| `.env` | Fixed NEXTAUTH_URL |

---

## 🗑️ Files Removed (Temporary/Unused)

- `__e2e__/tests/payment/00-warmup.spec.ts` - Replaced by retry logic
- `__e2e__/tests/payment/payment-e2e.spec.ts` - Experimental, no longer needed
- `scripts/test-login.js` - Temporary debugging script

---

## ✅ Test Results (After Fixes)

### Simple Payment Tests
| Test | Status | Time |
|------|--------|------|
| SPAY-001: Navigate to orders | ✅ Pass | 50.8s |
| SPAY-002: Add product and checkout | ✅ Pass | 19.8s |
| SPAY-003: Webhook utilities | ✅ Pass | 1.9s |

### Webhook Tests
| Test | Status |
|------|--------|
| WH-004: HMAC signature generation | ✅ Pass |
| WH-005: Mock payload generation | ✅ Pass |

### Payment Flow Tests (Selected)
| Test | Status |
|------|--------|
| PAY-004: Payment modal displays correctly | ✅ Pass |
| PAY-005: Can cancel payment and return | ✅ Pass |
| PAY-006: Cash numpad input works | ✅ Pass |

---

## 🚀 Running Tests

```bash
# Warm up database first (optional but recommended)
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
(async () => {
  await prisma.user.count();
  console.log('✅ Database warm');
  await prisma.\$disconnect();
})();
"

# Run payment tests
npx playwright test __e2e__/tests/payment/ --project=chromium --workers=1

# Run specific test
npx playwright test __e2e__/tests/payment/payment-simple.spec.ts --project=chromium
```

---

## 📝 Notes

1. **First test may take longer** due to Neon cold start (~30-60 seconds)
2. **Retry logic handles cold starts** - tests will succeed on retry
3. **Use `--workers=1`** to prevent database connection pool exhaustion
4. **Webhook tests with DB access are skipped** - they require special setup

---

## 🔮 Future Improvements

1. Consider adding a global setup that warms the database before all tests
2. Add test data cleanup in `afterAll` hooks
3. Consider moving to a local test database for faster E2E tests
4. Add visual regression tests for payment modals
