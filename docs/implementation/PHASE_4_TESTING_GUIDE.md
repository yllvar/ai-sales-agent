# Phase 4: Production Testing - Implementation Guide

**Start Date:** 2025-12-14  
**Target Completion:** 2025-12-16  
**Status:** 🟡 In Progress

---

## 🎯 Objectives

Complete comprehensive production testing to ensure all features are working correctly, performant, and ready for real-world usage.

---

## 📋 Testing Categories

### 1. **Core POS Functionality** (Priority: Critical)
- [ ] Product scanning and addition to cart
- [ ] Cart modification (quantity, remove items)
- [ ] Price calculations (subtotal, tax, total)
- [ ] Order completion flow
- [ ] Payment processing (all methods)
- [ ] Receipt generation and printing

### 2. **Payment Methods** (Priority: Critical)
- [ ] Cash payment (change calculation)
- [ ] Card payment (HitPay integration)
- [ ] E-Wallet payments (TnG, GrabPay, SPayLater)
- [ ] DuitNow QR payment
- [ ] Payment success screens
- [ ] Receipt printing after each payment type

### 3. **Multi-Tenancy** (Priority: Critical)
- [ ] Tenant isolation (data segregation)
- [ ] Shop settings per tenant
- [ ] User roles and permissions
- [ ] Tenant creation flow
- [ ] Email verification

### 4. **Error Handling & Logging** (Priority: High)
- [ ] Sentry error capturing
- [ ] Structured logging in Sentry
- [ ] User context in errors
- [ ] Breadcrumbs working
- [ ] Performance monitoring
- [ ] Error boundaries catching crashes

### 5. **Performance** (Priority: High)
- [ ] Page load times < 2s
- [ ] API response times < 500ms
- [ ] Lighthouse score > 90
- [ ] No memory leaks
- [ ] Optimistic UI updates
- [ ] Database query performance

### 6. **Cross-Device Compatibility** (Priority: Medium)
- [ ] Desktop browsers (Chrome, Firefox, Safari, Edge)
- [ ] Tablet (iPad, Android tablets)
- [ ] Mobile (iOS Safari, Android Chrome)
- [ ] Receipt printing on all devices
- [ ] Responsive layouts

---

## 🧪 Detailed Test Scripts

### Test 1: Complete Order Flow (Cash Payment)

**Estimated Time:** 15 minutes

#### Steps:
1. **Navigate to POS**
   - Go to http://localhost:3000/pos
   - Verify products load correctly
   - Check for any console errors

2. **Add Products to Cart**
   - Add 3 different products
   - Verify prices display correctly
   - Check quantity controls work
   - Test remove item from cart

3. **Complete Order**
   - Click "Complete Order"
   - Select "Cash Payment"
   - Enter amount received (e.g., RM50 for RM35 order)
   - Verify change calculated correctly (RM15)

4. **Payment Success Screen**
   - ✅ Verify PaymentSuccess modal appears
   - ✅ Verify "Print Receipt" button is visible
   - ✅ Verify change amount shown correctly

5. **Print Receipt**
   - Click "Print Receipt"
   - Verify receipt preview window opens
   - Check receipt contains:
     * Shop name and details
     * Transaction ID
     * Date/time
     * All items with quantities
     * Prices and totals
     * Payment method (Cash)
     * Amount received and change
   - Test actual printing (or Save as PDF)

6. **Close Modal**
   - Click "Done"
   - Verify modal closes
   - Verify cart clears
   - Ready for next transaction

**Expected Results:**
- ✅ Order completes successfully
- ✅ Payment recorded in database
- ✅ Receipt prints correctly
- ✅ No console errors
- ✅ Sentry logs the transaction

---

### Test 2: Card Payment (HitPay)

**Estimated Time:** 20 minutes

#### Steps:
1. Create order with 2 products
2. Select "Card Payment"
3. Click "Pay with Card"
4. Verify HitPay payment page opens in popup
5. Complete test payment on HitPay (use test card)
6. Return to POS
7. Verify payment status polling works
8. PaymentSuccess screen appears
9. Print receipt and verify HitPay reference number
10. Click Done

**Expected Results:**
- ✅ HitPay integration works
- ✅ Payment polling detects completion
- ✅ Receipt includes HitPay reference
- ✅ No errors in console
- ✅ Sentry logs the payment

---

### Test 3: E-Wallet Payments (TnG)

**Estimated Time:** 20 minutes per wallet

#### Steps:
1. Create order
2. Select "Touch 'n Go"
3. Verify payment URL generated
4. Complete payment on TnG (test mode)
5. Verify polling detects payment
6. PaymentSuccess screen appears
7. Print receipt
8. Verify receipt shows "Touch 'n Go" as payment method

**Repeat for:**
- [ ] GrabPay
- [ ] SPayLater

**Expected Results:**
- ✅ All e-wallets work
- ✅ Print Receipt button appears
- ✅ Receipts generated correctly

---

### Test 4: DuitNow QR Payment

**Estimated Time:** 15 minutes

#### Steps:
1. Create order
2. Select "DuitNow QR"
3. Verify QR code generates automatically
4. Verify QR code is scannable
5. Test QR expiry countdown
6. Test "Refresh QR" button
7. **(Manual)** Scan and pay with banking app
8. Verify payment detected
9. Print receipt

**Expected Results:**
- ✅ QR generates instantly
- ✅ Countdown works
- ✅ Payment detected via polling
- ✅ Print button appears

---

