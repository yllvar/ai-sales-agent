# Digital Menu - Payment & Offline Implementation Guide

## 🎯 Quick Decision Matrix

### Which solution should you implement first?

```
┌─────────────────────────────────────────────────────────────┐
│                    DECISION TREE                             │
└─────────────────────────────────────────────────────────────┘

Q1: Do you need payment before kitchen prepares?
    ├─ YES → Implement Payment Integration (Option A or C)
    └─ NO  → Use "Pay at Counter" (Option B)

Q2: How reliable is your internet connection?
    ├─ Very Reliable → Basic offline message is enough
    ├─ Sometimes Down → Implement PWA with caching
    └─ Often Down    → Full offline queue + sync

Q3: What's your budget for payment gateway?
    ├─ Have Budget → HitPay/Stripe (2.5-3% fee)
    └─ No Budget   → Pay at Counter (free)

Q4: What's your technical capacity?
    ├─ Limited → Start with Quick Win (see below)
    └─ Good    → Full implementation
```

---

## ⚡ Quick Win Solution (1-2 days)

**Perfect for**: Getting started quickly with minimal risk

### Implementation Steps:

#### Step 1: Add Payment Method Selection (2 hours)
```typescript
// Simple payment selection in MenuInterface
const [paymentMethod, setPaymentMethod] = useState<'counter' | 'online'>('counter');

// Show selection before order
<div className="mb-4">
  <h3>Payment Method</h3>
  <button onClick={() => setPaymentMethod('counter')}>
    Pay at Counter (Recommended)
  </button>
  <button onClick={() => setPaymentMethod('online')}>
    Pay Now Online
  </button>
</div>
```

#### Step 2: Update Order Creation (1 hour)
```typescript
const order = await db.transaction.create({
  data: {
    // ... existing fields
    paymentMethod: paymentMethod.toUpperCase(),
    isPaid: paymentMethod === 'online' ? false : false, // Both false initially
    status: paymentMethod === 'online' ? 'PENDING_PAYMENT' : 'PENDING',
  },
});
```

#### Step 3: Add Offline Detection (1 hour)
```typescript
// Simple offline banner
{!navigator.onLine && (
  <div className="bg-yellow-500 text-white p-3 text-center">
    ⚠️ You're offline. Please call waiter to place order.
    <button onClick={() => window.location.href = 'tel:+60123456789'}>
      📞 Call Waiter
    </button>
  </div>
)}
```

#### Step 4: Update QR Code Design (30 min)
```
┌─────────────────────────┐
│     [QR CODE IMAGE]     │
│                         │
│    Scan to Order        │
│      Table 5            │
│                         │
│  📱 Scan with camera    │
│  📞 Call: 012-345-6789  │
│                         │
│  If offline, call us!   │
└─────────────────────────┘
```

**Total Time**: ~4-5 hours
**Result**: Working system with payment choice + offline fallback

---

## 🏗️ Full Implementation (1-2 weeks)

### Week 1: Payment Integration

#### Day 1-2: Payment Gateway Setup
- [ ] Sign up for HitPay/Stripe account
- [ ] Get API keys
- [ ] Configure webhook URL
- [ ] Test in sandbox mode

#### Day 3-4: Payment UI
- [ ] Create PaymentSelection component
- [ ] Create PaymentProcessing component
- [ ] Add payment success/failure pages
- [ ] Style payment flow

#### Day 5: Backend Integration
- [ ] Create `/api/public/order/create-payment` endpoint
- [ ] Implement webhook handler
- [ ] Add payment verification
- [ ] Test end-to-end flow

### Week 2: Offline Support

#### Day 1-2: PWA Setup
- [ ] Create service worker
- [ ] Create manifest.json
- [ ] Configure caching strategy
- [ ] Test offline menu loading

#### Day 3-4: Offline Queue
- [ ] Implement OfflineOrderQueue class
- [ ] Add offline detection
- [ ] Create sync mechanism
- [ ] Test queue and sync

#### Day 5: Polish & Testing
- [ ] Add loading states
- [ ] Improve error messages
- [ ] Test edge cases
- [ ] User acceptance testing

---

## 📊 Feature Comparison

