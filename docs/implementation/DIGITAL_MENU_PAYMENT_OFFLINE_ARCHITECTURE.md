# Digital Menu Payment & Offline Strategy - Architecture

## 🎯 Problem Statement

### Issue 1: Missing Payment Flow
**Current Flow**: Scan → Order → Track (No Payment)
**Required Flow**: Scan → Cart → **Payment** → Order Confirmed → Track → Ready

### Issue 2: Offline Fallback
**Problem**: When internet is down, customers cannot order via QR menu
**Impact**: Lost sales, poor customer experience

---

## 💳 Solution 1: Payment Integration

### Revised Order Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    CUSTOMER JOURNEY                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Scan QR Code → Menu Page                                │
│  2. Browse Products → Add to Cart                           │
│  3. Review Cart → Click "Checkout"                          │
│  4. Choose Payment Method:                                   │
│     ├─ Online Payment (HitPay/Stripe)                       │
│     ├─ Pay at Counter (Cash/Card)                           │
│     └─ E-Wallet (FPX/TNG/GrabPay)                          │
│  5. Payment Processing                                       │
│  6. Order Confirmed → Kitchen Receives                       │
│  7. Track Order Status                                       │
│  8. Order Ready → Collect                                    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Payment Options

#### Option A: Pay Now (Online Payment)
**Recommended for**: Dine-in, Takeaway
**Flow**:
1. Customer clicks "Pay Now"
2. Redirect to HitPay payment page
3. Customer completes payment
4. Webhook confirms payment
5. Order sent to kitchen
6. Customer redirected to tracking page

**Pros**:
- ✅ Guaranteed payment
- ✅ No cash handling
- ✅ Instant confirmation
- ✅ Reduces fraud

**Cons**:
- ❌ Requires payment gateway fees
- ❌ Extra step for customer

#### Option B: Pay at Counter
**Recommended for**: Dine-in
**Flow**:
1. Customer clicks "Order & Pay Later"
2. Order sent to kitchen (status: PENDING_PAYMENT)
3. Customer tracks order
4. When ready, customer pays at counter
5. Staff marks as paid in POS
6. Order status updated to COMPLETED

**Pros**:
- ✅ Familiar for customers
- ✅ No payment gateway fees
- ✅ Flexible payment methods

**Cons**:
- ❌ Risk of non-payment
- ❌ Requires staff intervention

#### Option C: Hybrid (Recommended)
**Best of both worlds**:
- Dine-in: Pay at counter (default)
- Takeaway: Pay now (required)
- Customer can choose either

---

## 🏗️ Implementation Plan

### Phase 1: Payment Selection UI

**File**: `/app/[storeSlug]/menu/components/PaymentSelection.tsx`

```typescript
interface PaymentMethod {
  id: 'pay_now' | 'pay_counter';
  name: string;
  description: string;
  icon: React.ReactNode;
  available: boolean;
}

const paymentMethods: PaymentMethod[] = [
  {
    id: 'pay_counter',
    name: 'Pay at Counter',
    description: 'Order now, pay when you collect',
    icon: <Wallet />,
    available: orderType === 'DINE_IN',
  },
  {
    id: 'pay_now',
    name: 'Pay Now',
    description: 'Pay online with card or e-wallet',
    icon: <CreditCard />,
    available: true,
  },
];
```

### Phase 2: Payment Processing

#### For "Pay Now" (HitPay Integration)

**API Endpoint**: `/api/public/order/create-payment`

```typescript
// 1. Create payment link
const paymentLink = await hitpay.createPaymentRequest({
  amount: totalAmount,
  currency: 'MYR',
  reference_number: orderId,
  redirect_url: `${baseUrl}/${slug}/menu/order/${orderId}`,
  webhook: `${baseUrl}/api/webhooks/hitpay`,
  purpose: `Order #${orderNumber} - Table ${table}`,
});

// 2. Redirect customer to payment page
return { paymentUrl: paymentLink.url };
```

**Webhook Handler**: `/api/webhooks/hitpay/route.ts`

```typescript
export async function POST(req: Request) {
  const payload = await req.json();
  
  // Verify webhook signature
  const isValid = verifyHitPaySignature(payload);
  if (!isValid) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  
  // Update order status
  if (payload.status === 'completed') {
    await db.transaction.update({
      where: { id: payload.reference_number },
      data: { 
        isPaid: true,
        status: 'PENDING', // Send to kitchen
        paymentMethod: 'ONLINE',
      },
    });
  }
  
  return NextResponse.json({ success: true });
}
```

#### For "Pay at Counter"

```typescript
// Create order with PENDING_PAYMENT status
const order = await db.transaction.create({
  data: {
    tenantId,
    table,
    totalAmount,
    status: 'PENDING_PAYMENT', // New status
    isPaid: false,
    paymentMethod: 'COUNTER',
  },
});

