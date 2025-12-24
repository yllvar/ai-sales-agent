# Multi-Tenant POS Feature Gap Analysis

**Objective:** Transform the current administrative dashboard into a comprehensive, multi-tenant Point of Sale system.

## 1. System-Wide Gaps (Critical)

### A. Cashier Interface (POS Terminal) 🔴
**Current State:**
- The "Orders" page is currently a list of previous transactions.
- Adding items to an order uses a clunky `DialogAdd` modal with a search dropdown.
- This is an **Admin interface**, not a **POS interface**. A cashier cannot use this to ring up a customer quickly.

**Required Features:**
- **POS Grid Layout:** A visual grid of products with images/colors for rapid selection.
- **Cart/Ticket View:** Real-time view of current order items, subtotals, taxes, and discounts.
- **Fast Search:** Barcode scanning support or instant-filter search.
- **Quick Pay:** One-tap payment buttons (Cash, Card, QR).

### B. Customer Logic & Loyalty 🔴
**Current State:**
- No `Customer` model in Prisma schema.
- No ability to link a sale to a person.
- No discount logic or points system.

**Required Features:**
- **Customer CRM:** Model to store Name, Phone, Email, Points Balance.
- **Loyalty Program:** Earn points per currency spent; redeem points for discounts.
- **Discounts:** Fixed amount (RM 5 off) or Percentage (10% off) coupons applied to `Transaction`.

### C. Order Management (Kitchen/Service) 🟡
**Current State:**
- Orders exist but lack status workflow beyond "Complete/Incomplete".
- No distinction between "Dine-in", "Takeaway", or "Delivery".

**Required Features:**
- **Order Types:** Toggle for Dine-in/Takeaway.
- **Table Management:** (For F&B) Assign orders to Table #.
- **Kitchen View:** specialized view for kitchen staff to see new orders and mark "Ready".

### D. Booking & Reservation ⚪
**Current State:**
- Non-existent.

**Required Features:**
- **Booking Module:** Calendar entry linked to a Customer and (optionally) a Table/Resource.
- **Dashboard Widget:** "Upcoming Reservations".

---

## 2. Updated Implementation Plan

### Phase 1: Core POS Terminal (High Priority) ✅ **COMPLETED**
1.  **New Route:** `app/(root)/pos/page.tsx`.
    - **Left Panel:** Product Grid (Category tabs, Images).
    - **Right Panel:** Interactive Cart (Qty adjustment, Delete item, Customer search).
2.  **State Management:** `PosContext` implemented for active cart management.
3.  **Checkout Flow:** `CheckoutDialog` implemented with atomic transactions.
    - **Test Coverage:** `checkout.test.ts` (100% Pass) - Stock validation, Payment validation, Transaction creation.

### Phase 2: Customer & Loyalty (Medium Priority) ✅ **COMPLETED**
1.  **Schema Update:** `Customer` model added to Prisma.
2.  **POS Integration:** "Select Customer" modal added to Cart Sidebar.
3.  **Loyalty Logic:** `checkout` API updates points and total spent.
    - **Test Coverage:** `customer.test.ts` (100% Pass) - Search/Create. `checkout.test.ts` - Loyalty calculation.

### Phase 3: Discounts & Settings (Low Priority) ✅ **COMPLETED**
1.  **Discount Model:** `Discount` model and `DiscountType` enum added.
2.  **Cart Logic:** Fixed and Percentage discounts implemented in Frontend and Backend.
    - **Test Coverage:** `discount.test.ts` (100% Pass) - Calculation logic and caps.

### Phase 4: Order Management & Operations (Medium Priority) 🟡
1.  **Schema Update:**
    - Add `OrderType` enum (DINE_IN, TAKEAWAY, DELIVERY).
    - Add `table` field to `Transaction`.
    - Update `Transaction` status logic for "Preparing" vs "Ready".
2.  **POS Integration:**
    - Add "Dine-in / Takeaway" toggle in Cart.
    - Add "Table Number" input.
3.  **Kitchen Display System (KDS):**
    - New Route: `/pos/kitchen`.
    - Real-time view of active orders.

### Phase 5: Reservations (Low Priority) ⚪
1.  **Schema Update:** `Booking` model.
2.  **Booking UI:** Calendar view to manage reservations.
3.  **Dashboard Integration:** Widget for "Today's Reservations".

---

## 3. Immediate Action Items
1.  **Create Schema Migration:** Add `Customer` model. [DONE]
2.  **Scaffold POS Page:** Create the layout for the visual terminal. [DONE]
3.  **Refactor Cart Logic:** Move away from `DialogAdd` interactions for the main POS flow. [DONE]
4.  **Phase 4 Schema:** Define `OrderType` and Table fields.