### Option A: Pay Now Only
```
Pros:
✅ Guaranteed payment
✅ No cash handling
✅ Instant confirmation
✅ Lower fraud risk

Cons:
❌ Payment gateway fees (2.5-3%)
❌ Extra step for customer
❌ Requires stable internet
❌ Some customers prefer cash

Best for:
- Takeaway orders
- High-value items
- Busy locations
- Fraud prevention
```

### Option B: Pay at Counter Only
```
Pros:
✅ No payment gateway fees
✅ Familiar to customers
✅ Works offline
✅ Flexible payment methods

Cons:
❌ Risk of non-payment
❌ Requires staff time
❌ Cash handling needed
❌ No instant confirmation

Best for:
- Dine-in orders
- Trusted customers
- Small orders
- Limited tech budget
```

### Option C: Hybrid (Recommended)
```
Pros:
✅ Customer choice
✅ Flexibility
✅ Covers all scenarios
✅ Best user experience

Cons:
❌ More complex to implement
❌ Need both systems
❌ More testing needed

Best for:
- Mixed order types
- Varied customer base
- Professional setup
- Long-term solution
```

---

## 🎨 User Flow Diagrams

### Flow 1: Pay Now (Online Payment)

```
Customer Scans QR
       ↓
Menu Page Loads
       ↓
Browse & Add to Cart
       ↓
Click "Checkout"
       ↓
┌──────────────────────┐
│  Payment Selection   │
│  ○ Pay Now          │  ← Selected
│  ○ Pay at Counter   │
└──────────────────────┘
       ↓
Click "Pay Now"
       ↓
Redirect to HitPay
       ↓
Enter Card Details
       ↓
Payment Processing
       ↓
┌──────────────────────┐
│  Payment Success!    │
│  Order #1234         │
│  ✓ Paid: RM 25.00   │
└──────────────────────┘
       ↓
Redirect to Tracking
       ↓
Track Order Status
       ↓
Order Ready
       ↓
Collect & Enjoy!
```

### Flow 2: Pay at Counter

```
Customer Scans QR
       ↓
Menu Page Loads
       ↓
Browse & Add to Cart
       ↓
Click "Checkout"
       ↓
┌──────────────────────┐
│  Payment Selection   │
│  ○ Pay Now          │
│  ○ Pay at Counter   │  ← Selected
└──────────────────────┘
       ↓
Click "Place Order"
       ↓
┌──────────────────────┐
│  Order Confirmed!    │
│  Order #1234         │
│  Table: 5            │
│  Total: RM 25.00     │
│  ⚠️ Pay at counter   │
└──────────────────────┘
       ↓
Track Order Status
       ↓
Order Ready
       ↓
Go to Counter
       ↓
Pay (Cash/Card)
       ↓
Staff Marks as Paid
       ↓
Collect & Enjoy!
```

### Flow 3: Offline Scenario

```
Customer Scans QR
       ↓
Menu Loads (Cached)
       ↓
┌──────────────────────┐
│  ⚠️ OFFLINE MODE     │
│  Limited features    │
└──────────────────────┘
       ↓
Browse Menu
       ↓
Try to Add to Cart
       ↓
┌──────────────────────┐
│  Cannot Order        │
│  Internet Required   │
│                      │
│  Options:            │
│  📞 Call Waiter      │
│  🔄 Retry            │
└──────────────────────┘
       ↓
Customer Calls Waiter
       ↓
Waiter Uses POS
(Works Offline!)
       ↓
Order Placed
       ↓
Customer Gets Food!
```

---

## 🔧 Code Snippets

### 1. Payment Method Selection Component

