# SyncPOS Demo Account - Complete Documentation

> **Last Updated:** 2025-12-21  
> **Version:** 1.0

---

## 📋 Table of Contents

1. [Account Credentials](#account-credentials)
2. [Tenant Information](#tenant-information)
3. [Demo Data Overview](#demo-data-overview)
4. [Product Catalog](#product-catalog)
5. [Customer Profiles](#customer-profiles)
6. [Transaction Data](#transaction-data)
7. [Kitchen Display System (KDS)](#kitchen-display-system-kds)
8. [Bookings & Reservations](#bookings--reservations)
9. [AI Agent Configuration](#ai-agent-configuration)
10. [Audit Trail](#audit-trail)
11. [Inventory & Stock Levels](#inventory--stock-levels)
12. [Subscription Status](#subscription-status)
13. [API Endpoints](#api-endpoints)
14. [Manual Seeding](#manual-seeding)
15. [Technical Architecture](#technical-architecture)

---

## 🔐 Account Credentials

| Field | Value |
|-------|-------|
| **Email** | `demo-1765514831@syncpos.xyz` |
| **Password** | `TestPass123!` |
| **User ID** | `cmj2dy3uf0009ws8pzpwjywnu` |
| **Role** | Owner/Admin |

### Login URLs
- **Production:** https://syncpos.xyz/api/auth/signin
- **Local Development:** http://localhost:3000/api/auth/signin

---

## 🏪 Tenant Information

| Field | Value |
|-------|-------|
| **Tenant ID** | `cmj2dy3my0007ws8pnbw3410g` |
| **Tenant Name** | Demo Restaurant |
| **Tenant Slug** | `demo-restaurant` |
| **Plan** | PRO |
| **Status** | Active |

### Subscription Details
- **Software Subscription:** Active
- **AI Subscription:** Active
- **Monthly AI Interaction Count:** 247
- **Fair Usage Limit:** 1,500 interactions/month

---

## 📊 Demo Data Overview

The demo account is automatically populated with realistic data when users log in. Data refreshes once per session.

| Data Type | Count | Refresh Behavior |
|-----------|-------|------------------|
| **Products** | 40+ | Replaced on seed |
| **Customers** | 10 | Replaced on seed |
| **Completed Transactions** | ~137 | Replaced on seed |
| **Pending Orders** | 5 | Replaced on seed |
| **KDS Orders** | 8 | Replaced on seed |
| **Payment Records** | ~145 | Replaced on seed |
| **Bookings** | 12 | Replaced on seed |
| **Audit Logs** | 50 | Replaced on seed |
| **AI Interactions** | 35 | Replaced on seed |
| **Inventory Logs** | 50 | Replaced on seed |

---

## 🍽️ Product Catalog

### Main Dishes (15 items)
| Name | Price (RM) | Stock | SKU |
|------|------------|-------|-----|
| Nasi Lemak Special | 12.90 | 45 | NLS001 |
| Nasi Goreng Kampung | 10.50 | 38 | NGK001 |
| Mee Goreng Mamak | 9.90 | 42 | MGM001 |
| Char Kuey Teow | 11.50 | 35 | CKT001 |
| Roti Canai Telur | 4.50 | 60 | RCT001 |
| Roti Canai Kosong | 2.50 | 80 | RCK001 |
| Nasi Ayam | 10.90 | 50 | NAY001 |
| Laksa Penang | 12.50 | 28 | LKP001 |
| Satay Ayam (10 pcs) | 15.00 | 30 | SAT001 |
| Satay Daging (10 pcs) | 18.00 | 25 | SAD001 |
| Nasi Briyani Ayam | 14.90 | 32 | NBA001 |
| Ayam Goreng Berempah | 13.50 | 40 | AGB001 |
| Ikan Bakar | 22.00 | 15 | IKB001 |
| Rendang Daging | 16.90 | 22 | RND001 |
| Tom Yam Seafood | 18.50 | 20 | TYS001 |

### Drinks (14 items)
| Name | Price (RM) | Stock | SKU |
|------|------------|-------|-----|
| Teh Tarik | 3.50 | 100 | TT001 |
| Kopi O | 3.00 | 100 | KO001 |
| Kopi Tarik | 3.80 | 90 | KT001 |
| Milo Ais | 4.50 | 85 | MIA001 |
| Milo Dinosaur | 6.00 | 70 | MID001 |
| Teh O Ais Limau | 3.50 | 95 | TOL001 |
| Bandung | 4.00 | 75 | BDG001 |
| Air Kelapa | 5.00 | 50 | AKP001 |
| Sirap Limau | 4.00 | 80 | SLM001 |
| Cham (Coffee & Tea) | 4.50 | 65 | CHM001 |
| Fresh Orange Juice | 6.50 | 40 | FOJ001 |
| Mineral Water | 2.00 | 150 | MW001 |
| Coca-Cola | 3.50 | 120 | CC001 |
| 100 Plus | 3.50 | 110 | 100P001 |

### Snacks & Sides (6 items)
| Name | Price (RM) | Stock | SKU |
|------|------------|-------|-----|
| Karipap (3 pcs) | 4.50 | 55 | KRP001 |
| Cucur Udang (5 pcs) | 5.00 | 45 | CUD001 |
| Pisang Goreng (5 pcs) | 4.00 | 60 | PG001 |
| Keropok Lekor | 6.00 | 40 | KL001 |
| French Fries | 7.50 | 35 | FF001 |
| Onion Rings | 8.00 | 30 | OR001 |

### Low Stock Items (Trigger Alerts)
| Name | Price (RM) | Stock | Threshold | Status |
|------|------------|-------|-----------|--------|
| Premium Wagyu Beef | 89.90 | 3 | 10 | ⚠️ LOW |
| Lobster Thermidor | 120.00 | 2 | 10 | ⚠️ LOW |
| Truffle Oil | 45.00 | 5 | 10 | ⚠️ LOW |
| Imported Salmon | 35.00 | 4 | 10 | ⚠️ LOW |
| Japanese Matcha | 25.00 | 6 | 10 | ⚠️ LOW |

### Critical Stock Items
| Name | Price (RM) | Stock | Threshold | Status |
|------|------------|-------|-----------|--------|
| Organic Eggs (30pc) | 18.00 | 1 | 20 | 🔴 CRITICAL |
| Fresh Milk (1L) | 8.50 | 2 | 25 | 🔴 CRITICAL |
| Cooking Oil (5L) | 32.00 | 1 | 15 | 🔴 CRITICAL |
| Rice (10kg) | 45.00 | 2 | 20 | 🔴 CRITICAL |

### Overstock Items
| Name | Price (RM) | Stock | Threshold | Status |
|------|------------|-------|-----------|--------|
| Paper Napkins (100pc) | 5.00 | 500 | 20 | 📦 OVERSTOCK |
| Plastic Straws (500pc) | 12.00 | 800 | 50 | 📦 OVERSTOCK |
| Takeaway Containers (100pc) | 25.00 | 600 | 30 | 📦 OVERSTOCK |
| Soy Sauce (1L) | 15.00 | 250 | 10 | 📦 OVERSTOCK |

---

## 👥 Customer Profiles

| Name | Phone | Email | Sample Points |
|------|-------|-------|--------------|
| Ahmad bin Hassan | +60 12-XXXXXXX | customer1@example.com | ~0-500 |
| Siti Fatimah | +60 12-XXXXXXX | customer2@example.com | ~0-500 |
| Tan Wei Ming | +60 12-XXXXXXX | customer3@example.com | ~0-500 |
| Raj Kumar | +60 12-XXXXXXX | customer4@example.com | ~0-500 |
| Nurul Aisyah | +60 12-XXXXXXX | customer5@example.com | ~0-500 |
| Lee Chong Wei | +60 12-XXXXXXX | customer6@example.com | ~0-500 |
| Farah Nadia | +60 12-XXXXXXX | customer7@example.com | ~0-500 |
| Mohammed Ali | +60 12-XXXXXXX | customer8@example.com | ~0-500 |
| Priya Sharma | +60 12-XXXXXXX | customer9@example.com | ~0-500 |
| Lim Ah Kow | +60 12-XXXXXXX | customer10@example.com | ~0-500 |

---

## 💰 Transaction Data

### Transaction Distribution
| Type | Count | Status |
|------|-------|--------|
| Completed (Paid) | ~137 | ✅ COMPLETED |
| Pending Payment | 5 | ⏳ PENDING |
| KDS Orders | 8 | 🍳 In Kitchen |
| **Total** | **150** | |

### Order Type Distribution
| Type | Percentage |
|------|------------|
| Dine-In | 60% |
| Takeaway | 25% |
| Delivery | 15% |

### Payment Method Distribution
| Method | Percentage |
|--------|------------|
| Cash | 35% |
| Card | 20% |
| Touch 'n Go | 15% |
| GrabPay | 10% |
| DuitNow QR | 10% |
| FPX | 10% |

### Transaction History
- **Time Range:** 45 days of historical data
- **Business Hours:** 8 AM - 10 PM
- **Weekend Multiplier:** 1.3x - 1.7x sales
- **Friday Multiplier:** 1.1x - 1.4x sales

---

## 🍳 Kitchen Display System (KDS)

| Status | Count | Description |
|--------|-------|-------------|
| 🟡 PENDING | 3-4 | Waiting to start cooking |
| 🟠 PREPARING | 2-3 | Currently being prepared |
| 🟢 READY | 2-3 | Ready for pickup/serving |
| **Total KDS** | **8** | |

### Table Assignments
Available tables: A1, A2, A3, B1, B2, B3, C1, C2, C3, D1, D2, D3, VIP1, VIP2

---

## 📅 Bookings & Reservations

### Upcoming Bookings (6)
| Party Name | Status | Table | Pax |
|------------|--------|-------|-----|
| Ahmad Family | CONFIRMED | Various | 2-10 |
| Corporate event | PENDING | VIP1/VIP2 | 2-10 |
| Birthday Party | CONFIRMED | Various | 2-10 |

### Past Bookings (6)
| Status | Count |
|--------|-------|
| COMPLETED | ~2 |
| CANCELLED | ~2 |
| NO_SHOW | ~2 |

### Booking Examples
- Ahmad Family
- Tan Wedding Party
- Corporate Lunch - Petronas
- Birthday - Nurul
- Anniversary Dinner
- Business Meeting
- Family Reunion
- Office Party
- Graduation Celebration
- Team Building Dinner
- Client Dinner
- Holiday Celebration

---

## 🤖 AI Agent Configuration

### Available Agents (6 Types)

| Agent | Type | Status | Description |
|-------|------|--------|-------------|
| Conversational BI | `CONVERSATIONAL_BI` | ✅ Active | Natural language sales queries |
| Voice Ordering | `VOICE_ORDERING` | ✅ Active | Voice-controlled order processing |
| Predictive Inventory | `PREDICTIVE_INVENTORY` | ✅ Active | Stock prediction & alerts |
| Workflow/SOP | `WORKFLOW_SOP` | ⚪ Inactive | Opening/closing checklists |
| Dynamic Upsell | `DYNAMIC_UPSELL` | ⚪ Inactive | AI-powered upselling |
| Anomaly Detection | `ANOMALY_DETECTION` | ⚪ Inactive | Fraud & anomaly alerts |

### Sample AI Interactions (35 logs)

#### Conversational BI Queries
- "What were my total sales yesterday?"
- "Show me the top 5 selling products this week"
- "Compare sales between lunch and dinner hours"
- "Which payment method is most popular?"
- "What is my average transaction value?"
- "Show revenue trend for the last 30 days"
- "Which staff member has the highest sales?"
- "List low stock items needing restock"
- "What are peak business hours?"
- "Calculate profit margin for food category"

#### Voice Ordering Samples
- "Order: 2x Nasi Lemak Special, 1x Teh Tarik"
- "Add Milo Dinosaur to current order"
- "Change table to VIP1"
- "Apply 10% discount"
- "Process payment - customer paying cash RM50"

#### SOP Generated Tasks
- Generate opening checklist
- Create closing procedure
- Set up shift handover tasks
- Trigger low stock alert notification

---

## 📝 Audit Trail

### Audit Log Categories (50 entries)

| Category | Actions |
|----------|---------|
| **Product** | CREATE_PRODUCT, UPDATE_PRODUCT, UPDATE_STOCK, DELETE_PRODUCT |
| **Transaction** | CREATE_TRANSACTION, COMPLETE_TRANSACTION, REFUND_TRANSACTION |
| **Staff** | CREATE_STAFF, UPDATE_STAFF_ROLE, DEACTIVATE_STAFF |
| **Shop** | UPDATE_TAX, UPDATE_SHOP_INFO |
| **Booking** | CREATE_BOOKING, CONFIRM_BOOKING, CANCEL_BOOKING |
| **Session** | LOGIN, LOGOUT, PASSWORD_CHANGE |
| **Reports** | EXPORT_REPORT |
| **AI** | AI_QUERY |

### Audit Log Metadata
- **Actor ID:** Demo user
- **IP Address:** 192.168.1.xxx (simulated)
- **User Agent:** Chrome on Windows
- **Date Range:** Last 30 days

---

## 📦 Inventory & Stock Levels

### Inventory Log Categories (50 entries)

| Reason | Description | Change |
|--------|-------------|--------|
| RESTOCK | Stock replenishment | +10 to +40 |
| SALE | Transaction deduction | -1 to -5 |
| DAMAGE | Spoilage/breakage | -1 to -3 |
| RETURN | Customer returns | +1 to +2 |
| ADJUSTMENT | Manual correction | -5 to +5 |

### Stock Status Distribution
| Status | Count | Threshold |
|--------|-------|-----------|
| 🟢 Normal | ~30 | Stock > threshold |
| ⚠️ Low | 5 | Stock ≤ threshold |
| 🔴 Critical | 4 | Stock ≤ 2 |
| 📦 Overstock | 4 | Stock > 200 |

---

## 💳 Subscription Status

| Feature | Status | Limit |
|---------|--------|-------|
| Plan | PRO | - |
| Software Subscription | ✅ Active | - |
| AI Subscription | ✅ Active | - |
| Monthly AI Interactions | 247 used | 1,500/month |
| Fair Usage | ✅ Within limits | - |

---

## 🔌 API Endpoints

### Demo Seed API

#### POST `/api/demo/seed`
Seeds demo data. Only works for the demo tenant.

**Query Parameters:**
- `force=true` - Force reseed even if data exists

**Response:**
```json
{
  "success": true,
  "message": "Demo data seeded successfully",
  "seeded": true,
  "stats": {
    "products": 40,
    "transactions": 150,
    "customers": 10,
    "bookings": 12,
    "auditLogs": 50,
    "aiInteractions": 35,
    "inventoryLogs": 50
  }
}
```

#### GET `/api/demo/seed`
Check if demo data needs seeding.

**Response:**
```json
{
  "isDemo": true,
  "needsSeeding": false,
  "tenantId": "cmj2dy3my0007ws8pnbw3410g"
}
```

---

## 🛠️ Manual Seeding

### Run Seeding Script

```bash
# From project root
npx tsx scripts/test-demo-seeding.ts
```

### Expected Output
```
🚀 Starting demo data seeding...
   Tenant: Demo Restaurant (cmj2dy3my0007ws8pnbw3410g)
🧹 Clearing existing demo data...
✅ Demo data cleared
📦 Seeding 44 products...
✅ Products seeded
👥 Seeding 10 customers...
✅ Customers seeded
💰 Seeding 150 transactions...
   - 137 completed
   - 5 pending payment
   - 3 KDS pending
   - 3 KDS preparing
   - 2 KDS ready
✅ Transactions seeded
📊 Updating tenant usage stats...
✅ Tenant usage updated
📅 Seeding 12 bookings...
✅ Bookings seeded
📝 Seeding 50 audit logs...
✅ Audit logs seeded
🤖 Seeding 35 AI interactions...
✅ AI interactions seeded
📦 Seeding inventory logs...
✅ Inventory logs seeded
🎉 Demo data seeding complete!
   Products: 44
   Transactions: 150
   Customers: 10
   Bookings: 12
   Audit Logs: 50
   AI Interactions: 35
   Inventory Logs: 50
```

### Check Account Status

```bash
npx tsx scripts/check-test-account.ts
```

---

## 🏗️ Technical Architecture

### File Structure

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

### Auto-Seeding Flow

1. **Login Detection:** `DemoProvider` detects demo tenant via session
2. **Session Check:** Checks `sessionStorage` for `syncpos_demo_seeded`
3. **Seeding Trigger:** If not seeded, calls `POST /api/demo/seed`
4. **Data Clear:** Clears existing demo data for tenant isolation
5. **Data Creation:** Seeds products, transactions, customers, etc.
6. **Session Mark:** Marks session as seeded to prevent re-seeding
7. **Banner Display:** Shows "Demo Mode Active" banner

### Security Features

- **Tenant Isolation:** Seeding ONLY affects `cmj2dy3my0007ws8pnbw3410g`
- **Auth Required:** API endpoints require authenticated demo session
- **Guard Functions:** `isDemoTenant()` and `isDemoAccount()` prevent cross-tenant operations

---

## 📌 Quick Reference

```
📧 Email: demo-1765514831@syncpos.xyz
🔑 Password: TestPass123!
🏪 Tenant: Demo Restaurant
🆔 Tenant ID: cmj2dy3my0007ws8pnbw3410g
📊 Plan: PRO
🤖 Active Agents: 3/6
💰 Sample Revenue: ~RM 5,800
📦 Products: 44 items
```

---

*This documentation was auto-generated on 2025-12-21 based on code analysis of the SyncPOS demo system.*
