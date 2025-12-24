# Dashboard Overhaul & POS Implementation Plan

**Objective:** Transform the current generic customized homepage into a business-critical POS Dashboard that provides real-time insights, inventory management, and order tracking for multi-tenanted merchants.

## 1. Analysis of Current State

### A. The "Generic Widget" Problem
- **Current UI:** Displays Digital Clock, Weather, Date, Network Speed.
- **Why it fails:** Merchants need business metrics (Sales, Orders, Stock), not a clock or weather widget.
- **Action:** Remove generic widgets. Replace with functional POS widgets.

### B. The API Mismatch Bug
- **Frontend (`components/card/card.tsx`):**
  ```typescript
  // Expects Prisma Aggregate object format
  setTotalStock(totalStock?._sum?.stock || 0);
  ```
- **Backend (`app/api/dashboard/route.ts`):**
  ```typescript
  // Returns flattened values
  return NextResponse.json({
    totalStock: totalStock._sum.stock ?? 0,
    ...
  });
  ```
- **Result:** Frontend receives a number `123`, tries to access `123._sum.stock` -> `undefined` or Error.

### C. Missing Core Features
1. **Low Stock Alerts:** No visibility on items running out.
2. **Recent Sales Feed:** No way to see the last 5 transactions quickly.
3. **Active/Pending Orders:** Crucial for F&B (kitchen status) or Retail (pickup).
4. **QR Code Order Management:** Explicit requirement but missing from UI.

---

## 2. Implementation Roadmap

### Phase 1: Fix the Foundation (API & Data) 🔴 Critical
- [ ] **Fix `app/api/dashboard/route.ts`**: Update the API to multiple endpoints or a single aggregated endpoint that returns structured, typed data.
  - Returns: `totalRevenue` (Day/Month), `totalOrders`, `lowStockCount`, `recentTransactions`.
- [ ] **Create/Update Types**: Define `DashboardMetrics` in `types/dashboard.ts`.
- [ ] **Fix `components/card/card.tsx`**: Align frontend data consumption with the fixed API.

### Phase 2: Build POS Widgets (UI Components) 🟡 High
- [ ] **Sales Summary Card**: Total Revenue, Daily Revenue, Growth %.
- [ ] **Inventory Health Card**: Total Items, Low Stock Warnings (List top 3 low stock items).
- [ ] **Recent Transactions List**: A compact table showing the last 5 sales (Time, Amount, Method).
- [ ] **Quick Action Buttons**: "New Order", "Add Product", "Scan QR".

### Phase 3: Dashboard Layout Overhaul 🟢 Medium
- [ ] **Refactor `components/bento/bentodemo.tsx`**:
  - Remove Clock/Weather/Date widgets.
  - Implement a Grid layout optimized for Operations:
    - **Top Row**: Key Metrics (Revenue, Orders, Customers).
    - **Middle Row**: Recent Transactions Table | Low Stock Alert List.
    - **Bottom Row**: Sales Chart (Weekly/Monthly).

---

## 3. Detailed Checklist

### Step 1: API Correction
```typescript
// Proposed Response Structure for /api/dashboard
interface DashboardResponse {
  summary: {
    revenue: number;
    orders: number;
    products: number;
  };
  lowStockItems: Array<{ name: string; stock: number; id: string }>;
  recentTransactions: Array<{ 
    id: string; 
    totalAmount: number; 
    createdAt: string; 
    isPaid: boolean; 
  }>;
}
```

### Step 2: Component Implementation
1. **`dashboard-metrics.tsx`**: Replacement for the broken `DashboardCard`.
2. **`recent-sales.tsx`**: New component fetching from `recentTransactions`.
3. **`stock-alerts.tsx`**: New component for inventory warnings.

### Step 3: Integration
- Modify `app/(root)/home/page.tsx` to use the new layout.
- Ensure `getTenantContext` is correctly used in all new API routes to maintain data isolation.
