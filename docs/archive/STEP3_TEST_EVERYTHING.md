# Step 3: Test Everything - Complete Guide

**Estimated Time:** 30-45 minutes  
**Status:** Ready after Step 2 complete

---

## 🎯 OBJECTIVE
Comprehensively test your POS application on staging to ensure everything works before going to production.

---

## 📋 PREREQUISITES
- ✅ Step 1 complete (Sentry activated)
- ✅ Step 2 complete (Deployed to staging)
- ✅ Staging URL accessible
- ✅ Test user account ready

---

## 🧪 COMPREHENSIVE TEST PLAN

### PHASE 1: Security & Authentication Tests (10 minutes)

#### Test 1.1: Security Headers
```bash
# Check security headers are present
curl -I https://your-staging-url.vercel.app

# Should see:
# ✓ Strict-Transport-Security
# ✓ X-Frame-Options: SAMEORIGIN
# ✓ X-Content-Type-Options: nosniff
# ✓ X-XSS-Protection
# ✓ Referrer-Policy
# ✓ Permissions-Policy
```

**Expected:** All 7 security headers present  
**Status:** [ ]

---

#### Test 1.2: API Route Protection
```bash
# Test unprotected access (should fail with 401)
curl https://your-staging-url.vercel.app/api/dashboard

# Expected response:
# {"error":"Unauthorized - Please sign in"}
# Status: 401
```

**Test these routes (all should return 401):**
- [ ] `/api/dashboard`
- [ ] `/api/transactions`
- [ ] `/api/product`
- [ ] `/api/storage`
- [ ] `/api/profit?start=2024-01-01&end=2024-12-31`

**Expected:** All routes return 401 Unauthorized  
**Status:** [ ]

---

#### Test 1.3: Sign Up Flow
1. **Go to:** `https://your-staging-url.vercel.app/auth/signup`

2. **Fill in form:**
   ```
   Name: Test User
   Email: test@example.com
   Password: TestPassword123!
   ```

3. **Submit form**

4. **Check:**
   - [ ] User created successfully
   - [ ] Verification email sent (check Resend dashboard)
   - [ ] Redirected to verification page

**Expected:** User created, email sent  
**Status:** [ ]

---

#### Test 1.4: Email Verification
1. **Check your email** (or Resend dashboard for test mode)

2. **Click verification link**

3. **Check:**
   - [ ] Redirected to success page
   - [ ] Email marked as verified in database

**Expected:** Email verified successfully  
**Status:** [ ]

---

#### Test 1.5: Sign In Flow
1. **Go to:** `https://your-staging-url.vercel.app/auth/signin`

2. **Sign in with verified account:**
   ```
   Email: test@example.com
   Password: TestPassword123!
   ```

3. **Check:**
   - [ ] Sign in successful
   - [ ] Redirected to dashboard
   - [ ] Session created
   - [ ] User info displayed

**Expected:** Successful sign in  
**Status:** [ ]

---

