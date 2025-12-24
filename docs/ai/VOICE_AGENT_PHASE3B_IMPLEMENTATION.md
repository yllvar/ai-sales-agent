# Voice Ordering Agent - Phase 3B Implementation Guide

**Date:** 2025-12-18  
**Status:** ✅ **IMPLEMENTATION COMPLETE** (Needs Testing)  
**Priority:** High  
**Updated After Code Review:** Phase 3B code already exists!

---

## 🎉 IMPORTANT UPDATE

After detailed code review of `GeminiLive.tsx`, **Phase 3B is already ~95% implemented!**

See: `docs/ai/GEMINILIVE_COMPONENT_ANALYSIS.md` for full analysis.

### What's Already Done ✅
- All 6 tool handlers (add, remove, change qty, clear, summary, confirm)
- Menu fetching from `/api/voice/menu`
- Tool call routing and Gemini response handling
- Order preview UI with status badges
- Visual fallback editor (VisualOrderEditor component)
- Correction attempt tracking

### What Remains 🎯
- **End-to-end testing** of the voice ordering flow
- Minor UX polish (error states, audio feedback)
- Move to Phase 3C (formal state machine) or 3D (optimization)

---

## 📋 Original Document Purpose (Reference)

This document provides **contextual engineering** for the Voice Ordering Agent Phase 3B implementation. It contains all the context, code references, and step-by-step instructions needed to complete the voice ordering feature without requiring additional context gathering.

---

## 🎯 Phase 3B Objective

**Goal:** Complete the Menu Integration phase to enable basic voice ordering end-to-end.

**Success Criteria:**
- [ ] Staff can say "One latte and a croissant" and see items added to order preview
- [ ] Order total updates in real-time as items are added/removed
- [ ] Voice confirmation triggers actual order placement via API
- [ ] Order number is returned and spoken back to user

---

## 📊 Current State Analysis

### What's Already Built ✅

| Component | File | Status |
|-----------|------|--------|
| Voice Tool Declarations | `lib/gemini/voice-tools.ts` | ✅ Complete |
| Voice Profiles | `lib/gemini/voice-profiles.ts` | ✅ Complete |
| Menu API | `app/api/voice/menu/route.ts` | ✅ Complete |
| Place Order API | `app/api/voice/place-order/route.ts` | ✅ Complete |
| GeminiLive Base Component | `components/gemini/GeminiLive.tsx` | 🟡 Needs integration |
| Voice Config UI | `components/agents/config/VoiceOrderingConfig.tsx` | ✅ Complete |

### What's Missing ❌

| Component | Description | Priority |
|-----------|-------------|----------|
| Tool Call Handler | Process Gemini function calls in GeminiLive | **CRITICAL** |
| Order State Management | Track items, quantities, totals | **CRITICAL** |
| Order Preview UI | Show current order during voice input | **HIGH** |
| Menu Context Injection | Pass menu to Gemini system instruction | **HIGH** |
| API Integration | Connect tool handlers to backend APIs | **HIGH** |

---

## 🏗️ Architecture Context

### Current Data Flow (Incomplete)
```
User Speaks → GeminiLive → Gemini API → Audio Response
                  ↑
                  └── Tool calls received but NOT processed
```

### Target Data Flow (Complete)
```
User Speaks → GeminiLive → Gemini API → Tool Call (add_item_to_order)
                  ↓                              ↓
            Audio Response ←──────────── handleToolCall()
                  ↓                              ↓
            Order Preview UI ←────────── Update orderState
                  ↓                              ↓
            [User confirms] → confirm_order → /api/voice/place-order
                  ↓
            Order # returned, spoken to user
```

---

## 📁 File Reference Map

### Primary Files to Modify

