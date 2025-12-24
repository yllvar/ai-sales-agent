# Sprint 4: Precision Implementation Plan

**Date:** 2025-12-16  
**Status:** 📋 **READY FOR IMPLEMENTATION**  
**Estimated Duration:** 8-10 working days

---

## 🎯 Executive Summary

This document provides a precision implementation plan for Sprint 4 AI/Voice features. It details exact files to modify, code patterns to follow, and step-by-step instructions for each task.

### Priority Order
1. **Task 4.1: Voice Ordering** (Phases 3B, 3C, 3D) - 5-6 days
2. **Task 4.2: SOP Generator Agent** - 2 days  
3. **Task 4.3: Predictive Inventory Agent** - 2-3 days

---

## 🏗️ Architecture Decision

### Chosen Approach: **Extend GeminiLive with Hybrid Validation**

After analysis, we will:
1. **Keep GeminiLive's direct client-to-Gemini pattern** (proven, working)
2. **Add native function calling to Gemini Live** (supported by API)
3. **Use API endpoints for server-side validation** (security, accuracy)
4. **Implement client-side order state management** (session tracking)

```
┌─────────────────────────────────────────────────────────────────────┐
│                      GeminiLive Component                            │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐  │
│  │ Audio Streaming │  │ Session State   │  │ Order Preview UI    │  │
│  │ (existing)      │  │ (new)           │  │ (new)               │  │
│  └────────┬────────┘  └────────┬────────┘  └─────────────────────┘  │
│           │                    │                                     │
│           ▼                    ▼                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │             Gemini Live API Session                         │    │
│  │  - Native function calling (add_item, remove_item)          │    │
│  │  - Audio STT/TTS                                           │    │
│  │  - Context-aware conversation                              │    │
│  └───────────────────────────────┬─────────────────────────────┘    │
└──────────────────────────────────┼──────────────────────────────────┘
                                   │ Tool calls
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      API Validation Layer                             │
│  ┌────────────────────┐  ┌────────────────────┐  ┌─────────────────┐ │
│  │ /api/voice/menu    │  │ /api/voice/        │  │ /api/voice/     │ │
│  │ GET tenant menu    │  │ validate-order     │  │ place-order     │ │
│  └────────────────────┘  └────────────────────┘  └─────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 📋 Detailed Implementation Plan

### Phase 3B: Menu Integration (3-4 days)

#### Day 1: Core Infrastructure

##### Step 1.1: Create Voice Tools Definition
**New File:** `lib/gemini/voice-tools.ts`

```typescript
/**
 * Voice-Specific Tool Definitions for Gemini Live
 * These are simplified for voice interaction (lower cognitive load)
 */

import { FunctionDeclaration } from '@google/genai';

export interface VoiceOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  modifiers?: string[];
}

export interface VoiceOrderState {
  items: VoiceOrderItem[];
  status: 'LISTENING' | 'CONFIRMING' | 'CORRECTING' | 'FINALIZED';
  totalAmount: number;
  confirmationAttempts: number;
}

export const VOICE_TOOL_DEFINITIONS: FunctionDeclaration[] = [
  {
    name: 'add_item_to_order',
    description: 'Add a menu item to the current order',
    parameters: {
      type: 'OBJECT',
      properties: {
        itemName: {
          type: 'STRING',
          description: 'Name of the item (will be fuzzy matched)'
        },
        quantity: {
          type: 'INTEGER',
          description: 'Number of items to add (default 1)'
        },
        modifiers: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Special requests like "no onion", "extra sauce"'
        }
      },
      required: ['itemName']
    }
  },
  {
    name: 'remove_item_from_order',
    description: 'Remove an item from the current order',
    parameters: {
      type: 'OBJECT',
      properties: {
        itemName: { type: 'STRING', description: 'Name of item to remove' }
      },
      required: ['itemName']
    }
  },
  {
    name: 'change_quantity',
    description: 'Change the quantity of an existing item in the order',
    parameters: {
      type: 'OBJECT',
      properties: {
        itemName: { type: 'STRING', description: 'Item to modify' },
        newQuantity: { type: 'INTEGER', description: 'New quantity' }
      },
      required: ['itemName', 'newQuantity']
    }
  },
  {
    name: 'clear_order',
    description: 'Remove all items and start fresh',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'confirm_order',
    description: 'Finalize and place the order',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'get_order_summary',
    description: 'Get current order items and total',
    parameters: { type: 'OBJECT', properties: {} }
  }
];

