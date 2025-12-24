# Digital Menu & Kitchen Display System (KDS) Architecture

## 1. Overview
This module enables a "Self-Service Ordering" flow where guests can scan a QR code at their table, view a menu, and place orders. These orders are instantly received by the kitchen staff on a dedicated Kitchen Display System (KDS).

## 2. Core Components

### A. Guest-Facing Digital Menu (`/[storeSlug]/menu`)
*   **Accessibility**: Publicly accessible (No login required).
*   **Identification**:
    *   **Tenant**: Identified via URL `storeSlug`.
    *   **Table**: Identified via query param `?table=N`.
*   **Security**:
    *   Read-only access to *public* product fields (Name, Price, Image, Category).
    *   No access to cost price, stock count (except "In Stock" boolean), or expenses.

### B. Public Order API (`POST /api/public/order`)
*   **Function**: Receives orders from unauthenticated guests.
*   **Payload**:
    ```json
    {
      "tenantId": "cuid...",
      "table": "5",
      "items": [{ "productId": "p_123", "quantity": 1 }]
    }
    ```
*   **Logic**:
    1.  Validate Tenant is `ACTIVE`.
    2.  fetch real prices from DB (Do not trust client).
    3.  **Critical**: Decrement Inventory (`usage`) immediately or reserve stock.
    4.  Create `Transaction` with status `PENDING`.

### C. Staff-Facing KDS (`/orders`)
*   **Function**: A live dashboard for kitchen/wait staff to manage incoming orders.
*   **Authentication**: Requires valid Staff/Owner login.
*   **Features**:
    *   **Polling**: Auto-fetch new orders every 15s.
    *   **Workflow**: `PENDING` -> `PREPARING` -> `READY` -> `COMPLETED`.
    *   **Payment**: Ability to mark unpaid "Dine In" orders as paid.

### D. Table Management (`/settings/tables`)
*   **Function**: Generate QR codes.
*   **Output**: Printable PDF/Page with QR codes linking to `domain.com/[slug]/menu?table=N`.

## 3. Database Schema Analysis
*   **Current Schema**: `Transaction` model already has `orderType`, `table`, `status`.
*   **Missing/Required**:
    *   We can reuse the existing schema without migration.
    *   `Transaction.status` enum (`PENDING`, `PREPARING`...) is already defined.

## 4. Implementation phases

### Phase 1: Foundation (Safe & Isolated)
- [ ] Create `lib/public-tenant.ts` helper (Refined to avoid type errors).
- [ ] Create `docs/api/public-order.md` spec.
- [ ] Write Integration Test: `__tests__/integration/public-order-flow.test.ts` (TDD First).

### Phase 2: Public API & Inventory Logic
- [ ] Implement `POST /api/public/order` with Zod validation.
- [ ] Implement **Atomic Inventory Deduction** (Transaction based).
- [ ] Verify with tests (Ensure stock drops when order is placed).

### Phase 3: Guest UI (Digital Menu)
- [ ] Create `app/[storeSlug]/layout.tsx` (Logo & Branding).
- [ ] Create `app/[storeSlug]/menu/page.tsx` (Menu Grid).
- [ ] Implement Cart & Checkout UI (Client Component).

### Phase 4: Staff KDS (Inbox)
- [ ] Refactor `/orders` page.
- [ ] Implement `PollingInbox` component.
- [ ] Implement `OrderActions` (Accept/Reject/Ready).

### Phase 5: QR Generator
- [ ] Re-create `/settings/tables`.
- [ ] Ensure print styles are correct.

## 5. Risk Mitigation Strategy
*   **Build Errors**: We will run `npm run build` after *every* single phase.
*   **Type Safety**: We will define shared interfaces in `types/public-order.ts` to share between API and Frontend.
*   **Cache Issues**: We will use `export const dynamic = 'force-dynamic'` on all API routes to prevent stale caching.