// Customer can still track order
// Staff marks as paid in POS when customer pays
```

### Phase 3: Order Status Updates

**New Order Statuses**:
```typescript
enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT', // Waiting for payment
  PENDING = 'PENDING',                 // Paid, waiting for kitchen
  PREPARING = 'PREPARING',             // Kitchen preparing
  READY = 'READY',                     // Ready for collection
  COMPLETED = 'COMPLETED',             // Customer collected
  CANCELLED = 'CANCELLED',             // Order cancelled
}
```

---

## 📴 Solution 2: Offline Fallback Strategy

### The Challenge
When internet is down:
- ✅ POS can work offline (IndexedDB)
- ❌ QR menu cannot load (requires server)
- ❌ Customers cannot place orders

### Solution: Progressive Web App (PWA) with Offline Support

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    OFFLINE STRATEGY                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  SCENARIO 1: Internet Available (Normal)                    │
│  ├─ Customer scans QR → Menu loads from server             │
│  ├─ Places order → Sent to server immediately              │
│  └─ Real-time tracking works                               │
│                                                              │
│  SCENARIO 2: Internet Down (Offline Mode)                   │
│  ├─ Customer scans QR → Menu loads from cache (PWA)        │
│  ├─ Places order → Saved to browser storage                │
│  ├─ Shows "Offline - Order Queued" message                 │
│  ├─ When online → Auto-sync orders to server               │
│  └─ Fallback: Show "Call Waiter" button                    │
│                                                              │
│  SCENARIO 3: Hybrid (Recommended)                           │
│  ├─ QR code includes table number                          │
│  ├─ Customer scans → Menu loads (cached)                   │
│  ├─ If offline → Show physical menu option                 │
│  ├─ Customer tells waiter order verbally                   │
│  └─ Waiter enters in POS (works offline)                   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Implementation: PWA with Service Worker

#### Step 1: Create Service Worker

**File**: `/public/sw.js`

```javascript
const CACHE_NAME = 'menu-cache-v1';
const OFFLINE_URL = '/offline.html';

// Cache menu assets
const urlsToCache = [
  '/',
  '/offline.html',
  '/manifest.json',
  // Add critical CSS/JS
];

// Install service worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// Intercept fetch requests
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return response;
      })
      .catch(() => {
        // Offline - return cached version
        return caches.match(event.request).then((response) => {
          return response || caches.match(OFFLINE_URL);
        });
      })
  );
});
```

#### Step 2: Offline Order Queue

**File**: `/lib/offline-queue.ts`

```typescript
interface QueuedOrder {
  id: string;
  tenantId: string;
  table: string;
  items: CartItem[];
  timestamp: number;
  synced: boolean;
}

export class OfflineOrderQueue {
  private static STORAGE_KEY = 'offline_orders';

  // Add order to queue
  static async queueOrder(order: Omit<QueuedOrder, 'id' | 'timestamp' | 'synced'>) {
    const queuedOrder: QueuedOrder = {
      ...order,
      id: `offline_${Date.now()}`,
      timestamp: Date.now(),
      synced: false,
    };

    const queue = this.getQueue();
    queue.push(queuedOrder);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue));

    return queuedOrder;
  }

  // Get all queued orders
  static getQueue(): QueuedOrder[] {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  // Sync queued orders when online
  static async syncOrders() {
    const queue = this.getQueue();
    const unsynced = queue.filter(o => !o.synced);

    for (const order of unsynced) {
      try {
        await fetch('/api/public/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: order.tenantId,
            table: order.table,
            items: order.items,
          }),
        });

        // Mark as synced
        order.synced = true;
      } catch (error) {
        console.error('Failed to sync order:', error);
      }
    }

    // Update storage
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue));

    // Remove synced orders older than 24 hours
    const cleaned = queue.filter(o => 
      !o.synced || (Date.now() - o.timestamp < 24 * 60 * 60 * 1000)
    );
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cleaned));
  }
}
```

#### Step 3: Offline Detection

**File**: `/app/[storeSlug]/menu/components/OfflineIndicator.tsx`

```typescript
'use client';

import { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-white p-3 text-center z-50">
      <div className="flex items-center justify-center gap-2">
        <WifiOff className="h-5 w-5" />
        <span className="font-semibold">
          You're offline. Orders will be queued and sent when connection is restored.
        </span>
      </div>
    </div>
  );
}
```

#### Step 4: Update MenuInterface for Offline

```typescript
const submitOrder = async () => {
  if (!table) {
    toast.error("Invalid Table Number");
    return;
  }

  setIsSubmitting(true);

  try {
    // Check if online
    if (!navigator.onLine) {
      // Queue order for later
      const queuedOrder = await OfflineOrderQueue.queueOrder({
        tenantId: tenant.id,
        table,
        items: cart.map(i => ({ productId: i.productId, quantity: i.quantity })),
      });

      toast.warning("You're offline. Order queued and will be sent when connection is restored.");
      setCart([]);
      setOrderPlaced(true);
      return;
    }

    // Normal online flow
    const response = await axios.post('/api/public/order', {
      tenantId: tenant.id,
      table,
      items: cart.map(i => ({ productId: i.productId, quantity: i.quantity }))
    });

    setActiveOrderId(response.data.orderId);
    setOrderPlaced(true);
    setCart([]);
    toast.success("Order Sent to Kitchen!");

  } catch (error: any) {
    toast.error(error.response?.data?.error || "Failed to place order");
  } finally {
    setIsSubmitting(false);
  }
};