export function createVoiceOrderingSystemInstruction(
  tenantName: string,
  menuItems: { name: string; price: number; available: boolean }[]
): string {
  const availableItems = menuItems
    .filter(item => item.available)
    .map(item => `- ${item.name}: RM${item.price.toFixed(2)}`)
    .join('\n');

  return `You are a voice ordering assistant for ${tenantName}.

## Available Menu Items
${availableItems}

## Ordering Guidelines
1. Listen for item names and quantities
2. Use add_item_to_order for each item mentioned
3. After each addition, summarize what you added and ask "Anything else?"
4. If customer says "that's all" or similar, use get_order_summary and ask for confirmation
5. If customer says "yes" or "confirm", use confirm_order
6. For corrections, use remove_item_from_order or change_quantity

## Voice Style
- Keep responses brief (under 15 words when possible)
- Be friendly but efficient
- Always confirm item names and quantities
- If unsure, ask for clarification

## Example Flow
Customer: "I want a latte"
You: [add_item_to_order] "One latte, got it! Anything else?"
Customer: "Add a croissant"
You: [add_item_to_order] "One croissant added. Anything else?"
Customer: "That's all"
You: [get_order_summary] "So that's one latte and one croissant, RM20 total. Confirm?"
Customer: "Yes"
You: [confirm_order] "Order confirmed! Your number is 42."
`;
}
```

##### Step 1.2: Create Menu API Endpoint
**New File:** `app/api/voice/menu/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { tenantId } = session.user as any;
    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant' }, { status: 400 });
    }

    // Get tenant info
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true }
    });

    // Get available products with stock
    const products = await db.productStock.findMany({
      where: {
        tenantId,
        stock: { gt: 0 }
      },
      include: {
        Product: { select: { sellprice: true } },
        category: { select: { name: true } }
      },
      take: 50 // Limit for voice interaction
    });

    const menuItems = products.map(p => ({
      id: p.id,
      name: p.name,
      price: p.Product[0]?.sellprice ?? 0,
      category: p.category?.name || 'Uncategorized',
      available: p.stock > 0,
      stock: p.stock
    }));

    return NextResponse.json({
      tenantName: tenant?.name || 'Store',
      items: menuItems
    });
  } catch (error) {
    console.error('Menu fetch error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
```

#### Day 2: Extend GeminiLive Component

##### Step 2.1: Add Tool Handling to GeminiLive
**Modify:** `components/gemini/GeminiLive.tsx`

Key changes:
1. Add `tools` array to session config
2. Handle `toolCall` in `onmessage`
3. Add order state management
4. Add order preview UI

```typescript
// Add imports
import { VOICE_TOOL_DEFINITIONS, VoiceOrderState, VoiceOrderItem, createVoiceOrderingSystemInstruction } from '@/lib/gemini/voice-tools';

// Add state
const [orderState, setOrderState] = useState<VoiceOrderState>({
  items: [],
  status: 'LISTENING',
  totalAmount: 0,
  confirmationAttempts: 0
});
const [menuData, setMenuData] = useState<any>(null);
const [isVoiceOrderingMode, setIsVoiceOrderingMode] = useState(false);

// Fetch menu on mount (only in ordering mode)
useEffect(() => {
  if (isVoiceOrderingMode) {
    fetch('/api/voice/menu')
      .then(res => res.json())
      .then(data => setMenuData(data))
      .catch(err => console.error('Menu fetch failed:', err));
  }
}, [isVoiceOrderingMode]);

// Update initSession to include tools
const initSession = async () => {
  // ... existing code ...
  
  const config = isVoiceOrderingMode && menuData
    ? {
        ...getGeminiLiveConfig(),
        systemInstruction: createVoiceOrderingSystemInstruction(
          menuData.tenantName,
          menuData.items
        ),
        tools: [{ functionDeclarations: VOICE_TOOL_DEFINITIONS }]
      }
    : getGeminiLiveConfig();
  
  sessionRef.current = await clientRef.current.live.connect({
    model: GEMINI_LIVE_CONFIG.model,
    callbacks: {
      // ... existing callbacks ...
      onmessage: async (message: LiveServerMessage) => {
        // Handle tool calls
        if (message.toolCall) {
          const result = await handleToolCall(message.toolCall);
          sessionRef.current?.sendToolResponse({
            functionResponses: [{
              name: message.toolCall.name,
              response: result
            }]
          });
        }
        // ... existing audio handling ...
      }
    },
    config
  });
};

// Tool call handler
const handleToolCall = async (toolCall: any) => {
  const { name, args } = toolCall;
  
  switch (name) {
    case 'add_item_to_order':
      return handleAddItem(args.itemName, args.quantity || 1, args.modifiers);
    case 'remove_item_from_order':
      return handleRemoveItem(args.itemName);
    case 'change_quantity':
      return handleChangeQuantity(args.itemName, args.newQuantity);
    case 'clear_order':
      return handleClearOrder();
    case 'confirm_order':
      return handleConfirmOrder();
    case 'get_order_summary':
      return handleGetSummary();
    default:
      return { error: 'Unknown tool' };
  }
};
```

#### Day 3: Tool Handlers and Order State

##### Step 3.1: Implement Tool Handler Functions
**Continue in:** `components/gemini/GeminiLive.tsx`

```typescript
const handleAddItem = async (itemName: string, quantity: number, modifiers?: string[]) => {
  if (!menuData) return { error: 'Menu not loaded' };
  
  // Fuzzy match item name
  const item = menuData.items.find((i: any) => 
    i.name.toLowerCase().includes(itemName.toLowerCase()) ||
    itemName.toLowerCase().includes(i.name.toLowerCase())
  );
  
  if (!item) {
    return { 
      success: false, 
      message: `Item "${itemName}" not found. Please try again.` 
    };
  }
  
  if (!item.available) {
    return { 
      success: false, 
      message: `Sorry, ${item.name} is currently sold out.` 
    };
  }
  
  const newItem: VoiceOrderItem = {
    productId: item.id,
    productName: item.name,
    quantity,
    unitPrice: item.price,
    modifiers
  };
  
  setOrderState(prev => {
    const existingIndex = prev.items.findIndex(i => i.productId === item.id);
    let newItems;
    
    if (existingIndex >= 0) {
      newItems = [...prev.items];
      newItems[existingIndex].quantity += quantity;
    } else {
      newItems = [...prev.items, newItem];
    }
    
    const total = newItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0);
    
    return { ...prev, items: newItems, totalAmount: total };
  });
  
  return {
    success: true,
    message: `Added ${quantity} ${item.name} for RM${(quantity * item.price).toFixed(2)}`,
    currentTotal: orderState.totalAmount + (quantity * item.price)
  };
};

const handleRemoveItem = async (itemName: string) => {
  const item = orderState.items.find(i => 
    i.productName.toLowerCase().includes(itemName.toLowerCase())
  );
  
  if (!item) {
    return { success: false, message: `${itemName} is not in your order.` };
  }
  
  setOrderState(prev => {
    const newItems = prev.items.filter(i => i.productId !== item.productId);
    const total = newItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0);
    return { ...prev, items: newItems, totalAmount: total };
  });
  
  return { success: true, message: `Removed ${item.productName} from order.` };
};

