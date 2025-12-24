# Demo Data Seeding System

This document describes the demo data seeding system implemented for the SyncPOS demo account.

## Overview

The demo account (`demo-1765514831@syncpos.xyz`) is automatically populated with realistic sample data when users log in. This data refreshes once per session, making it easy to showcase the POS system's capabilities to potential clients.

## Demo Account Credentials

- **Email:** `demo-1765514831@syncpos.xyz`
- **Password:** `TestPass123!`
- **Tenant:** Demo Restaurant
- **Tenant ID:** `cmj2dy3my0007ws8pnbw3410g`

## What Gets Seeded

| Data Type | Count | Description |
|-----------|-------|-------------|
| **Products** | 40 | Malaysian restaurant menu items (food & drinks) |
| **Customers** | 10 | Sample customer profiles |
| **Completed Transactions** | ~137 | Historical orders spread over 45 days |
| **Pending Orders** | 5 | Orders awaiting payment |
| **KDS Orders** | 8 | Kitchen orders (PENDING/PREPARING/READY) |
| **Payment Records** | ~145 | Various payment methods (Cash, Card, TNG, etc.) |
| **Low Stock Alerts** | 5 | Items with stock ≤ 10 |
| **Bookings** | 12 | Table reservations (6 upcoming, 6 past) |
| **Audit Logs** | 50 | Activity trail (product changes, logins, etc.) |
| **AI Interactions** | 35 | Agent usage history (BI queries, voice orders, etc.) |
| **Agent Configs** | 6 | All AI agents configured (3 active) |

## Features Showcased

### Dashboard
- **Revenue metrics** - Total revenue from ~137 completed transactions
- **Order counts** - Total transaction volume
- **Low stock alerts** - 5 products with critically low stock
- **Recent transactions** - Latest order activity

### KDS (Kitchen Display System)
- **3 PENDING orders** - Ready for kitchen to start
- **2-3 PREPARING orders** - Currently being cooked
- **3 READY orders** - Ready for pickup/serving

### Analytics
- **45-day transaction history** - Meaningful trends and charts
- **Product sales rankings** - Top-selling items
- **Staff performance** - Linked to demo user

### Inventory
- **40 products** with varied stock levels
- **5 low-stock premium items** - Wagyu, Lobster, etc.

### Bookings/Reservations
- **6 upcoming reservations** - CONFIRMED and PENDING bookings
- **6 past reservations** - COMPLETED, CANCELLED, NO_SHOW history
- Linked to customer profiles where applicable

### AI Agents
- **3 active agents** - CONVERSATIONAL_BI, VOICE_ORDERING, PREDICTIVE_INVENTORY
- **35 interaction logs** - Sample queries and usage history
- **Agent configs** - All 6 agent types configured

### Audit Trail
- **50 audit log entries** - Product changes, logins, transactions
- Realistic action types including CREATE, UPDATE, DELETE operations

## Technical Implementation

### Files Structure

```
lib/demo/
├── demo-constants.ts     # Configuration and identifiers
├── demo-products.ts      # Product catalog (Malaysian cuisine)
├── demo-transactions.ts  # Transaction generation utilities
├── demo-seeder.ts        # Main seeding logic
└── index.ts              # Module exports

components/demo/
├── demo-banner.tsx       # "Demo Mode" banner with reset button
├── demo-provider.tsx     # Session-based auto-seeding provider
├── demo-seeding-overlay.tsx  # Loading animation during seed
└── index.ts              # Component exports

hooks/
└── use-demo-seeder.ts    # React hook for client-side seeding

app/api/demo/seed/
└── route.ts              # API endpoint for seeding
```

### How It Works

1. **On Login:** When a user logs into the demo account, the `DemoProvider` component detects this via the session's `tenantId`

2. **Session Check:** The system checks `sessionStorage` for `syncpos_demo_seeded`:
   - If present and `true`, skip seeding (already done this session)
   - If absent, trigger seeding

3. **Seeding Process:**
   - Show animated loading overlay
   - Call `POST /api/demo/seed`
   - Clear existing demo data for the tenant
   - Create products, customers, transactions
   - Mark session as seeded

4. **Demo Banner:** A gradient banner appears at the top with:
   - "Demo Mode Active" indicator
   - "Reset Data" button for manual refresh

### API Endpoints

#### `POST /api/demo/seed`
Seeds demo data. Only works for the demo tenant.

Query params:
- `force=true` - Force reseed even if data exists

Response:
```json
{
  "success": true,
  "message": "Demo data seeded successfully",
  "seeded": true,
  "stats": {
    "products": 40,
    "transactions": 150,
    "customers": 10
  }
}
```

#### `GET /api/demo/seed`
Check if demo data needs seeding.

Response:
```json
{
  "isDemo": true,
  "needsSeeding": false,
  "tenantId": "cmj2dy3my0007ws8pnbw3410g"
}
```

## Manual Testing

Run the seeding script locally:

```bash
npx tsx scripts/test-demo-seeding.ts
```

Expected output:
```
🎉 Demo seeding test complete!
  Products in DB: 40
  Transactions in DB: 150
  Completed transactions: 137
  Pending orders: 5
  KDS orders: 8
  Low stock items: 5
  Payment records: 145
  Customers: 10
  Bookings: 12
    - Upcoming: 6
  Audit Logs: 50
  AI Interactions: 35
  Agent Configs: 6
    - Active Agents: 3
  Total revenue: RM 5804.60
```

## Configuration

Edit `lib/demo/demo-constants.ts` to adjust:

```typescript
export const DEMO_CONFIG = {
    dataConfig: {
        productCount: 40,        // Number of products
        transactionCount: 150,   // Total transactions
        pendingOrderCount: 5,    // Unpaid orders
        kdsOrderCount: 8,        // Kitchen orders
        customerCount: 10,       // Customer records
        lowStockProductCount: 5, // Low stock items
        daysOfHistory: 45,       // Days of transaction history
        bookingCount: 12,        // Table reservations
        auditLogCount: 50,       // Activity audit trail
        aiInteractionCount: 35,  // AI agent usage logs
    }
};
```

## Security Notes

1. **Tenant Isolation:** Demo seeding ONLY affects `cmj2dy3my0007ws8pnbw3410g`
2. **Auth Required:** API endpoints require authenticated demo session
3. **No Cross-Tenant Risk:** `isDemoTenant()` checks prevent accidental data manipulation

## Future Enhancements

- [x] ~~Add sample inventory logs~~ (via transaction flow)
- [x] ~~Include booking/reservation data~~ ✅ Added
- [x] ~~Generate AI agent interaction history~~ ✅ Added  
- [x] ~~Add sample audit logs~~ ✅ Added
- [ ] Add sample discount codes
- [ ] Include usage log data (fair usage policy)
- [ ] Generate sample reports (PDF exports)
