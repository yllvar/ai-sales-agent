# Digital Menu & QR Ordering - Implementation Plan

## Current Status

### ✅ Already Implemented
1. **Digital Menu UI** (`/[storeSlug]/menu`)
   - Category navigation with icons
   - Product listing with add/remove controls
   - Shopping cart with sticky footer
   - Order placement flow
   - Success confirmation screen

2. **Public Order API** (`/api/public/order`)
   - Input validation with Zod
   - Tenant verification
   - Stock checking
   - Atomic transaction creation
   - Inventory deduction

3. **QR Code Generator** (`/settings/tables`)
   - Configurable number of tables
   - QR code generation
   - Print-friendly layout
   - Unique URLs per table

### 🚧 Needs Enhancement

#### 1. Real-Time Order Status Updates
**Current**: Customer sees static "Order Received" message
**Needed**: Live status updates (PENDING → PREPARING → READY)

**Implementation**:
- Add polling mechanism to check order status
- Display visual progress indicator
- Show estimated time
- Notification when order is ready

#### 2. UX/UI Improvements

**Menu Interface**:
- [ ] Add product images support
- [ ] Add product descriptions
- [ ] Improve loading states
- [ ] Add empty state when no products
- [ ] Better error handling UI
- [ ] Add dietary/allergen indicators
- [ ] Search/filter functionality

**Order Tracking**:
- [ ] Real-time status updates
- [ ] Progress bar visualization
- [ ] Estimated time display
- [ ] Call waiter button
- [ ] Order history view

**QR Generator**:
- [ ] Bulk download as PDF
- [ ] Custom branding (logo, colors)
- [ ] Table name customization
- [ ] Preview before print

#### 3. Performance Optimizations
- [ ] Image optimization
- [ ] Lazy loading for categories
- [ ] Caching strategy
- [ ] Offline support (PWA)

#### 4. Accessibility
- [ ] Keyboard navigation
- [ ] Screen reader support
- [ ] High contrast mode
- [ ] Font size controls
- [ ] Multi-language support

## Implementation Priority

### Phase 1: Real-Time Order Status (HIGH PRIORITY)
1. Create order status polling hook
2. Add status display component
3. Implement progress visualization
4. Add "Order Ready" notification

### Phase 2: Enhanced Menu UX (MEDIUM PRIORITY)
1. Add product images
2. Improve loading/error states
3. Add search functionality
4. Better mobile responsiveness

### Phase 3: Advanced Features (LOW PRIORITY)
1. PWA capabilities
2. Multi-language support
3. Custom branding
4. Analytics tracking

## Technical Approach

### Real-Time Updates Architecture

```typescript
// Option 1: Polling (Simple, works everywhere)
useEffect(() => {
  const interval = setInterval(async () => {
    const status = await fetch(`/api/public/order/${orderId}/status`);
    setOrderStatus(status);
  }, 5000); // Poll every 5 seconds
  
  return () => clearInterval(interval);
}, [orderId]);

// Option 2: Server-Sent Events (Better, one-way)
const eventSource = new EventSource(`/api/public/order/${orderId}/stream`);
eventSource.onmessage = (event) => {
  setOrderStatus(JSON.parse(event.data));
};

// Option 3: WebSocket (Best, but more complex)
const ws = new WebSocket(`wss://domain.com/api/orders/${orderId}`);
ws.onmessage = (event) => {
  setOrderStatus(JSON.parse(event.data));
};
```

**Recommendation**: Start with **Polling** for simplicity, can upgrade to SSE later.

### API Endpoints Needed

```typescript
// GET /api/public/order/[orderId]/status
// Returns: { status: 'PENDING' | 'PREPARING' | 'READY', estimatedTime: number }

// POST /api/public/order/[orderId]/call-waiter
// Sends notification to staff
```

## Next Steps

1. **Implement order status polling**
2. **Create status display component**
3. **Add visual progress indicator**
4. **Test end-to-end flow**
5. **Deploy and gather feedback**
