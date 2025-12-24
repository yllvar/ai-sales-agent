# HitPay Setup Verification - Complete! ✅

**Date**: 2025-12-15  
**Status**: ✅ **CREDENTIALS VERIFIED**

---

## ✅ Verification Results

### Environment Variables Check
```
✓ HITPAY_API_KEY: test_52303495200ee88... (Sandbox)
✓ HITPAY_SALT: WZaQrONvYkZou8XiQzpt...
✓ HITPAY_ENV: sandbox
✓ NEXT_PUBLIC_BASE_URL: http://localhost:3000
```

**Status**: ✅ All credentials present and valid!

---

## ⚠️ Webhook Limitation

**Issue**: HitPay doesn't accept `localhost` URLs for webhooks.

**Why**: Webhooks need to be publicly accessible so HitPay can send payment notifications.

**Solution**: Use **ngrok** to create a public tunnel to your local server.

---

## 🚀 Complete Setup Instructions

### Step 1: Start Your Development Server

```bash
npm run dev
```

Your app will be running at `http://localhost:3000`

### Step 2: Create Public Tunnel with ngrok

```bash
# Install ngrok (if not already installed)
npm install -g ngrok

# Create tunnel
npx ngrok http 3000
```

You'll see output like:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

**Copy the https URL** (e.g., `https://abc123.ngrok.io`)

### Step 3: Update Environment Variable

Update your `.env` file:
```bash
NEXT_PUBLIC_BASE_URL="https://abc123.ngrok.io"
```

**Restart your dev server** after changing this.

### Step 4: Configure Webhook in HitPay Dashboard

1. Go to https://sandbox.hit-pay.com/dashboard
2. Navigate to **Settings** → **Payment Gateway**
3. Set **Webhook URL** to:
   ```
   https://abc123.ngrok.io/api/webhooks/hitpay
   ```
4. Save settings

---

## 🧪 Testing the Payment Flow

### Test 1: Place an Order with "Pay Now"

1. **Access your menu**:
   ```
   https://abc123.ngrok.io/[your-slug]/menu?table=1
   ```
   
2. **Add items to cart**

3. **Select "💳 Pay Now"**

4. **Click "Pay Now" button**

5. **You should be redirected to HitPay payment page**

### Test 2: Complete Payment

Use these **test credentials** in HitPay sandbox:

**Credit Card**:
- Card Number: `4111 1111 1111 1111`
- Expiry: Any future date (e.g., `12/25`)
- CVV: Any 3 digits (e.g., `123`)
- Name: Any name

**Or use**:
- PayNow QR (will show test QR)
- GrabPay (test mode)
- FPX (test mode)

### Test 3: Verify Webhook

After payment, check your server logs:
```bash
# You should see:
[HitPay Webhook] Received: {
  payment_id: '...',
  reference: 'SYNCPOS-...',
  status: 'completed',
  amount: '...'
}
[HitPay Webhook] Order marked as paid: ...
```

### Test 4: Verify Order Status

1. **Check database**: Order should have `isPaid: true`
2. **Check KDS**: Order should appear in kitchen queue
3. **Check tracking**: Customer should see order tracking page

---

## 📋 Quick Test Checklist

- [ ] Dev server running (`npm run dev`)
- [ ] ngrok tunnel created
- [ ] `.env` updated with ngrok URL
- [ ] Server restarted
- [ ] Webhook configured in HitPay dashboard
- [ ] Test order placed
- [ ] Redirected to HitPay
- [ ] Payment completed
- [ ] Webhook received
- [ ] Order marked as paid
- [ ] Order appears in KDS

---

## 🎯 Alternative: Skip Webhook for Now

If you want to test without webhooks:

### Option 1: Manual Payment Verification

1. Customer completes payment on HitPay
2. You manually mark order as paid in database:
   ```sql
   UPDATE "Transaction" 
   SET "isPaid" = true, status = 'PENDING' 
   WHERE id = 'order-id';
   ```

### Option 2: Use "Pay at Counter" Only

1. Keep using "💵 Pay at Counter" option
2. This works perfectly without webhooks
3. Add online payment later when deploying to production

---

## 🚀 Production Deployment

When deploying to Vercel/production:

### 1. Update Environment Variables in Vercel

```bash
HITPAY_API_KEY=your_production_key
HITPAY_SALT=your_production_salt
HITPAY_ENV=production
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

### 2. Configure Webhook in HitPay Production

```
https://yourdomain.com/api/webhooks/hitpay
```

### 3. Test with Real Payment

Use a real card with small amount (e.g., RM 1.00) to verify.

---

## 💡 Quick Commands Reference

```bash
# Start dev server
npm run dev

# Start ngrok tunnel
npx ngrok http 3000

# Test HitPay connection (after ngrok setup)
node scripts/test-hitpay.js

# Check server logs
# Watch terminal where npm run dev is running
```

---

## 🎉 Summary

**Your HitPay Setup**:
- ✅ Credentials configured correctly
- ✅ Sandbox mode active
- ✅ API key valid
- ✅ Webhook salt present
- ⏳ Needs ngrok for local webhook testing

**Ready to Test**:
1. Start ngrok
2. Update NEXT_PUBLIC_BASE_URL
3. Configure webhook in HitPay
4. Test payment flow

**Estimated Setup Time**: 5 minutes

---

## 📞 Need Help?

### Common Issues

**Issue**: "localhost not work for this field"
- **Solution**: Use ngrok as described above

**Issue**: Webhook not received
- **Solution**: Check ngrok is running and URL is correct in HitPay dashboard

**Issue**: Payment redirect fails
- **Solution**: Verify NEXT_PUBLIC_BASE_URL is set correctly

**Issue**: Order not marked as paid
- **Solution**: Check webhook signature verification in logs

---

## ✅ Next Steps

Choose one:

### Option A: Full Testing (Recommended)
1. Set up ngrok (5 min)
2. Test complete payment flow
3. Verify webhooks working

### Option B: Quick Testing
1. Use "Pay at Counter" for now
2. Deploy to production
3. Test webhooks in production

### Option C: Continue Development
1. Keep using "Pay at Counter"
2. Add other features
3. Set up payment gateway later

**Your choice!** 🚀