#### Test 1.6: Unverified User Block
1. **Create another user** (don't verify email)

2. **Try to sign in**

3. **Check:**
   - [ ] Sign in blocked
   - [ ] Error message: "Please verify your email"

**Expected:** Unverified users cannot sign in  
**Status:** [ ]

---

#### Test 1.7: Password Reset Flow
1. **Go to:** `https://your-staging-url.vercel.app/auth/forgot-password`

2. **Enter email**

3. **Check:**
   - [ ] Reset email sent
   - [ ] Reset link works
   - [ ] Can set new password
   - [ ] Can sign in with new password

**Expected:** Password reset works  
**Status:** [ ]

---

### PHASE 2: Core Functionality Tests (15 minutes)

#### Test 2.1: Dashboard Access
1. **Sign in as verified user**

2. **Go to:** `https://your-staging-url.vercel.app/dashboard`

3. **Check:**
   - [ ] Dashboard loads
   - [ ] Total stock displayed
   - [ ] Total amount displayed
   - [ ] Total quantity displayed
   - [ ] No console errors

**Expected:** Dashboard displays correct data  
**Status:** [ ]

---

#### Test 2.2: Product Management

**Create Product:**
1. **Go to Products page**

2. **Click "Add Product"**

3. **Fill in:**
   ```
   Product Name: Test Product
   Stock: 100
   Buy Price: 10.00
   Sell Price: 15.00
   Category: FOOD
   ```

4. **Submit**

5. **Check:**
   - [ ] Product created
   - [ ] Appears in product list
   - [ ] Correct data displayed

**Expected:** Product created successfully  
**Status:** [ ]

---

**Update Product:**
1. **Click "Edit" on test product**

2. **Change:**
   ```
   Stock: 150
   Sell Price: 18.00
   ```

3. **Submit**

4. **Check:**
   - [ ] Product updated
   - [ ] Changes reflected immediately

**Expected:** Product updated successfully  
**Status:** [ ]

---

**Delete Product:**
1. **Click "Delete" on test product**

2. **Confirm deletion**

3. **Check:**
   - [ ] Product deleted
   - [ ] Removed from list

**Expected:** Product deleted successfully  
**Status:** [ ]

---

#### Test 2.3: Transaction Management

**Create Transaction:**
1. **Go to Transactions page**

2. **Click "New Transaction"**

3. **Add products to transaction**

4. **Check:**
   - [ ] Transaction created
   - [ ] Products added
   - [ ] Total calculated correctly

**Expected:** Transaction created  
**Status:** [ ]

---

**Update Transaction:**
1. **Edit transaction**

2. **Change quantities**

3. **Check:**
   - [ ] Transaction updated
   - [ ] Total recalculated
   - [ ] Stock updated

**Expected:** Transaction updated  
**Status:** [ ]

---

#### Test 2.4: Inventory Management

**Restock All Products:**
1. **Go to Restock page**

2. **Enter stock amount: 50**

3. **Submit**

4. **Check:**
   - [ ] All products restocked
   - [ ] Stock increased by 50

**Expected:** All products restocked  
**Status:** [ ]

---

**Restock Single Product:**
1. **Select a product**

2. **Enter stock amount: 25**

3. **Submit**

4. **Check:**
   - [ ] Product restocked
   - [ ] Stock increased by 25

**Expected:** Product restocked  
**Status:** [ ]

---

#### Test 2.5: Reports & Analytics

**Sales Report:**
1. **Go to Reports page**

2. **Select date range**

3. **Check:**
   - [ ] Sales data displayed
   - [ ] Chart renders correctly
   - [ ] Data accurate

**Expected:** Sales report works  
**Status:** [ ]

---

**Profit Report:**
1. **Go to Profit page**

2. **Select date range**

3. **Check:**
   - [ ] Profit calculated
   - [ ] Chart displays
   - [ ] Data accurate

**Expected:** Profit report works  
**Status:** [ ]

---

**Favorite Products:**
1. **Go to Favorite Products page**

2. **Check:**
   - [ ] Top 5 products displayed
   - [ ] Sorted by quantity sold
   - [ ] Data accurate

**Expected:** Favorite products displayed  
**Status:** [ ]

---

### PHASE 3: Monitoring & Error Handling Tests (10 minutes)

#### Test 3.1: Sentry Error Tracking

**Trigger Test Error:**
```bash
# Create test error route temporarily
curl https://your-staging-url.vercel.app/api/test-error
```

**Check Sentry:**
1. **Go to:** https://sentry.io/
2. **Select your project**
3. **Check Issues tab**
4. **Verify:**
   - [ ] Error appears
   - [ ] Stack trace visible
   - [ ] Source maps working (shows original code)
   - [ ] User context captured

**Expected:** Error tracked in Sentry  
**Status:** [ ]

---

#### Test 3.2: Input Validation

**Test Invalid Product:**
```bash
curl -X POST https://your-staging-url.vercel.app/api/product \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "",
    "stockProduct": -1,
    "buyPrice": 0,
    "sellPrice": 0,
    "category": "INVALID"
  }'

# Expected: 400 Bad Request with validation errors
```

**Check:**
- [ ] Returns 400 status
- [ ] Validation errors clear
- [ ] No server crash

**Expected:** Validation works correctly  
**Status:** [ ]

---

#### Test 3.3: Error Responses

**Test 404:**
```bash
curl https://your-staging-url.vercel.app/api/nonexistent

# Expected: 404 Not Found
```

**Test 500:**
```bash
# Trigger database error (invalid query)
curl https://your-staging-url.vercel.app/api/product/invalid-id

# Expected: 500 with safe error message (no sensitive data)
```

**Check:**
- [ ] Errors don't leak sensitive info
- [ ] Error messages user-friendly
- [ ] Logged to Sentry

**Expected:** Safe error handling  
**Status:** [ ]

---

### PHASE 4: Performance & Load Tests (5 minutes)

#### Test 4.1: Page Load Speed

**Test homepage:**
```bash
curl -w "@-" -o /dev/null -s https://your-staging-url.vercel.app <<'EOF'
    time_namelookup:  %{time_namelookup}\n
       time_connect:  %{time_connect}\n
    time_appconnect:  %{time_appconnect}\n
      time_redirect:  %{time_redirect}\n
   time_pretransfer:  %{time_pretransfer}\n
 time_starttransfer:  %{time_starttransfer}\n
                    ----------\n
         time_total:  %{time_total}\n
EOF
```

**Check:**
- [ ] Total time < 2 seconds
- [ ] No timeout errors

**Expected:** Fast page loads  
**Status:** [ ]

---

#### Test 4.2: API Response Times

**Test dashboard API:**
```bash
time curl https://your-staging-url.vercel.app/api/dashboard
```

**Check:**
- [ ] Response time < 1 second
- [ ] No database timeout

**Expected:** Fast API responses  
**Status:** [ ]

---

#### Test 4.3: Concurrent Requests

**Test multiple requests:**
```bash
# Run 10 concurrent requests
for i in {1..10}; do
  curl https://your-staging-url.vercel.app/api/dashboard &
done
wait
```

**Check:**
- [ ] All requests succeed
- [ ] No connection pool errors
- [ ] No timeouts

**Expected:** Handles concurrent requests  
**Status:** [ ]

---

### PHASE 5: Mobile & Browser Compatibility (5 minutes)

#### Test 5.1: Browser Testing

**Test on:**
- [ ] Chrome (desktop)
- [ ] Firefox (desktop)
- [ ] Safari (desktop)
- [ ] Chrome (mobile)
- [ ] Safari (mobile)

**Check each:**
- [ ] Layout correct
- [ ] All features work
- [ ] No console errors
- [ ] Responsive design works

**Expected:** Works on all browsers  
**Status:** [ ]

---

#### Test 5.2: Mobile Responsiveness

**Test on mobile device or DevTools:**
1. **Open DevTools**
2. **Toggle device toolbar**
3. **Test different screen sizes:**
   - [ ] iPhone SE (375px)
   - [ ] iPhone 12 Pro (390px)
   - [ ] iPad (768px)
   - [ ] Desktop (1920px)

**Check:**
- [ ] Layout adapts
- [ ] No horizontal scroll
- [ ] Buttons accessible
- [ ] Forms usable

**Expected:** Fully responsive  
**Status:** [ ]

---

## ✅ TEST SUMMARY CHECKLIST

### Security (7 tests)
- [ ] Security headers present
- [ ] API routes protected
- [ ] Sign up works
- [ ] Email verification works
- [ ] Sign in works
- [ ] Unverified users blocked
- [ ] Password reset works

### Functionality (11 tests)
- [ ] Dashboard loads
- [ ] Create product
- [ ] Update product
- [ ] Delete product
- [ ] Create transaction
- [ ] Update transaction
- [ ] Restock all
- [ ] Restock single
- [ ] Sales report
- [ ] Profit report
- [ ] Favorite products

### Monitoring (3 tests)
- [ ] Sentry tracking
- [ ] Input validation
- [ ] Error handling

### Performance (3 tests)
- [ ] Page load speed
- [ ] API response times
- [ ] Concurrent requests

### Compatibility (2 tests)
- [ ] Browser compatibility
- [ ] Mobile responsiveness

**Total Tests: 26**  
**Passed: ___**  
**Failed: ___**  
**Pass Rate: ___%**

---

## 🐛 BUG TRACKING

### Found Issues:

| # | Issue | Severity | Status | Notes |
|---|-------|----------|--------|-------|
| 1 |       |          |        |       |
| 2 |       |          |        |       |
| 3 |       |          |        |       |

**Severity Levels:**
- **Critical:** Blocks core functionality
- **High:** Major feature broken
- **Medium:** Minor feature issue
- **Low:** Cosmetic or edge case

---

## ✅ COMPLETION CRITERIA

**Ready for Production when:**
- [ ] All security tests pass (7/7)
- [ ] All functionality tests pass (11/11)
- [ ] All monitoring tests pass (3/3)
- [ ] Performance acceptable (< 2s page load)
- [ ] No critical or high severity bugs
- [ ] Mobile responsive
- [ ] Browser compatible

**Current Status:** ___% Complete

---

## 🎯 NEXT STEPS AFTER TESTING

### If All Tests Pass:
1. **Document any minor issues**
2. **Create production deployment plan**
3. **Set up custom domain**
4. **Configure production environment**
5. **Deploy to production!** 🚀

### If Tests Fail:
1. **Document all failures**
2. **Prioritize by severity**
3. **Fix critical issues first**
4. **Re-test after fixes**
5. **Repeat until all pass**

---

## 📊 TEST REPORT TEMPLATE

```markdown
# Staging Test Report
Date: [Date]
Tester: [Name]
Environment: Staging
URL: https://your-staging-url.vercel.app

## Summary
- Total Tests: 26
- Passed: __
- Failed: __
- Pass Rate: __%

## Critical Issues
[List any critical issues]

## Recommendations
[List recommendations]

## Sign-off
Ready for Production: [ ] Yes [ ] No
Signature: ___________
Date: ___________
```

---

**Last Updated:** December 8, 2025 01:15 UTC+8