const handleChangeQuantity = async (itemName: string, newQuantity: number) => {
  const itemIndex = orderState.items.findIndex(i => 
    i.productName.toLowerCase().includes(itemName.toLowerCase())
  );
  
  if (itemIndex === -1) {
    return { success: false, message: `${itemName} is not in your order.` };
  }
  
  if (newQuantity <= 0) {
    return handleRemoveItem(itemName);
  }
  
  setOrderState(prev => {
    const newItems = [...prev.items];
    newItems[itemIndex].quantity = newQuantity;
    const total = newItems.reduce((sum, i) => sum + (i.quantity * i.unitPrice), 0);
    return { ...prev, items: newItems, totalAmount: total };
  });
  
  return { 
    success: true, 
    message: `Changed ${orderState.items[itemIndex].productName} to quantity ${newQuantity}.` 
  };
};

const handleClearOrder = async () => {
  setOrderState({
    items: [],
    status: 'LISTENING',
    totalAmount: 0,
    confirmationAttempts: 0
  });
  return { success: true, message: 'Order cleared. Starting fresh.' };
};

const handleGetSummary = async () => {
  if (orderState.items.length === 0) {
    return { message: 'Your order is empty.' };
  }
  
  const itemList = orderState.items
    .map(i => `${i.quantity}x ${i.productName} (RM${(i.quantity * i.unitPrice).toFixed(2)})`)
    .join(', ');
  
  setOrderState(prev => ({ ...prev, status: 'CONFIRMING' }));
  
  return {
    items: orderState.items,
    totalAmount: orderState.totalAmount,
    summary: `Your order: ${itemList}. Total: RM${orderState.totalAmount.toFixed(2)}`
  };
};