```
components/gemini/GeminiLive.tsx     ← MAIN WORK (Add tool handling)
├── Uses: lib/gemini/voice-tools.ts   (Tool definitions - EXISTS)
├── Uses: lib/gemini/voice-profiles.ts (Voice configs - EXISTS)
├── Calls: /api/voice/menu             (GET menu - EXISTS)
└── Calls: /api/voice/place-order      (POST order - EXISTS)
```

### Type Definitions (Already in voice-tools.ts)

```typescript
// From lib/gemini/voice-tools.ts - USE THESE TYPES
export interface VoiceOrderItem {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    modifiers?: string[];
}

export interface VoiceOrderState {
    items: VoiceOrderItem[];
    status: 'IDLE' | 'LISTENING' | 'CONFIRMING' | 'CORRECTING' | 'FINALIZED' | 'CANCELLED';
    totalAmount: number;
    confirmationAttempts: number;
    lastAction?: string;
}

export interface MenuItem {
    id: string;
    name: string;
    price: number;
    category: string;
    available: boolean;
    stock: number;
}

export interface MenuData {
    tenantName: string;
    currency?: string;
    items: MenuItem[];
    byCategory?: Record<string, MenuItem[]>;
    stats?: MenuStats;
    fetchedAt?: string;
}
```

---

## 📝 Implementation Tasks

### Task 3B.1: Add Order State to GeminiLive

**File:** `components/gemini/GeminiLive.tsx`

**Context:** The component already imports `VoiceOrderState` and `INITIAL_ORDER_STATE` from voice-tools.ts but may not be using them correctly.

**Implementation:**

```typescript
// Add these state variables (around line 70-90)
const [orderState, setOrderState] = useState<VoiceOrderState>(INITIAL_ORDER_STATE);
const [menuData, setMenuData] = useState<MenuData | null>(null);
const [isMenuLoading, setIsMenuLoading] = useState(false);
const [menuError, setMenuError] = useState<string | null>(null);
```

**Verification:**
- [ ] State variables are declared
- [ ] No TypeScript errors
- [ ] Default state is INITIAL_ORDER_STATE

---

### Task 3B.2: Fetch Menu on Voice Ordering Mode Activation

**File:** `components/gemini/GeminiLive.tsx`

**Context:** Menu must be fetched BEFORE starting the Gemini session so it can be included in the system instruction.

**Implementation:**

```typescript
// Add useEffect to fetch menu when voiceOrderingMode is enabled
useEffect(() => {
    if (!voiceOrderingMode) {
        setMenuData(null);
        return;
    }

    const fetchMenu = async () => {
        setIsMenuLoading(true);
        setMenuError(null);
        
        try {
            const response = await fetch('/api/voice/menu');
            if (!response.ok) {
                throw new Error(`Menu fetch failed: ${response.status}`);
            }
            const data = await response.json();
            setMenuData(data);
            console.log('[VoiceOrder] Menu loaded:', data.stats);
        } catch (error: any) {
            console.error('[VoiceOrder] Menu fetch error:', error);
            setMenuError(error.message);
        } finally {
            setIsMenuLoading(false);
        }
    };

    fetchMenu();
}, [voiceOrderingMode]);
```

**Verification:**
- [ ] Menu fetches when voiceOrderingMode becomes true
- [ ] Loading state is handled
- [ ] Error state is handled
- [ ] Menu data is logged to console

---

### Task 3B.3: Inject Menu into Gemini Session Config

**File:** `components/gemini/GeminiLive.tsx`

**Context:** The `initSession()` function needs to include menu context and tool declarations when in voiceOrderingMode.

**Find:** The existing `initSession()` function (around line 400-500)

**Modify:** Add conditional config based on voiceOrderingMode

