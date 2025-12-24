# POS Offline & Advanced Architecture Design

**Status:** Draft / Approved
**Version:** 1.0
**Date:** 2025-12-11
**Objective:** Define the engineering architecture for an "Offline-First" Point of Sale system using Next.js, IndexedDB, and robust synchronization patterns.

---

## 1. Architectural Philosophy: "Local First, Cloud Synced"

To achieve retail-grade reliability, the POS must allow 100% functionality (Product Search, Cart Management, Order Creation) regardless of internet status. The server (Postgres/Neon) is the "Source of Truth," but the Browser (IndexedDB) is the "Operational Data Store."

### Core Strategy
1.  **Reads (Product Catalog):** The UI *always* reads from local IndexedDB. This ensures 0ms latency for search/scanning. The local DB is updated from the server in the background.
2.  **Writes (Orders):** Orders are written to a local "Sync Queue" first, then pushed to the server. If offline, they stay in the queue until connection restores.

---

## 2. Data Persistence Layer (IndexedDB)

We will use **Dexie.js** as the wrapper for IndexedDB due to its robust TypeScript support and query performance.

### 2.1 Schema Definition

```typescript
// db/posDatabase.ts

export interface LocalProduct {
    id: string;          // UUID from server
    name: string;
    price: number;
    category: string;
    stock: number;
    barcode?: string;    // Indexed for scan lookup
    image?: string;      // Base64 or Blob URL (cached)
    searchTerms: string[]; // For fuzzy search
    updatedAt: string;   // ISO timestamp for sync checks
}

export interface OfflineOrder {
    localId?: number;    // Auto-increment local ID
    id: string;          // UUID (generated locally via crypto.randomUUID)
    items: CartItem[];
    totals: OrderTotals;
    createdAt: string;
    status: 'PENDING' | 'SYNCING' | 'ERROR';
    retryCount: number;
    errorLog?: string;
}

export interface SyncState {
    key: string;         // 'catalog_version'
    value: any;          // Timestamp or version hash
}

// Dexie Schema
// products: 'id, name, barcode, category' (indexes)
// offlineOrders: '++localId, status, createdAt'
// syncState: 'key'
```

---

## 3. Synchronization Protocol

### 3.1 Downstream (Server -> POS) - "The Catalog Hydration"

**Trigger:** App Load, Interval (e.g., 10 mins), or Manual "Refresh" button.

**Logic:**
1.  **Manifest Check:** Client requests `HEAD /api/pos/catalog/manifest`.
    *   Server returns: `{ version: "v1.2", lastModified: "2025-12-10T..." }`.
2.  **Comparison:** Client compares with local `syncState`.
3.  **Fetch:** If different, Client requests `GET /api/pos/catalog/full`.
    *   *Optimization Note:* For MVP, fetch full catalog. For V2, implement Delta Sync (only items changed since `lastModified`).
4.  **Bulk Put:** Client performs `db.products.bulkPut(items)`. This is transactional and fast.

### 3.2 Upstream (POS -> Server) - "The Sync Queue"

**Trigger:** Order Completion, Online Event (`window.addEventListener('online')`), Interval (30s).

**Logic:**
1.  **Enqueue:** When cashier clicks "Pay", the order is saved to `offlineOrders` with status `PENDING`.
    *   *UX:* Show success screen immediately. Don't make the user wait for network.
2.  **Process:** Background worker queries `offlineOrders.where({ status: 'PENDING' })`.
3.  **Transmit:** For each order:
    *   Set status -> `SYNCING`.
    *   POST to `/api/pos/orders/sync`.
4.  **Confirm:**
    *   **200 OK:** Delete from `offlineOrders` (or move to a `history` table).
    *   **4xx/5xx Error:**
        *   If Network Error: Set status -> `PENDING` (Retry later).
        *   If Validation Error (e.g., Stock mismatch): Set status -> `ERROR`.
5.  **Conflict Resolution (Stock):**
    *   If server rejects due to Out of Stock, the cashier must be notified via a global "Sync Alert" toast to handle the refund/void manually.

---

## 4. Hardware Integration Architecture

### 4.1 Barcode Scanning (Dual Strategy)

#### A. Hardware Scanners (HID Mode)
Hardware scanners emulate a keyboard. They type the barcode string followed by `Enter`.
*   **Architecture:** `GlobalScanListener.tsx`
*   **Logic:**
    *   Listen to `window.onkeydown`.
    *   Buffer keystrokes.
    *   If `Enter` is pressed and >3 alphanumeric characters are in buffer, and time elapsed is <100ms (humanly impossible typing speed):
        *   **Intercept:** `e.preventDefault()`.
        *   **Action:** Query Dexie `products.where('barcode').equals(buffer)`.
        *   **Dispatch:** `ADD_ITEM`.

#### B. Camera Scanning (Software)
*   **Library:** `@yudiel/react-qr-scanner`.
*   **Implementation:**
    *   Modal triggers camera.
    *   On decode, pause camera -> Query Dexie -> `ADD_ITEM` -> Beep sound -> Resume/Close.

### 4.2 Keyboard Shortcuts
*   **Library:** `react-hotkeys-hook`.
*   **Config:**
    *   `F1-F12`: Functional keys (Pay, Search, Hold).
    *   `Esc`: Close modals.
    *   `Del`: Void selected item.

---

## 5. Technology Stack Selection

| Component | Technology | Rationale |
|-----------|------------|-----------|
| **Local DB** | **Dexie.js** | Best-in-class IndexedDB wrapper, strong TS support. |
| **Sync State** | **TanStack Query (React Query)** | Manages server state, caching, and background refetching perfectly. |
| **PWA** | **next-pwa** | Simple configuration for Service Worker caching (App Shell). |
| **Shortcuts** | **react-hotkeys-hook** | Clean hooks API, handles mounting/unmounting. |
| **Barcode (Cam)** | **@yudiel/react-qr-scanner** | Modern, lightweight, works well with React 18. |

---

## 6. Stress Testing & Validation Plan

Before "Go Live", we must validate the architecture under stress:

### Scenario A: "The Mega Catalog"
1.  **Setup:** Seed 10,000 products into Neon Database.
2.  **Action:** Load POS.
3.  **Benchmark:**
    *   Time to download & hydrate Dexie. (Target: < 5s on 4G).
    *   Time to search a product by name locally. (Target: < 50ms).

### Scenario B: "The Blackout"
1.  **Setup:** Turn off Wi-Fi.
2.  **Action:** Process 50 transactions rapidly.
3.  **Check:** Ensure all 50 are in `offlineOrders` (PENDING).
4.  **Recovery:** Turn on Wi-Fi.
5.  **Benchmark:** Time to sync all 50 orders. Ensure 0 duplicates.

### Scenario C: "The Rapid Scanner"
1.  **Setup:** Use a scripted HID emulator to "scan" an item every 200ms.
2.  **Check:** UI responsiveness. Does it lag? Do items drop? (Target: 100% capture rate).

---

## 7. Implementation Steps (Phase 5 Breakdown)

1.  **5.0 Setup Dexie:** Initialize DB schema and React Context provider.
2.  **5.1 Hydration Logic:** Implement `useCatalogSync` hook to fetch and populate Dexie.
3.  **5.2 Local Search:** Refactor `ProductGrid` to query Dexie instead of API.
4.  **5.3 Offline Write:** Refactor `CheckoutDialog` to write to `offlineOrders`.
5.  **5.4 Sync Worker:** Implement background sync for pending orders.
6.  **5.5 HID Listener:** Implement global barcode listener.