const handleConfirmOrder = async () => {
  if (orderState.items.length === 0) {
    return { success: false, message: 'Cannot confirm an empty order.' };
  }
  
  try {
    // Call API to place order
    const response = await fetch('/api/voice/place-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: orderState.items.map(i => ({
          productId: i.productId,
          quantity: i.quantity,
          modifiers: i.modifiers
        }))
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      return { success: false, message: error.message || 'Failed to place order' };
    }
    
    const result = await response.json();
    
    // Reset order state
    setOrderState({
      items: [],
      status: 'FINALIZED',
      totalAmount: 0,
      confirmationAttempts: 0
    });
    
    return {
      success: true,
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      message: `Order confirmed! Your order number is ${result.orderNumber}.`
    };
  } catch (error) {
    return { success: false, message: 'Network error. Please try again.' };
  }
};
```

#### Day 4: Order Placement API and UI

##### Step 4.1: Create Place Order API
**New File:** `app/api/voice/place-order/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { tenantId, id: userId } = session.user as any;
    const { items } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items provided' }, { status: 400 });
    }

    // Validate items and calculate total
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await db.productStock.findFirst({
        where: { id: item.productId, tenantId },
        include: { Product: true }
      });

      if (!product) {
        return NextResponse.json({ 
          error: `Product not found: ${item.productId}` 
        }, { status: 400 });
      }

      if (product.stock < item.quantity) {
        return NextResponse.json({ 
          error: `Insufficient stock for ${product.name}` 
        }, { status: 400 });
      }

      const price = product.Product[0]?.sellprice ?? 0;
      totalAmount += price * item.quantity;
      orderItems.push({
        productId: product.id,
        quantity: item.quantity
      });
    }

    // Create transaction
    const transaction = await db.transaction.create({
      data: {
        tenantId,
        totalAmount,
        status: 'PENDING',
        isPaid: false,
        userId,
        products: {
          create: orderItems.map(i => ({
            quantity: i.quantity,
            productId: i.productId
          }))
        }
      }
    });

    // Decrement stock
    for (const item of orderItems) {
      await db.productStock.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } }
      });
    }

    // Generate order number (last 4 of ID)
    const orderNumber = transaction.id.slice(-4).toUpperCase();

    return NextResponse.json({
      success: true,
      orderId: transaction.id,
      orderNumber,
      totalAmount
    });
  } catch (error) {
    console.error('Place order error:', error);
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}
```

##### Step 4.2: Add Order Preview UI to GeminiLive
**Modify:** `components/gemini/GeminiLive.tsx`

Add order preview overlay:

```tsx
{/* Order Preview - Floating Panel */}
{isVoiceOrderingMode && orderState.items.length > 0 && (
  <div className="absolute top-4 right-4 w-72 bg-black/80 backdrop-blur-xl rounded-2xl p-4 text-white z-30 border border-white/10 shadow-2xl">
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-semibold text-sm">Current Order</h3>
      <span className={`text-xs px-2 py-0.5 rounded-full ${
        orderState.status === 'CONFIRMING' ? 'bg-yellow-500/20 text-yellow-400' :
        orderState.status === 'FINALIZED' ? 'bg-green-500/20 text-green-400' :
        'bg-blue-500/20 text-blue-400'
      }`}>
        {orderState.status}
      </span>
    </div>
    
    <div className="space-y-2 mb-3 max-h-40 overflow-y-auto">
      {orderState.items.map((item, i) => (
        <div key={i} className="flex justify-between text-sm">
          <span>{item.quantity}x {item.productName}</span>
          <span className="text-white/60">
            RM{(item.quantity * item.unitPrice).toFixed(2)}
          </span>
        </div>
      ))}
    </div>
    
    <div className="pt-3 border-t border-white/10 flex justify-between font-semibold">
      <span>Total</span>
      <span className="text-green-400">RM{orderState.totalAmount.toFixed(2)}</span>
    </div>
  </div>
)}
```

---

### Phase 3C: Conversation State (2 days)

#### Day 5: State Machine Implementation

##### Step 5.1: Create Order Session Manager
**New File:** `lib/gemini/order-session.ts`

```typescript
export type OrderSessionState = 
  | 'IDLE'
  | 'LISTENING'
  | 'CONFIRMING'
  | 'CORRECTING'
  | 'FINALIZED'
  | 'CANCELLED';