```typescript
// Inside initSession(), modify the config object:
const buildSessionConfig = () => {
    // Base config
    const baseConfig = getGeminiLiveConfig();
    
    // If not in voice ordering mode, use base config
    if (!voiceOrderingMode || !menuData) {
        return baseConfig;
    }
    
    // Build voice ordering config with menu context
    const voiceOrderingSystemInstruction = createVoiceOrderingSystemInstruction(
        menuData.tenantName,
        menuData.items
    );
    
    return {
        ...baseConfig,
        systemInstruction: voiceOrderingSystemInstruction,
        tools: [{ functionDeclarations: VOICE_TOOL_DECLARATIONS }]
    };
};

// Use this config in the session connection
sessionRef.current = await clientRef.current.live.connect({
    model: GEMINI_LIVE_CONFIG.model,
    config: buildSessionConfig(),
    // ... callbacks
});
```

**Required Imports (verify these exist):**
```typescript
import { 
    VOICE_TOOL_DECLARATIONS,
    createVoiceOrderingSystemInstruction,
    VoiceOrderState,
    VoiceOrderItem,
    MenuData,
    INITIAL_ORDER_STATE,
    findMenuItemByName,
    calculateOrderTotal,
    formatOrderSummary
} from '@/lib/gemini/voice-tools';
```

**Verification:**
- [ ] System instruction includes menu items when voiceOrderingMode is true
- [ ] Tools array is included in config
- [ ] Console shows correct system instruction being sent

---

### Task 3B.4: Implement Tool Call Handler

**File:** `components/gemini/GeminiLive.tsx`

**Context:** When Gemini decides to call a function (e.g., `add_item_to_order`), the component receives a `toolCall` event. This must be processed and a response sent back.

**Implementation:**

```typescript
// Add this function inside the GeminiLive component (before return statement)

interface ToolCallArgs {
    itemName?: string;
    quantity?: number;
    modifiers?: string[];
    newQuantity?: number;
}

const handleToolCall = async (toolCall: { name: string; args: ToolCallArgs }): Promise<any> => {
    const { name, args } = toolCall;
    console.log('[VoiceOrder] Tool call received:', name, args);
    
    switch (name) {
        case 'add_item_to_order':
            return handleAddItem(args.itemName || '', args.quantity || 1, args.modifiers);
        
        case 'remove_item_from_order':
            return handleRemoveItem(args.itemName || '');
        
        case 'change_quantity':
            return handleChangeQuantity(args.itemName || '', args.newQuantity || 0);
        
        case 'clear_order':
            return handleClearOrder();
        
        case 'get_order_summary':
            return handleGetSummary();
        
        case 'confirm_order':
            return handleConfirmOrder();
        
        default:
            console.warn('[VoiceOrder] Unknown tool:', name);
            return { error: `Unknown tool: ${name}` };
    }
};
```

**Verification:**
- [ ] Function compiles without errors
- [ ] All 6 tool cases are handled
- [ ] Logging shows tool calls received

---

### Task 3B.5: Implement Individual Tool Handlers

**File:** `components/gemini/GeminiLive.tsx`

**Context:** Each tool needs a handler that updates state and returns a response for Gemini.

**Implementation:**