```typescript
// components/menu/PaymentMethodSelector.tsx
'use client';

import { CreditCard, Wallet } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface PaymentMethodSelectorProps {
  selected: 'pay_now' | 'pay_counter';
  onSelect: (method: 'pay_now' | 'pay_counter') => void;
  orderType: 'DINE_IN' | 'TAKEAWAY';
}

export function PaymentMethodSelector({ 
  selected, 
  onSelect, 
  orderType 
}: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Choose Payment Method</h3>
      
      {/* Pay at Counter - Only for dine-in */}
      {orderType === 'DINE_IN' && (
        <Card
          className={`p-4 cursor-pointer border-2 ${
            selected === 'pay_counter' 
              ? 'border-primary bg-primary/5' 
              : 'border-border'
          }`}
          onClick={() => onSelect('pay_counter')}
        >
          <div className="flex items-center gap-3">
            <Wallet className="h-6 w-6" />
            <div className="flex-1">
              <div className="font-semibold">Pay at Counter</div>
              <div className="text-sm text-muted-foreground">
                Order now, pay when you collect
              </div>
            </div>
            {selected === 'pay_counter' && (
              <div className="text-primary">✓</div>
            )}
          </div>
        </Card>
      )}

      {/* Pay Now - Always available */}
      <Card
        className={`p-4 cursor-pointer border-2 ${
          selected === 'pay_now' 
            ? 'border-primary bg-primary/5' 
            : 'border-border'
        }`}
        onClick={() => onSelect('pay_now')}
      >
        <div className="flex items-center gap-3">
          <CreditCard className="h-6 w-6" />
          <div className="flex-1">
            <div className="font-semibold">Pay Now</div>
            <div className="text-sm text-muted-foreground">
              Pay online with card or e-wallet
            </div>
          </div>
          {selected === 'pay_now' && (
            <div className="text-primary">✓</div>
          )}
        </div>
      </Card>
    </div>
  );
}
```

### 2. Offline Detection Hook

```typescript
// hooks/useOnlineStatus.ts
import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Set initial status
    setIsOnline(navigator.onLine);

    // Listen for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// Usage:
const isOnline = useOnlineStatus();

{!isOnline && (
  <div className="offline-banner">
    You're offline
  </div>
)}
```

### 3. Payment API Endpoint

```typescript
// app/api/public/order/create-payment/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createHitPayPayment } from '@/lib/hitpay';

export async function POST(req: NextRequest) {
  try {
    const { orderId } = await req.json();

    // Get order details
    const order = await db.transaction.findUnique({
      where: { id: orderId },
      include: { tenant: true },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Create payment link
    const payment = await createHitPayPayment({
      amount: order.totalAmount,
      currency: 'MYR',
      reference: orderId,
      redirect_url: `${process.env.NEXT_PUBLIC_BASE_URL}/${order.tenant.slug}/menu/order/${orderId}`,
      webhook: `${process.env.NEXT_PUBLIC_BASE_URL}/api/webhooks/hitpay`,
      purpose: `Order #${order.id} - Table ${order.table}`,
    });

    return NextResponse.json({
      paymentUrl: payment.url,
      paymentId: payment.id,
    });

  } catch (error) {
    console.error('Payment creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    );
  }
}
```

---

## ✅ Implementation Checklist

### Phase 1: Quick Win (Day 1)
- [ ] Add payment method selection UI
- [ ] Update order creation with payment method
- [ ] Add offline detection banner
- [ ] Update QR code design with phone number
- [ ] Test basic flow

### Phase 2: Payment Integration (Week 1)
- [ ] Set up HitPay/Stripe account
- [ ] Create payment API endpoint
- [ ] Implement webhook handler
- [ ] Add payment success/failure pages
- [ ] Test payment flow end-to-end
- [ ] Handle edge cases (timeout, cancellation)

### Phase 3: Offline Support (Week 2)
- [ ] Create service worker
- [ ] Implement PWA manifest
- [ ] Add offline order queue
- [ ] Create sync mechanism
- [ ] Test offline scenarios
- [ ] Add helpful offline messages

### Phase 4: Polish & Launch
- [ ] User acceptance testing
- [ ] Fix bugs
- [ ] Update documentation
- [ ] Train staff
- [ ] Soft launch
- [ ] Monitor and iterate

---

## 🎯 Success Metrics

Track these metrics to measure success:

1. **Payment Adoption**
   - % of customers choosing "Pay Now"
   - % of customers choosing "Pay at Counter"
   - Average payment time

2. **Offline Resilience**
   - Orders lost due to offline
   - Orders queued and synced
   - Customer satisfaction during offline

3. **Business Impact**
   - Order completion rate
   - Average order value
   - Customer retention
   - Staff efficiency

---

## 💡 Pro Tips

1. **Start Simple**: Implement "Pay at Counter" first, add online payment later
2. **Test Offline**: Disable WiFi and test the experience
3. **Clear Communication**: Tell customers what to expect
4. **Staff Training**: Ensure staff know how to handle both flows
5. **Monitor**: Watch for issues in first week and iterate

---

## 🚀 Ready to Implement?

**Recommended Path**:
1. Start with Quick Win (1 day)
2. Test with real customers
3. Gather feedback
4. Implement full solution based on needs

**Need help?** I can implement any of these solutions for you!