export interface OrderSessionConfig {
  maxCorrectionAttempts: number;
  confirmationMode: 'auto' | 'explicit' | 'visual';
  onVisualFallback?: () => void;
}

export class VoiceOrderSessionManager {
  private state: OrderSessionState = 'IDLE';
  private correctionAttempts = 0;
  private config: OrderSessionConfig;

  constructor(config: Partial<OrderSessionConfig> = {}) {
    this.config = {
      maxCorrectionAttempts: config.maxCorrectionAttempts ?? 3,
      confirmationMode: config.confirmationMode ?? 'explicit',
      onVisualFallback: config.onVisualFallback
    };
  }

  getState(): OrderSessionState {
    return this.state;
  }

  startSession(): void {
    this.state = 'LISTENING';
    this.correctionAttempts = 0;
  }

  onItemAdded(): void {
    this.state = 'LISTENING';
  }

  onReadyToConfirm(): void {
    this.state = 'CONFIRMING';
  }

  onConfirmed(): void {
    this.state = 'FINALIZED';
  }

  onCorrectionRequested(): boolean {
    this.correctionAttempts++;
    
    if (this.correctionAttempts >= this.config.maxCorrectionAttempts) {
      // Trigger visual fallback
      this.config.onVisualFallback?.();
      return false; // Indicates fallback triggered
    }
    
    this.state = 'CORRECTING';
    return true;
  }

  onCorrectionComplete(): void {
    this.state = 'CONFIRMING';
  }

  onCancel(): void {
    this.state = 'CANCELLED';
  }

  reset(): void {
    this.state = 'IDLE';
    this.correctionAttempts = 0;
  }
}
```

##### Step 5.2: Add Visual Fallback UI
**Modify:** `components/gemini/GeminiLive.tsx`

```tsx
const [showVisualEditor, setShowVisualEditor] = useState(false);