```typescript
// ============================================================================
// Tool Handler: Add Item
// ============================================================================
const handleAddItem = (itemName: string, quantity: number, modifiers?: string[]): any => {
    if (!menuData) {
        return { success: false, message: 'Menu not loaded. Please try again.' };
    }
    
    // Find item in menu (fuzzy match)
    const menuItem = findMenuItemByName(itemName, menuData.items);
    
    if (!menuItem) {
        return { 
            success: false, 
            message: `Sorry, I couldn't find "${itemName}" on the menu. Could you try a different item?` 
        };
    }
    
    if (!menuItem.available || menuItem.stock <= 0) {
        return { 
            success: false, 
            message: `Sorry, ${menuItem.name} is currently sold out.` 
        };
    }
    
    // Check if we have enough stock
    if (menuItem.stock < quantity) {
        return {
            success: false,
            message: `Sorry, we only have ${menuItem.stock} ${menuItem.name} available.`
        };
    }
    
    // Create new order item
    const newItem: VoiceOrderItem = {
        productId: menuItem.id,
        productName: menuItem.name,
        quantity,
        unitPrice: menuItem.price,
        modifiers
    };
    
    // Update order state
    setOrderState(prev => {
        // Check if item already exists
        const existingIndex = prev.items.findIndex(i => i.productId === menuItem.id);
        let newItems: VoiceOrderItem[];
        
        if (existingIndex >= 0) {
            // Update quantity of existing item
            newItems = [...prev.items];
            newItems[existingIndex] = {
                ...newItems[existingIndex],
                quantity: newItems[existingIndex].quantity + quantity
            };
        } else {
            // Add new item
            newItems = [...prev.items, newItem];
        }
        
        const newTotal = calculateOrderTotal(newItems);
        
        // Notify parent if callback provided
        const newState = { 
            ...prev, 
            items: newItems, 
            totalAmount: newTotal,
            status: 'LISTENING' as const,
            lastAction: `Added ${quantity} ${menuItem.name}`
        };
        onOrderStateChange?.(newState);
        
        return newState;
    });
    
    const itemTotal = quantity * menuItem.price;
    return {
        success: true,
        message: `Added ${quantity} ${menuItem.name} for RM${itemTotal.toFixed(2)}.`,
        itemName: menuItem.name,
        quantity,
        unitPrice: menuItem.price,
        itemTotal
    };
};

// ============================================================================
// Tool Handler: Remove Item
// ============================================================================
const handleRemoveItem = (itemName: string): any => {
    const item = orderState.items.find(i => 
        i.productName.toLowerCase().includes(itemName.toLowerCase())
    );
    
    if (!item) {
        return { 
            success: false, 
            message: `${itemName} is not in your current order.` 
        };
    }
    
    setOrderState(prev => {
        const newItems = prev.items.filter(i => i.productId !== item.productId);
        const newTotal = calculateOrderTotal(newItems);
        
        const newState = { 
            ...prev, 
            items: newItems, 
            totalAmount: newTotal,
            lastAction: `Removed ${item.productName}`
        };
        onOrderStateChange?.(newState);
        
        return newState;
    });
    
    return { 
        success: true, 
        message: `Removed ${item.productName} from your order.` 
    };
};

// ============================================================================
// Tool Handler: Change Quantity
// ============================================================================
const handleChangeQuantity = (itemName: string, newQuantity: number): any => {
    if (newQuantity <= 0) {
        return handleRemoveItem(itemName);
    }
    
    const itemIndex = orderState.items.findIndex(i => 
        i.productName.toLowerCase().includes(itemName.toLowerCase())
    );
    
    if (itemIndex === -1) {
        return { 
            success: false, 
            message: `${itemName} is not in your current order.` 
        };
    }
    
    const item = orderState.items[itemIndex];
    
    setOrderState(prev => {
        const newItems = [...prev.items];
        newItems[itemIndex] = { ...newItems[itemIndex], quantity: newQuantity };
        const newTotal = calculateOrderTotal(newItems);
        
        const newState = { 
            ...prev, 
            items: newItems, 
            totalAmount: newTotal,
            lastAction: `Changed ${item.productName} to ${newQuantity}`
        };
        onOrderStateChange?.(newState);
        
        return newState;
    });
    
    return { 
        success: true, 
        message: `Changed ${item.productName} to quantity ${newQuantity}.` 
    };
};

// ============================================================================
// Tool Handler: Clear Order
// ============================================================================
const handleClearOrder = (): any => {
    setOrderState(prev => {
        const newState = {
            ...INITIAL_ORDER_STATE,
            lastAction: 'Order cleared'
        };
        onOrderStateChange?.(newState);
        return newState;
    });
    
    return { 
        success: true, 
        message: 'Order cleared. Let\'s start fresh. What would you like?' 
    };
};

