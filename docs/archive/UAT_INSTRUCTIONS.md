# User Acceptance Test (UAT) Guide: POS Phase 5

**Objective:** Validate Phase 5 "Offline & Hardware" features on physical devices (Tablets/Barcode Scanners).
**Prerequisites:**
1.  iPad or Android Tablet (Chrome/Safari).
2.  USB or Bluetooth Barcode Scanner (HID Mode).
3.  POS Application deployed to Staging/Production URL.

---

## 🛑 Critical Sanity Checks

### 1. The "Offline" Test
*   **Action:**
    1.  Open POS on Tablet.
    2.  Allow Catalog to sync (Wait for "Syncing..." spinner to stop).
    3.  **Turn off Wi-Fi/Data** on the tablet.
    4.  Search for "Burger" (or known item).
    5.  Tap to add to cart.
    6.  Click "Proceed to Payment" -> "Cash" -> "Confirm".
*   **Expected Behavior:**
    *   Toast: "Order saved locally!"
    *   Header Badge appears: "1 Saved".
    *   Cart clears.
*   **Recovery:**
    1.  Turn **Wi-Fi ON**.
    2.  Watch the "1 Saved" badge.
    3.  **Expected:** Badge disappears (count drops to 0), Toast confirms "Synced order #...".

### 2. The "Barcode Gun" Test
*   **Action:**
    1.  Connect Scanner to Tablet.
    2.  Tap anywhere on screen (ensure **NO** input field is focused).
    3.  Scan a product barcode (e.g., `123456`).
*   **Expected Behavior:**
    *   **Beep** sound from device (if volume up).
    *   Product is immediately added to cart.
    *   Toast: "Scanned: [Product Name]".
    *   **NO** stray characters appear on screen.

### 3. The "Stuck Sync" Recovery
*   **Action:**
    1.  Go Offline.
    2.  Place an order (Saved locally).
    3.  Go Online.
    4.  **Immediately** Reload the page (Pull-to-refresh) *while* it is syncing.
*   **Expected Behavior:**
    *   On reload, the order should NOT remain stuck in "Syncing" state forever.
    *   It should retry and eventually clear.

---

## ✨ Feature Walkthrough

### 4. Stock Safety
1.  Note stock of "Cola" (e.g., 10).
2.  Go Offline.
3.  Add 10 "Cola" to offline orders.
4.  Try to add 1 more.
5.  **Expected:** "Out of stock" warning (Optimistic check).

### 5. Recall Validation
1.  Hold an order with "T-Shirt" (Stock: 1).
2.  Open a **new tab** (or second device).
3.  Buy the last "T-Shirt".
4.  Go back to first device -> "Recall Order".
5.  **Expected:** Error "Cannot recall: T-Shirt is out of stock".

---

## 📝 Reporting Issues

If any step fails:
1.  Check the **Sync Status Center** (Click the Cloud Badge).
2.  Take a screenshot of the error log.
3.  Report to Engineering Team.