// Auto-sync when coming back online
useEffect(() => {
  const handleOnline = async () => {
    await OfflineOrderQueue.syncOrders();
    toast.success("Connection restored! Syncing orders...");
  };

  window.addEventListener('online', handleOnline);
  return () => window.removeEventListener('online', handleOnline);
}, []);
```

---

## 🎨 Recommended User Experience

### Scenario 1: Normal (Online)
```
Customer scans QR
  ↓
Menu loads instantly
  ↓
Adds items to cart
  ↓
Clicks "Checkout"
  ↓
Chooses payment method:
  - Pay Now (online payment)
  - Pay at Counter
  ↓
Order confirmed
  ↓
Tracks order in real-time
  ↓
Collects when ready
```

### Scenario 2: Offline
```
Customer scans QR
  ↓
Menu loads from cache (PWA)
  ↓
Yellow banner: "You're offline"
  ↓
Adds items to cart
  ↓
Clicks "Place Order"
  ↓
Order queued locally
  ↓
Message: "Order queued. Will send when online."
  ↓
Alternative: "Call waiter to place order"
  ↓
When online → Auto-sync
```

### Scenario 3: Hybrid (Best UX)
```
QR code has:
  - Digital menu link
  - Table number printed
  - "Call waiter" button
  
If online:
  → Use digital menu
  
If offline:
  → Show message: "Please call waiter"
  → Waiter uses POS (works offline)
  → Customer still gets food!
```

---

## 📋 Implementation Checklist

### Payment Integration
- [ ] Create PaymentSelection component
- [ ] Integrate HitPay/Stripe API
- [ ] Create payment webhook handler
- [ ] Add PENDING_PAYMENT status
- [ ] Update order flow UI
- [ ] Test payment success/failure
- [ ] Handle payment timeouts

### Offline Support
- [ ] Create service worker
- [ ] Implement PWA manifest
- [ ] Create OfflineOrderQueue class
- [ ] Add OfflineIndicator component
- [ ] Update MenuInterface for offline
- [ ] Test offline order queuing
- [ ] Test auto-sync when online
- [ ] Create offline fallback page

### Testing
- [ ] Test online payment flow
- [ ] Test pay-at-counter flow
- [ ] Test offline order queuing
- [ ] Test auto-sync
- [ ] Test edge cases (slow network, intermittent)

---

## 🚀 Recommended Approach

### Phase 1: Payment Integration (High Priority)
1. Add payment method selection
2. Integrate HitPay for "Pay Now"
3. Keep "Pay at Counter" option
4. Update order statuses

### Phase 2: Basic Offline Support (Medium Priority)
1. Add offline detection
2. Show helpful message when offline
3. Provide "Call Waiter" button
4. Cache menu for faster loading

### Phase 3: Advanced PWA (Low Priority)
1. Full service worker implementation
2. Offline order queuing
3. Auto-sync when online
4. Background sync API

---

## 💡 Quick Win Solution

**For immediate deployment**:

1. **Payment**: Add "Pay at Counter" as default
   - Simple, no payment gateway needed
   - Works immediately
   - Add online payment later

2. **Offline**: Show clear message
   - "Internet required to order"
   - "Please call waiter for assistance"
   - Provide waiter call button
   - Staff uses POS (works offline)

This gets you operational quickly while you build the full solution!

---

## 📊 Comparison Matrix

| Feature | Current | With Payment | With Offline | Full Solution |
|---------|---------|--------------|--------------|---------------|
| Order Placement | ✅ | ✅ | ✅ | ✅ |
| Payment | ❌ | ✅ | ❌ | ✅ |
| Online Tracking | ✅ | ✅ | ⚠️ | ✅ |
| Offline Menu | ❌ | ❌ | ✅ | ✅ |
| Offline Orders | ❌ | ❌ | ⚠️ | ✅ |
| Auto-sync | ❌ | ❌ | ❌ | ✅ |

**Legend**: ✅ Full support | ⚠️ Partial | ❌ Not supported

---

## 🎯 Next Steps

1. **Review this architecture** with your team
2. **Choose payment provider** (HitPay/Stripe)
3. **Decide on offline strategy** (PWA vs simple fallback)
4. **Prioritize implementation** (payment first, then offline)
5. **Create implementation tickets**
6. **Start development**

Would you like me to implement any of these solutions?