// Visual Fallback Modal
{showVisualEditor && (
  <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
    <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Edit Your Order</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Having trouble with voice? Edit your order manually below.
      </p>
      
      <div className="space-y-3 mb-6">
        {orderState.items.map((item, i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <span className="font-medium">{item.productName}</span>
            <div className="flex items-center gap-2">
              <button
                className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700"
                onClick={() => handleChangeQuantity(item.productName, item.quantity - 1)}
              >-</button>
              <span className="w-8 text-center">{item.quantity}</span>
              <button
                className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700"
                onClick={() => handleChangeQuantity(item.productName, item.quantity + 1)}
              >+</button>
              <button
                className="ml-2 text-red-500 text-sm"
                onClick={() => handleRemoveItem(item.productName)}
              >Remove</button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setShowVisualEditor(false)} className="flex-1">
          Back to Voice
        </Button>
        <Button onClick={() => { handleConfirmOrder(); setShowVisualEditor(false); }} className="flex-1">
          Confirm Order
        </Button>
      </div>
    </div>
  </div>
)}
```

---

### Phase 3D: Polish & Optimization (1-2 days)

#### Day 6: Voice Profiles & Error Handling

##### Step 6.1: Add Tenant Voice Profile Support
**Modify:** `lib/gemini/agent-config.ts`

```typescript
export type VoiceProfile = 'professional' | 'friendly' | 'efficient';

export interface TenantVoiceConfig {
  profile: VoiceProfile;
  speakingSpeed: number; // 0.8 - 1.2
  language: string;
}

export const VOICE_PROFILES: Record<VoiceProfile, { 
  voiceName: string; 
  speakingRate: number;
  pitch: number;
}> = {
  professional: { voiceName: 'Enceladus', speakingRate: 1.0, pitch: 0 },
  friendly: { voiceName: 'Puck', speakingRate: 1.05, pitch: 1 },
  efficient: { voiceName: 'Charon', speakingRate: 1.15, pitch: 0 }
};

export function getGeminiLiveConfigWithProfile(profile: VoiceProfile = 'professional') {
  const voiceConfig = VOICE_PROFILES[profile];
  
  return {
    responseModalities: [Modality.AUDIO],
    systemInstruction: GEMINI_LIVE_CONFIG.systemInstruction,
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName: voiceConfig.voiceName,
        },
      },
      languageCode: 'en-US',
    },
  };
}
```

##### Step 6.2: Add Error Recovery
**Modify:** `components/gemini/GeminiLive.tsx`

```typescript
// Error recovery state
const [connectionRetries, setConnectionRetries] = useState(0);
const maxRetries = 3;

// Enhanced error handling in initSession
try {
  // ... session init
} catch (e: any) {
  console.error(e);
  setError(e.message);
  
  // Auto-retry with exponential backoff
  if (connectionRetries < maxRetries) {
    const delay = Math.pow(2, connectionRetries) * 1000;
    setTimeout(() => {
      setConnectionRetries(prev => prev + 1);
      initSession();
    }, delay);
  }
}
```

---

### Task 4.2: SOP Generator Agent (2 days)

#### Day 7: SOP Tools Implementation

##### Step 7.1: Create SOP Tools
**New File:** `lib/ai/tools/sop.ts`

```typescript
import { z } from 'zod';
import { tool } from 'ai';
import { db } from '@/lib/db';

