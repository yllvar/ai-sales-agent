e# POS Terminal Feature Guide

**Version:** 2.0 (Offline-Enabled)
**Last Updated:** 2025-12-11

This guide details the complete feature set of the modernized Point of Sale system, demonstrating how to use the new efficient workflows, hardware integrations, and offline capabilities.

---

## 1. Visual Interface & Catalog
The interface is designed for speed and clarity, suitable for touchscreens and desktop operation.

### 🛒 Product Grid
*   **Visual Cards:** Products are displayed with high-resolution images.
*   **Lazy Loading:** Images load efficiently to keep scrolling smooth even with 1000+ items.
*   **Smart Search:** Instantly find products by Name, Category, or hidden Search Terms (Barcode). Search is optimized to <1ms delay.
*   **Category Tabs:** Large, touch-friendly tabs (Food, Drink, etc.) allow quick filtering without typing.

### ⚡ Quick Actions
*   **Add to Cart:** Single tap on any product.
*   **Favorites:** Mark items as "Favorite" to pin them to the top of the "All" tab for instant access.

---

## 2. Cart & Transaction Workflow

### 🔢 Quantity Controls
*   **Quick Adjust:** Use `+` and `-` buttons in the cart.
*   **Numpad Input:** Tap the quantity number to open a large Numpad for bulk entry (e.g., set to 50).

### 📝 Item Modifiers
*   **Item Notes:** Tap the "Pencil" icon (or "Notes") on a cart item to add special instructions (e.g., "Less Ice", "No Spicy").
*   **Void Item:** Remove items instantly with the Trash icon.

### ⏸️ Hold & Recall (Park Order)
*   **Hold Order:** Need to wait for a customer? Tap **Hold Order**. The cart is saved, and you can serve the next person.
*   **Recall:** Tap **Recall** to see a list of parked orders with timestamps and totals.
*   **Stock Safety:** The system checks stock availability before recalling. If items were sold out in the meantime, it warns you explicitly.

---

## 3. Hardware Integration

### 🔫 Barcode Scanning
*   **Plug & Play:** Works with any standard USB/Bluetooth barcode scanner (HID mode).
*   **Global Listener:** You do **not** need to click a search box. Just scan an item anytime, and it flies into the cart.
*   **Audio Feedback:** A "Beep" sound confirms a successful scan.

### ⌨️ Touch Optimization
*   **Large Targets:** All buttons are sized (min 44px) for reliable finger tapping.
*   **No Select:** Accidental double-taps won't highlight text, keeping the UI app-like.

---

## 4. Offline Capability (New!)
The system is "Offline-First", meaning it works fully without an internet connection.

### 📡 Connection States
1.  **Online:** Normal operation. Orders sync immediately.
2.  **Offline:** 
    *   **Indicator:** A Toast message "You are offline" appears briefly.
    *   **Behavior:** Products load instantly from local cache. Orders are saved to the device.
    *   **Stock:** App *temporarily* deducts stock locally so you don't oversell while offline.

### ☁️ Synchronization (Auto-Recovery)
*   **Background Sync:** When internet restores, the "Cloud Badge" (Header) processes the saved queue automatically.
*   **Sync Status Center:** Tap the **Cloud Badge** to view:
    *   Queue Item Count
    *   Status (Pending, Syncing, Error)
    *   Retry options for failed orders.

---

## 5. Troubleshooting

| Issue | Solution |
|-------|----------|
| **Scanner not working** | Ensure scanner is paired. Click the window once to ensure specific focus isn't lost (though Global Listener handles most cases). |
| **Order stuck "Syncing"** | Reload the page. The system's "Startup Recovery" will reset the stuck order and retry. |
| **Product image missing** | Check if the internet is slow (images require network initially). Fallback icon is used otherwise. |
| **"Out of Stock" on Recall** | Someone bought the last item while the order was held. You must remove that item to proceed. |

---

**Technical Support:**
For critical bugs (e.g., Sync Error > 5 times), please contact the engineering team with a screenshot of the Error Log in the Sync Status Center.
