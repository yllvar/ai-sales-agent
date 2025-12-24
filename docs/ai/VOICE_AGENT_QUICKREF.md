# Voice Agent - Quick Reference Card

**Purpose:** Fast lookup for Voice Ordering Agent implementation  
**Last Updated:** 2025-12-18

---

## 📁 Key Files

| Purpose | File Path |
|---------|-----------|
| **Main Component** | `components/gemini/GeminiLive.tsx` |
| **Tool Definitions** | `lib/gemini/voice-tools.ts` |
| **Voice Profiles** | `lib/gemini/voice-profiles.ts` |
| **Menu API** | `app/api/voice/menu/route.ts` |
| **Order API** | `app/api/voice/place-order/route.ts` |
| **Config UI** | `components/agents/config/VoiceOrderingConfig.tsx` |

---

## 🔧 Tool Declarations

```typescript
// Tools sent to Gemini Live
const VOICE_TOOL_DECLARATIONS = [
    'add_item_to_order',      // Add item + quantity + modifiers
    'remove_item_from_order', // Remove by name
    'change_quantity',        // Update quantity
    'clear_order',            // Reset all
    'get_order_summary',      // Read back order
    'confirm_order'           // Place order via API
];
```

---

## 🔄 Order State Flow

```
IDLE → LISTENING → CONFIRMING → FINALIZED
           ↑            ↓
           └── CORRECTING ──┘
```

---

## 📊 Types Reference

```typescript
interface VoiceOrderItem {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    modifiers?: string[];
}

interface VoiceOrderState {
    items: VoiceOrderItem[];
    status: 'IDLE' | 'LISTENING' | 'CONFIRMING' | 'CORRECTING' | 'FINALIZED' | 'CANCELLED';
    totalAmount: number;
    confirmationAttempts: number;
    lastAction?: string;
}

interface MenuData {
    tenantName: string;
    currency?: string;
    items: MenuItem[];
    byCategory?: Record<string, MenuItem[]>;
    stats?: MenuStats;
}
```

---

## 🎤 Voice Profiles

| Profile | Voice Name | Use Case |
|---------|------------|----------|
| `professional` | Enceladus | Restaurants |
| `friendly` | Kore | Cafes |
| `efficient` | Puck | Fast food |
| `malayian` | Aoede | Kopitiam |

---

## 🧪 Test Commands

```bash
# Fetch menu for authenticated tenant
curl http://localhost:3000/api/voice/menu -H "Cookie: ..."

# Place test order
curl -X POST http://localhost:3000/api/voice/place-order \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"<id>","quantity":1}]}'
```

---

## 📝 Console Logs to Watch

```
[VoiceOrder] Menu loaded: { totalItems: X, availableItems: Y }
[VoiceOrder] Tool call received: add_item_to_order { itemName: "latte" }
[VoiceOrder] Sent tool responses: [...]
[Voice Order] Order placed: XXXX, Total: RMX.XX
```

---

## ⚡ Quick Fixes

| Issue | Solution |
|-------|----------|
| Menu not loading | Check auth, verify `/api/voice/menu` returns data |
| Tools not calling | Verify `tools` array in session config |
| No tool response | Check `sessionRef.current.send()` is called |
| Order not placing | Verify stock > 0, productId is valid |

---

## 📖 Full Documentation

See: `docs/ai/VOICE_AGENT_PHASE3B_IMPLEMENTATION.md`