export const sopTools = {
  generateSOP: tool({
    description: 'Generate a Standard Operating Procedure document',
    inputSchema: z.object({
      title: z.string().describe('Title of the SOP'),
      category: z.enum(['opening', 'closing', 'cleaning', 'safety', 'customer_service', 'inventory']),
      steps: z.array(z.object({
        step: z.number(),
        action: z.string(),
        notes: z.string().optional(),
        responsible: z.string().optional()
      })).optional()
    }),
    execute: async (args, context) => {
      const { title, category, steps } = args;
      const { tenantId } = context.toolContext;
      
      // If steps provided, format them; otherwise AI will generate
      if (steps && steps.length > 0) {
        const formattedSteps = steps
          .map(s => `${s.step}. ${s.action}${s.notes ? ` (${s.notes})` : ''}`)
          .join('\n');
        
        return {
          title,
          category,
          steps: formattedSteps,
          message: `SOP "${title}" generated with ${steps.length} steps.`
        };
      }
      
      return {
        title,
        category,
        requestGeneration: true,
        message: `Please generate steps for SOP: "${title}" in category: ${category}`
      };
    }
  }),
  
  getSOPTemplates: tool({
    description: 'Get list of available SOP templates',
    inputSchema: z.object({
      category: z.string().optional()
    }),
    execute: async (args) => {
      const templates = [
        { id: 'daily_opening', name: 'Daily Store Opening', category: 'opening' },
        { id: 'daily_closing', name: 'Daily Store Closing', category: 'closing' },
        { id: 'coffee_machine', name: 'Coffee Machine Cleaning', category: 'cleaning' },
        { id: 'food_safety', name: 'Food Safety Checklist', category: 'safety' },
        { id: 'customer_complaint', name: 'Customer Complaint Handling', category: 'customer_service' },
        { id: 'stock_count', name: 'Weekly Stock Count', category: 'inventory' }
      ];
      
      if (args.category) {
        return templates.filter(t => t.category === args.category);
      }
      return templates;
    }
  })
};
```

##### Step 7.2: Update Agent Config
**Modify:** `lib/ai/config.ts`

```typescript
// Add to AGENT_CONFIG
SOP_GENERATOR: {
  model: 'flash',
  systemPreamble: `You are an Operations Manager specialized in creating clear, actionable Standard Operating Procedures.

## Your Capabilities
1. Create step-by-step SOPs for retail and F&B operations
2. Use the generateSOP tool to format procedures
3. Reference templates when helpful

## SOP Format Guidelines
- Start each SOP with a clear objective
- Number steps sequentially
- Include safety notes where relevant
- Specify responsible roles
- Add time estimates when applicable

## Response Style
- Be thorough but concise
- Use action verbs (Open, Check, Clean, Record)
- Include verification steps (Confirm, Verify, Ensure)

When creating an SOP:
1. Ask clarifying questions if needed
2. Generate comprehensive steps
3. Format using the generateSOP tool`,
  allowedTools: ['generateSOP', 'getSOPTemplates', 'getStaffList']
}
```

---

### Task 4.3: Predictive Inventory Agent (2-3 days)

#### Day 8-9: Prediction Tools

##### Step 8.1: Create Prediction Tools
**New File:** `lib/ai/tools/prediction.ts`

```typescript
import { z } from 'zod';
import { tool } from 'ai';
import { db } from '@/lib/db';

export const predictionTools = {
  predictDemand: tool({
    description: 'Predict demand for a product over the next N days',
    inputSchema: z.object({
      productName: z.string().describe('Product to forecast'),
      days: z.number().default(7).describe('Days to forecast'),
    }),
    execute: async (args, context) => {
      const { productName, days } = args;
      const { tenantId } = context.toolContext;
      
      // Get historical sales for this product
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const product = await db.productStock.findFirst({
        where: {
          tenantId,
          name: { contains: productName, mode: 'insensitive' }
        }
      });
      
      if (!product) {
        return { error: `Product "${productName}" not found` };
      }
      
      const sales = await db.onSaleProduct.findMany({
        where: {
          product: { productId: product.id },
          transaction: {
            tenantId,
            isPaid: true,
            createdAt: { gte: thirtyDaysAgo }
          }
        },
        include: {
          transaction: { select: { createdAt: true } }
        }
      });
      
      // Calculate daily average
      const totalQty = sales.reduce((sum, s) => sum + s.quantity, 0);
      const dailyAverage = totalQty / 30;
      
      // Simple linear prediction (can be enhanced with ML later)
      const predictedDemand = Math.ceil(dailyAverage * days);
      
      // Check current stock
      const currentStock = product.stock;
      const willRunOut = currentStock < predictedDemand;
      const daysUntilStockout = dailyAverage > 0 
        ? Math.floor(currentStock / dailyAverage) 
        : Infinity;
      
      return {
        product: product.name,
        currentStock,
        dailyAverage: dailyAverage.toFixed(1),
        predictedDemand,
        daysForecasted: days,
        willRunOut,
        daysUntilStockout: daysUntilStockout === Infinity ? 'N/A' : daysUntilStockout,
        recommendation: willRunOut 
          ? `Restock soon! Expected to run out in ${daysUntilStockout} days.`
          : `Stock is sufficient for the next ${days} days.`
      };
    }
  }),
  
  getReorderSuggestions: tool({
    description: 'Get list of products that need to be reordered soon',
    inputSchema: z.object({
      threshold: z.number().default(7).describe('Days of stock to maintain')
    }),
    execute: async (args, context) => {
      const { threshold } = args;
      const { tenantId } = context.toolContext;
      
      // Get all products with low stock
      const products = await db.productStock.findMany({
        where: { tenantId },
        include: {
          Product: { select: { sellprice: true } }
        }
      });
      
      const suggestions = [];
      
      for (const product of products) {
        // Simplified: If stock < threshold, suggest reorder
        // In production, this would use actual sales velocity
        if (product.stock <= threshold) {
          suggestions.push({
            name: product.name,
            currentStock: product.stock,
            suggestedOrder: Math.max(10, threshold * 3), // Order 3 weeks worth
            urgency: product.stock <= 0 ? 'CRITICAL' : product.stock <= 3 ? 'HIGH' : 'MEDIUM'
          });
        }
      }
      
      return {
        suggestions: suggestions.sort((a, b) => {
          const urgencyOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2 };
          return urgencyOrder[a.urgency as keyof typeof urgencyOrder] - 
                 urgencyOrder[b.urgency as keyof typeof urgencyOrder];
        }),
        totalItems: suggestions.length,
        criticalCount: suggestions.filter(s => s.urgency === 'CRITICAL').length
      };
    }
  })
};
```

##### Step 8.2: Update Agent Config
**Modify:** `lib/ai/config.ts`

```typescript
INVENTORY_FORECAST: {
  model: 'pro',
  systemPreamble: `You are an Inventory Analyst specialized in demand forecasting and stock optimization.

## Your Capabilities
1. Predict future demand based on historical sales
2. Identify products that need reordering
3. Analyze seasonal trends
4. Provide restock recommendations

## Analysis Guidelines
- Always consider recent sales trends
- Factor in day-of-week patterns
- Provide confidence levels for predictions
- Include actionable recommendations

## Response Format
- Present data clearly with numbers
- Highlight urgent items
- Suggest specific reorder quantities
- Mention potential risks (stockouts, overstock)`,
  allowedTools: ['predictDemand', 'getReorderSuggestions', 'getInventoryLevel', 'getHistoricalSales', 'getWeatherForecast']
}
```

##### Step 8.3: Register New Tools
**Modify:** `lib/ai/agent-factory.ts`

```typescript
import { predictionTools } from './tools/prediction';
import { sopTools } from './tools/sop';

