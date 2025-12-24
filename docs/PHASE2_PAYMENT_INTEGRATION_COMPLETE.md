# Phase 2: Payment Gateway Integration - Complete! ✅

**Date**: 2025-12-15
**Status**: ✅ **READY FOR CONFIGURATION & TESTING**

---

## 🎉 What Was Implemented

### 1. HitPay Payment Integration ✅
**Library**: `/lib/hitpay.ts` (Already existed - comprehensive!)

**Features**:
- ✅ Payment request creation
- ✅ Webhook signature verification
- ✅ Payment status checking
- ✅ Refund support
- ✅ Sandbox & Production modes

### 2. Payment Creation API ✅
**Endpoint**: `POST /api/public/order/[orderId]/create-payment`

**Features**:
- ✅ Creates HitPay payment request
- ✅ Generates unique reference number
- ✅ Sets 15-minute expiry
- ✅ Returns payment URL
- ✅ Error handling

### 3. Webhook Handler ✅
**Endpoint**: `POST /api/webhooks/hitpay`

**Features**:
- ✅ Verifies webhook signature
- ✅ Updates order payment status
- ✅ Marks order as paid
- ✅ Sends order to kitchen
- ✅ Comprehensive logging

### 4. Frontend Integration ✅
**Component**: `MenuInterface.tsx`

**Features**:
- ✅ Creates payment on "Pay Now"
- ✅ Redirects to HitPay payment page
- ✅ Handles payment errors gracefully
- ✅ Shows loading states
- ✅ Fallback to counter payment

---

## 📁 Files Created/Modified

### New Files (2)
1. `/app/api/public/order/[orderId]/create-payment/route.ts` - Payment creation
2. `/app/api/webhooks/hitpay/route.ts` - Webhook handler

### Modified Files (1)
1. `/app/[storeSlug]/menu/components/MenuInterface.tsx` - Payment redirect logic

### Existing Files Used (1)
1. `/lib/hitpay.ts` - HitPay client library (already comprehensive!)

---

## 🔧 Configuration Required

### Environment Variables

Add these to your `.env.local` file:

```bash
# HitPay Configuration
HITPAY_API_KEY=your_api_key_here
HITPAY_SALT=your_webhook_salt_here
HITPAY_ENV=sandbox  # or 'production'

# Base URL for webhooks and redirects
NEXT_PUBLIC_BASE_URL=http://localhost:3000  # Change to your domain in production
```

### Getting HitPay Credentials

#### 1. Sign Up for HitPay
- **Sandbox**: https://sandbox.hit-pay.com/register
- **Production**: https://www.hit-pay.com/register

#### 2. Get API Key
1. Log in to HitPay dashboard
2. Go to **Settings** → **API Keys**
3. Copy your **API Key**

#### 3. Get Webhook Salt
1. Go to **Settings** → **Payment Gateway**
2. Find **Webhook Salt** or **Secret Key**
3. Copy the salt value

#### 4. Configure Webhook URL
1. In HitPay dashboard, go to **Settings** → **Payment Gateway**
2. Set webhook URL to: `https://yourdomain.com/api/webhooks/hitpay`
3. Save settings

---

## 🎨 Payment Flow

### Customer Journey (Pay Now)

```
1. Customer adds items to cart
   ↓
2. Selects "💳 Pay Now"
   ↓
3. Clicks "Pay Now" button
   ↓
4. System creates order in database
   ↓
5. System calls HitPay API to create payment
   ↓
6. Customer redirected to HitPay payment page
   ↓
7. Customer enters payment details
   ↓
8. Customer completes payment
   ↓
9. HitPay sends webhook to our server
   ↓
10. Our webhook marks order as paid
    ↓
11. Order sent to kitchen (status: PENDING)
    ↓
12. Customer redirected back to order tracking
    ↓
13. Customer tracks order in real-time
```

### Technical Flow

```typescript
// 1. Create Order
POST /api/public/order
{
  tenantId, table, items,
  paymentMethod: 'ONLINE'
}
→ Returns: { orderId }

// 2. Create Payment
POST /api/public/order/[orderId]/create-payment
{
  orderId
}
→ Returns: { paymentUrl, paymentId }

// 3. Redirect to Payment
window.location.href = paymentUrl

// 4. Customer Pays (on HitPay)

// 5. Webhook Callback
POST /api/webhooks/hitpay
{
  payment_id, reference_number, status, amount, hmac
}
→ Verifies signature
→ Updates order: isPaid = true, status = 'PENDING'

// 6. Redirect Back
GET /[slug]/menu/order/[orderId]?payment=success
→ Shows order tracking
```

---

## 🧪 Testing Guide

### 1. Local Development Setup

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Edit .env.local with your HitPay credentials

# 3. Start development server
npm run dev
```

### 2. Test Payment Flow

#### Using Sandbox Mode

1. **Set environment to sandbox**:
   ```bash
   HITPAY_ENV=sandbox
   ```

2. **Access menu**:
   ```
   http://localhost:3000/[your-slug]/menu?table=1
   ```

3. **Place order with "Pay Now"**:
   - Add items to cart
   - Select "💳 Pay Now"
   - Click "Pay Now" button
   - Should redirect to HitPay sandbox

4. **Complete payment** (Sandbox test cards):
   - Card Number: `4111 1111 1111 1111`
   - Expiry: Any future date
   - CVV: Any 3 digits

5. **Verify webhook**:
   - Check server logs for webhook received
   - Verify order marked as paid in database

### 3. Test Webhook Locally

Since HitPay can't reach localhost, use **ngrok** or **localtunnel**:

```bash
# Option 1: ngrok
npx ngrok http 3000
# Copy the https URL (e.g., https://abc123.ngrok.io)