### Test 5: Sentry Error Tracking

**Estimated Time:** 15 minutes

#### Steps:
1. Go to http://localhost:3000/test-sentry
2. Click "Test Info Log" - Check console and Sentry
3. Click "Test Warning Log" - Check Sentry
4. Click "Test Error Log" - Check Sentry for error event
5. Click "Test Fatal Error" - Check Sentry for fatal event
6. Click "Set User Context" - Check Sentry user data
7. Click "Set Custom Tags" - Check Sentry tags
8. Click "Test Client-Side Error" - Verify error boundary catches it

**Expected in Sentry Dashboard:**
- ✅ Breadcrumbs from info/warn logs
- ✅ Error events with stack traces
- ✅ User context appears in events
- ✅ Custom tags attached to events
- ✅ Client errors captured

---

### Test 6: Multi-Tenant Isolation

**Estimated Time:** 30 minutes

#### Steps:
1. **Create Test Tenant 1**
   - Sign up with email1@test.com
   - Create 5 products
   - Create 2 transactions

2. **Create Test Tenant 2**
   - Sign up with email2@test.com
   - Create 5 different products
   - Create 2 transactions

3. **Verify Isolation**
   - Log in as Tenant 1
   - Verify only Tenant 1's products visible
   - Verify only Tenant 1's transactions visible
   - Log in as Tenant 2
   - Verify only Tenant 2's products visible
   - Verify only Tenant 2's transactions visible

**Expected Results:**
- ✅ Complete data isolation
- ✅ No cross-tenant data leaks
- ✅ Shop settings independent

---

### Test 7: Performance Testing

**Estimated Time:** 30 minutes

#### Tools:
- Chrome DevTools (Performance tab)
- Lighthouse
- Sentry Performance

#### Metrics to Measure:

**Page Load Times:**
- [ ] Homepage: < 2s
- [ ] POS page: < 2s
- [ ] Dashboard: < 2s
- [ ] Records page: < 2s

**API Response Times:**
- [ ] /api/products: < 200ms
- [ ] /api/categories: < 150ms
- [ ] /api/payments/create: < 300ms
- [ ] /api/transactions: < 400ms

**Lighthouse Scores (Desktop):**
- [ ] Performance: > 90
- [ ] Accessibility: > 95
- [ ] Best Practices: > 90
- [ ] SEO: > 90

**Memory Usage:**
- [ ] No memory leaks after 50 transactions
- [ ] Heap size stable

---

### Test 8: Cross-Device Testing

**Estimated Time:** 1 hour

#### Devices to Test:

**Desktop Browsers:**
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

**Tablet:**
- [ ] iPad Safari
- [ ] Android Chrome

**Mobile:**
- [ ] iPhone Safari
- [ ] Android Chrome

**Test on Each Device:**
1. Complete a transaction
2. Print receipt (or save PDF)
3. Verify responsive layout
4. Check touch interactions
5. Test keyboard shortcuts (desktop only)

**Expected Results:**
- ✅ Consistent behavior across devices
- ✅ Receipt prints on all devices
- ✅ No layout breaking
- ✅ Touch-friendly on mobile/tablet

---

## 📊 Success Criteria

### Phase 4 is complete when:

- [ ] All 8 test scripts executed successfully
- [ ] Zero critical bugs found
- [ ] All payment methods working
- [ ] Receipt printing works on all devices
- [ ] Sentry capturing errors correctly
- [ ] Performance metrics meet targets
- [ ] Cross-device compatibility verified
- [ ] Documentation updated
- [ ] Sign-off obtained

---

## 🐛 Bug Tracking Template

When bugs are found, document them:

```markdown
### Bug #[NUMBER]

**Severity:** Critical | High | Medium | Low
**Category:** [Payment | Printing | Logging | Performance | UI/UX]
**Device/Browser:** [Platform where found]

**Description:**
[Clear description of the issue]

**Steps to Reproduce:**
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happened]

**Screenshot/Video:**
[Attach if applicable]

**Status:** Open | In Progress | Fixed | Closed
**Assigned To:** [Name]
**Resolution:** [How it was fixed]
```

---

## 📝 Testing Checklist Summary

**Quick reference for completion tracking:**

- [ ] **Test 1:** Complete order flow (cash)
- [ ] **Test 2:** Card payment (HitPay)
- [ ] **Test 3:** E-Wallet payments (all 3)
- [ ] **Test 4:** DuitNow QR
- [ ] **Test 5:** Sentry error tracking
- [ ] **Test 6:** Multi-tenant isolation
- [ ] **Test 7:** Performance testing
- [ ] **Test 8:** Cross-device testing

**Overall Testing Progress:** 0/8 (0%)

---

## 🚀 Post-Testing Actions

After all tests pass:

1. **Update Documentation**
   - Mark all test items as complete
   - Document any workarounds or known issues
   - Update PENDING_TASKS.md

2. **Prepare for Deployment**
   - Create deployment checklist
   - Backup database
   - Verify environment variables

3. **Deploy to Staging**
   - Push to GitHub
   - Deploy to Vercel staging
   - Run smoke tests

4. **Monitor**
   - Watch Sentry for 24 hours
   - Check error rates
   - Verify performance metrics

5. **Production Deployment**
   - Deploy to production
   - Monitor closely for 48 hours
   - Update PRODUCTION_SETUP.md

---

**Created:** 2025-12-14 20:59 PM  
**Target Completion:** 2025-12-16  
**Estimated Time:** 6-8 hours