// In getWhitelistedTools function:
const allTools = { 
  ...salesTools, 
  ...inventoryTools, 
  ...staffTools, 
  ...orderingTools, 
  ...weatherTools,
  ...predictionTools,  // Add prediction tools
  ...sopTools          // Add SOP tools
};
```

---

## 📊 Testing Checklist

### Voice Ordering Tests
- [ ] Menu loads correctly from API
- [ ] Item addition works with fuzzy matching
- [ ] Quantity changes work
- [ ] Order removal works
- [ ] Order confirmation places real order
- [ ] Visual fallback triggers after 3 corrections
- [ ] Order preview UI updates in real-time

### SOP Generator Tests
- [ ] Chat interface works for SOP_GENERATOR agent
- [ ] generateSOP tool formats correctly
- [ ] Templates list loads
- [ ] Export functionality works

### Predictive Inventory Tests
- [ ] predictDemand returns sensible data
- [ ] getReorderSuggestions identifies low stock
- [ ] Weather integration works (if data available)

---

## 📝 Files Summary

### New Files (11 total)
| File | Purpose |
|------|---------|
| `lib/gemini/voice-tools.ts` | Voice tool definitions and system prompt |
| `lib/gemini/order-session.ts` | Session state machine |
| `app/api/voice/menu/route.ts` | Get tenant menu |
| `app/api/voice/place-order/route.ts` | Place voice order |
| `lib/ai/tools/prediction.ts` | Demand prediction tools |
| `lib/ai/tools/sop.ts` | SOP generation tools |

### Modified Files (4 total)
| File | Changes |
|------|---------|
| `components/gemini/GeminiLive.tsx` | Add tool handling, order state, preview UI |
| `lib/gemini/agent-config.ts` | Add voice profiles |
| `lib/ai/config.ts` | Update agent configurations |
| `lib/ai/agent-factory.ts` | Register new tools |

---

**Document Version:** 1.0  
**Created:** 2025-12-16  
**Status:** Ready for Implementation ✅