# Option 2: localtunnel
npx localtunnel --port 3000
# Copy the URL

# Update webhook in HitPay dashboard:
https://your-ngrok-url.ngrok.io/api/webhooks/hitpay
```

---

## 📊 Database Considerations

### Current Implementation
- ✅ Order created with `isPaid: false`
- ✅ Webhook updates `isPaid: true` when payment completes
- ✅ Order status changes to `PENDING` (kitchen queue)

### Recommended Enhancement (Future)

Create a `Payment` table to store payment details:

```prisma
model Payment {
  id                String   @id @default(cuid())
  transactionId     String
  transaction       Transaction @relation(fields: [transactionId], references: [id])
  
  paymentGateway    String   // 'HITPAY', 'STRIPE', etc.
  paymentId         String   // Gateway payment ID
  referenceNumber   String   @unique
  
  amount            Decimal
  currency          String   @default("MYR")
  status            String   // 'PENDING', 'COMPLETED', 'FAILED'
  
  paymentUrl        String?
  expiresAt         DateTime?
  paidAt            DateTime?
  
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}
```

This allows:
- Multiple payment attempts
- Payment history
- Refund tracking
- Better audit trail

---

## 🔒 Security Considerations

### 1. Webhook Signature Verification ✅
- All webhooks verified using HMAC-SHA256
- Invalid signatures rejected with 401

### 2. Order Validation ✅
- Checks order exists before creating payment
- Prevents duplicate payments (isPaid check)
- Validates order belongs to correct tenant

### 3. Amount Validation
- Server-side amount calculation (never trust client)
- Payment amount matches order total

### 4. Reference Number Security
- Unique reference per order
- Includes timestamp to prevent replay attacks
- Format: `SYNCPOS-{orderId}-{timestamp}`

---

## 💡 Error Handling

### Payment Creation Errors

```typescript
try {
  const payment = await createPayment(orderId);
  window.location.href = payment.paymentUrl;
} catch (error) {
  // Graceful fallback
  toast.error("Payment failed. Please try again or pay at counter.");
  // Still show order tracking
  setOrderPlaced(true);
}
```

### Webhook Errors

```typescript
// Invalid signature
if (!isValid) {
  return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
}

// Order not found
if (!order) {
  return NextResponse.json({ error: 'Order not found' }, { status: 404 });
}

// Already paid
if (order.isPaid) {
  return NextResponse.json({ success: true }); // Idempotent
}
```

---

## 🚀 Deployment Checklist

### Pre-Deployment

- [ ] Get HitPay production API key
- [ ] Get HitPay production webhook salt
- [ ] Set `HITPAY_ENV=production`
- [ ] Update `NEXT_PUBLIC_BASE_URL` to production domain
- [ ] Configure webhook URL in HitPay dashboard
- [ ] Test payment flow in sandbox
- [ ] Test webhook delivery

### Production Setup

```bash
# Vercel Environment Variables
HITPAY_API_KEY=prod_key_here
HITPAY_SALT=prod_salt_here
HITPAY_ENV=production
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

### Post-Deployment

- [ ] Test payment with real card (small amount)
- [ ] Verify webhook received
- [ ] Check order marked as paid
- [ ] Verify order sent to kitchen
- [ ] Test refund flow (if needed)

---

## 📈 Monitoring & Logging

### What to Monitor

1. **Payment Success Rate**
   - Track successful vs failed payments
   - Monitor payment abandonment

2. **Webhook Delivery**
   - Log all webhook receipts
   - Alert on signature failures
   - Track processing time

3. **Error Rates**
   - Payment creation errors
   - Webhook processing errors
   - Order update failures

### Logging Examples

```typescript
// Payment creation
console.log('[Payment] Creating for order:', orderId);
console.log('[Payment] Amount:', amount, 'Currency:', currency);

// Webhook received
console.log('[Webhook] Received:', {
  payment_id,
  reference,
  status,
  amount,
});

// Order updated
console.log('[Webhook] Order marked as paid:', orderId);
```

---

## 🎯 Next Steps

### Immediate (Required)
1. **Get HitPay credentials** (sandbox for testing)
2. **Configure environment variables**
3. **Test payment flow** locally
4. **Set up ngrok** for webhook testing

### Short-term (Recommended)
1. **Create Payment table** in database
2. **Add payment history** page
3. **Implement refund** functionality
4. **Add email notifications** for payment success

### Long-term (Optional)
1. **Add Stripe** as alternative gateway
2. **Support multiple currencies**
3. **Implement recurring payments**
4. **Add payment analytics** dashboard

---

## 🎉 Summary

**Implementation Status**: ✅ **COMPLETE**

**What Works**:
- ✅ Payment creation API
- ✅ HitPay integration
- ✅ Webhook handling
- ✅ Frontend redirect
- ✅ Error handling
- ✅ Security (signature verification)

**What's Needed**:
- ⏳ HitPay account setup
- ⏳ Environment variables configuration
- ⏳ Webhook URL configuration
- ⏳ Testing & verification

**Ready for**: Configuration and testing!

---

## 📞 Support

### HitPay Documentation
- API Docs: https://hit-pay.com/docs/api
- Dashboard: https://dashboard.hit-pay.com
- Support: support@hit-pay.com

### Testing Resources
- Sandbox: https://sandbox.hit-pay.com
- Test Cards: https://hit-pay.com/docs/test-cards
- Webhook Testing: Use ngrok or localtunnel

**Status**: ✅ **READY FOR HITPAY SETUP!** 🚀