// ============================================================================
// Tool Handler: Get Summary
// ============================================================================
const handleGetSummary = (): any => {
    if (orderState.items.length === 0) {
        return { 
            message: 'Your order is empty. What would you like to order?' 
        };
    }
    
    const summary = formatOrderSummary(orderState.items);
    
    setOrderState(prev => {
        const newState = { ...prev, status: 'CONFIRMING' as const };
        onOrderStateChange?.(newState);
        return newState;
    });
    
    return {
        items: orderState.items,
        totalAmount: orderState.totalAmount,
        summary,
        message: `Your order: ${summary}. Would you like to confirm?`
    };
};

// ============================================================================
// Tool Handler: Confirm Order
// ============================================================================
const handleConfirmOrder = async (): Promise<any> => {
    if (orderState.items.length === 0) {
        return { 
            success: false, 
            message: 'Cannot confirm an empty order. Please add some items first.' 
        };
    }
    
    try {
        const response = await fetch('/api/voice/place-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: orderState.items.map(item => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    modifiers: item.modifiers
                }))
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            return { 
                success: false, 
                message: errorData.error || 'Failed to place order. Please try again.' 
            };
        }
        
        const result = await response.json();
        
        // Update state to finalized
        setOrderState(prev => {
            const newState = { 
                ...INITIAL_ORDER_STATE, 
                status: 'FINALIZED' as const,
                lastAction: `Order ${result.orderNumber} confirmed`
            };
            onOrderStateChange?.(newState);
            return newState;
        });
        
        // Call parent callback
        onOrderConfirmed?.(result.orderId, result.orderNumber);
        
        return {
            success: true,
            orderId: result.orderId,
            orderNumber: result.orderNumber,
            totalAmount: result.totalAmount,
            message: `Order confirmed! Your order number is ${result.orderNumber}. It will be ready shortly.`
        };
        
    } catch (error: any) {
        console.error('[VoiceOrder] Confirm order error:', error);
        return { 
            success: false, 
            message: 'Network error. Please try again.' 
        };
    }
};
```

**Verification:**
- [ ] All 6 handlers compile without errors
- [ ] `handleAddItem` uses `findMenuItemByName` for fuzzy matching
- [ ] `handleConfirmOrder` calls the API and returns order number
- [ ] State is updated correctly after each action
- [ ] Parent callbacks are invoked

---

### Task 3B.6: Wire Tool Calls to Gemini Session

**File:** `components/gemini/GeminiLive.tsx`

**Context:** The `onmessage` callback in the session connection needs to detect and process tool calls.

**Find:** The `onmessage` callback (around line 486-543)

**Modify:**

```typescript
onmessage: async (message: LiveServerMessage) => {
    // Existing audio handling...
    
    // ADD: Handle tool calls from Gemini
    if (message.toolCall) {
        console.log('[VoiceOrder] Gemini requested tool call:', message.toolCall);
        
        // Each toolCall has functionCalls array
        const functionCalls = message.toolCall.functionCalls || [];
        const responses = [];
        
        for (const fc of functionCalls) {
            const result = await handleToolCall({
                name: fc.name,
                args: fc.args || {}
            });
            
            responses.push({
                name: fc.name,
                id: fc.id,
                response: result
            });
        }
        
        // Send tool responses back to Gemini
        if (responses.length > 0 && sessionRef.current) {
            sessionRef.current.send({
                toolResponse: {
                    functionResponses: responses
                }
            });
            console.log('[VoiceOrder] Sent tool responses:', responses);
        }
    }
    
    // Continue with existing message handling...
}
```

**Note:** The exact structure of `message.toolCall` depends on the Gemini Live API version. Check the API documentation if needed.

**Verification:**
- [ ] Tool calls are logged when Gemini responds
- [ ] Tool responses are sent back to Gemini
- [ ] Gemini continues conversation after receiving tool response

---

### Task 3B.7: Add Order Preview UI

**File:** `components/gemini/GeminiLive.tsx`

**Context:** A floating panel should show the current order during voice ordering.

**Implementation:** Add this JSX inside the component's return statement:

```tsx
{/* Order Preview Panel - Show when in voice ordering mode with items */}
{voiceOrderingMode && orderState.items.length > 0 && (
    <div className="absolute top-4 right-4 w-72 bg-black/80 backdrop-blur-xl rounded-2xl p-4 text-white z-30 border border-white/10 shadow-2xl animate-in slide-in-from-right-5 duration-300">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                Current Order
            </h3>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
                orderState.status === 'CONFIRMING' ? 'bg-yellow-500/20 text-yellow-400' :
                orderState.status === 'FINALIZED' ? 'bg-green-500/20 text-green-400' :
                orderState.status === 'CORRECTING' ? 'bg-orange-500/20 text-orange-400' :
                'bg-blue-500/20 text-blue-400'
            }`}>
                {orderState.status}
            </span>
        </div>
        
        {/* Items List */}
        <div className="space-y-2 mb-3 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-white/20">
            {orderState.items.map((item, index) => (
                <div 
                    key={`${item.productId}-${index}`} 
                    className="flex justify-between items-center text-sm py-1 border-b border-white/5 last:border-0"
                >
                    <div className="flex-1">
                        <span className="font-medium">{item.quantity}x</span>
                        <span className="ml-2">{item.productName}</span>
                        {item.modifiers && item.modifiers.length > 0 && (
                            <p className="text-xs text-white/50 mt-0.5">
                                {item.modifiers.join(', ')}
                            </p>
                        )}
                    </div>
                    <span className="text-white/60 tabular-nums">
                        RM{(item.quantity * item.unitPrice).toFixed(2)}
                    </span>
                </div>
            ))}
        </div>
        
        {/* Total */}
        <div className="pt-3 border-t border-white/10 flex justify-between items-center font-semibold">
            <span>Total</span>
            <span className="text-lg text-green-400 tabular-nums">
                RM{orderState.totalAmount.toFixed(2)}
            </span>
        </div>
        
        {/* Last Action Indicator */}
        {orderState.lastAction && (
            <p className="text-xs text-white/40 mt-2 italic">
                ✓ {orderState.lastAction}
            </p>
        )}
    </div>
)}

{/* Menu Loading State */}
{voiceOrderingMode && isMenuLoading && (
    <div className="absolute top-4 right-4 w-72 bg-black/80 backdrop-blur-xl rounded-2xl p-4 text-white z-30 border border-white/10">
        <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span className="text-sm">Loading menu...</span>
        </div>
    </div>
)}

{/* Menu Error State */}
{voiceOrderingMode && menuError && (
    <div className="absolute top-4 right-4 w-72 bg-red-900/80 backdrop-blur-xl rounded-2xl p-4 text-white z-30 border border-red-500/30">
        <p className="text-sm font-medium">Menu Load Error</p>
        <p className="text-xs text-red-200 mt-1">{menuError}</p>
        <button 
            onClick={() => window.location.reload()}
            className="mt-2 text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full"
        >
            Retry
        </button>
    </div>
)}
```

**Verification:**
- [ ] Order preview appears when items are added
- [ ] Items list scrolls if many items
- [ ] Total updates in real-time
- [ ] Status badge changes color based on state
- [ ] Loading spinner shows while menu loads
- [ ] Error state shows if menu fails to load

---

## 🧪 Testing Plan

### Manual Testing Checklist

| Test Case | Steps | Expected Result |
|-----------|-------|-----------------|
| Menu Load | 1. Enable voiceOrderingMode 2. Check console | Menu data logged with stats |
| Add Item | Say "I want a latte" | Item appears in preview, total updates |
| Add Multiple | Say "Two croissants" | 2x croissant shown with correct total |
| Remove Item | Say "Remove the latte" | Item disappears, total updates |
| Change Qty | Say "Change croissant to 3" | Quantity updates to 3 |
| Clear Order | Say "Start over" | All items cleared |
| Get Summary | Say "What's my order" | Full order read back |
| Confirm | Say "Yes, confirm" | Order placed, order # returned |
| Not Found | Say "I want a pizza" (not on menu) | Error message spoken |
| Sold Out | Order sold-out item | Sold out message spoken |

### API Testing

```bash
# Test Menu API
curl -X GET http://localhost:3000/api/voice/menu \
  -H "Cookie: <session-cookie>"

# Test Place Order API
curl -X POST http://localhost:3000/api/voice/place-order \
  -H "Content-Type: application/json" \
  -H "Cookie: <session-cookie>" \
  -d '{"items":[{"productId":"xxx","quantity":1}]}'
```

---

## 📂 File Changes Summary

| File | Action | Lines Changed (Estimate) |
|------|--------|--------------------------|
| `components/gemini/GeminiLive.tsx` | MODIFY | +350 lines |

### New Code Sections in GeminiLive.tsx

1. **State Variables** (~10 lines)
2. **Menu Fetch useEffect** (~25 lines)
3. **Build Session Config** (~20 lines)
4. **Tool Call Handler** (~30 lines)
5. **handleAddItem** (~60 lines)
6. **handleRemoveItem** (~25 lines)
7. **handleChangeQuantity** (~30 lines)
8. **handleClearOrder** (~15 lines)
9. **handleGetSummary** (~20 lines)
10. **handleConfirmOrder** (~50 lines)
11. **onmessage Tool Call Processing** (~25 lines)
12. **Order Preview UI** (~70 lines)

---

## 🔗 Dependencies & Imports

### Required Imports (Verify in GeminiLive.tsx)

```typescript
// From voice-tools.ts
import { 
    VOICE_TOOL_DECLARATIONS,
    createVoiceOrderingSystemInstruction,
    VoiceOrderState,
    VoiceOrderItem,
    MenuData,
    MenuItem,
    INITIAL_ORDER_STATE,
    findMenuItemByName,
    calculateOrderTotal,
    formatOrderSummary
} from '@/lib/gemini/voice-tools';
```

### Type References

```typescript
// LiveServerMessage may need this type extension
interface ToolCallMessage {
    toolCall?: {
        functionCalls?: Array<{
            name: string;
            id: string;
            args?: Record<string, any>;
        }>;
    };
}
```

---

## ⚠️ Known Considerations

### 1. Type Compatibility
The `LiveServerMessage` type from `@google/genai` may not include `toolCall` property. May need type assertion or interface extension.

### 2. Session Config Timing
Menu must be loaded BEFORE calling `initSession()`. Add check:
```typescript
if (voiceOrderingMode && !menuData) {
    console.warn('[VoiceOrder] Cannot start session - menu not loaded');
    return;
}
```

### 3. Error Boundaries
Wrap tool handlers in try-catch to prevent session crashes.

### 4. State Race Conditions
Use functional updates `setOrderState(prev => ...)` to avoid stale state issues.

---

## 📋 Completion Checklist

- [ ] Task 3B.1: Add Order State to GeminiLive
- [ ] Task 3B.2: Fetch Menu on Voice Ordering Mode Activation
- [ ] Task 3B.3: Inject Menu into Gemini Session Config
- [ ] Task 3B.4: Implement Tool Call Handler Switch
- [ ] Task 3B.5: Implement All 6 Tool Handlers
- [ ] Task 3B.6: Wire Tool Calls in onmessage
- [ ] Task 3B.7: Add Order Preview UI
- [ ] Manual Testing Complete
- [ ] No TypeScript Errors
- [ ] No Console Errors
- [ ] Documentation Updated

---

## 🔜 Next Phase (3C)

After Phase 3B completion:
- Create `lib/gemini/order-session.ts` for state machine
- Add visual fallback after 3 corrections
- Add confirmation attempt tracking
- Add "Back to Voice" flow

---

**Document Version:** 1.0  
**Author:** AI Development Team  
**Last Updated:** 2025-12-18
