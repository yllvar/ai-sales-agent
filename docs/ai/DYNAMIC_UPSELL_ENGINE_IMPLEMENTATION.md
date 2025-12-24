# Dynamic Upsell Engine - Implementation Plan

**Version:** 1.0  
**Created:** 2025-12-18  
**Status:** 📋 **PLANNING**  
**Estimated Effort:** 3-4 weeks

---

## 🎯 Overview

The Dynamic Upsell Engine is an AI-powered recommendation system that suggests contextually relevant add-ons, upgrades, and complementary items during the checkout process to increase Average Order Value (AOV) while maintaining a positive customer experience.

### Business Goals
| Metric | Target |
|--------|--------|
| **AOV Increase** | +15-20% |
| **Upsell Acceptance Rate** | 25-35% |
| **Revenue/Transaction** | +RM4-7 |
| **Customer Satisfaction** | Maintain 4.5+ rating |

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        POS TERMINAL                              │
│  ┌─────────────┐    ┌──────────────┐    ┌─────────────────────┐ │
│  │  Cart Items │ -> │ Upsell Modal │ -> │ Customer Display    │ │
│  └─────────────┘    └──────────────┘    └─────────────────────┘ │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    API LAYER (/api/upsell)                       │
│  ┌──────────────┐  ┌────────────────┐  ┌─────────────────────┐  │
│  │ /recommend   │  │ /track         │  │ /analytics          │  │
│  │ POST         │  │ POST           │  │ GET                 │  │
│  └──────────────┘  └────────────────┘  └─────────────────────┘  │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                  RECOMMENDATION ENGINE                           │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    AI Analysis Layer                        │ │
│  │  • Cart Context    • Customer Profile   • Time/Weather     │ │
│  │  • Product Data    • Margin Optimization • Config Settings │ │
│  └────────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                   Strategy Modules                          │ │
│  │  [Complementary] [Premium] [Bundle] [Trending] [Personal]  │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                      DATA LAYER                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ Products     │  │ Customers    │  │ UpsellInteractions     │ │
│  │ ProductPairs │  │ OrderHistory │  │ UpsellAnalytics        │ │
│  └──────────────┘  └──────────────┘  └────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

---

## � Implementation Flows (Precision Engineering)

### Flow 1: Cart-to-Recommendation Pipeline

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    CART-TO-RECOMMENDATION FLOW                          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────┐    ┌──────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │ ADD TO  │───>│ CART UPDATED │───>│ DEBOUNCE     │───>│ TRIGGER   │  │
│  │ CART    │    │ EVENT        │    │ (500ms)      │    │ RECOMMEND │  │
│  └─────────┘    └──────────────┘    └──────────────┘    └─────┬─────┘  │
│                                                               │         │
│                        ┌──────────────────────────────────────┘         │
│                        ▼                                                │
│              ┌─────────────────────┐                                    │
│              │   RECOMMENDATION    │                                    │
│              │      ENGINE         │                                    │
│              └──────────┬──────────┘                                    │
│                         │                                               │
│         ┌───────────────┼───────────────┐                              │
│         ▼               ▼               ▼                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                       │
│  │ RULE-BASED  │ │ AI-SCORED   │ │ PERSONALIZE │                       │
│  │ MATCHES     │ │ RANKING     │ │ FILTER      │                       │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘                       │
│         │               │               │                              │
│         └───────────────┴───────────────┘                              │
│                         │                                               │
│                         ▼                                               │
│              ┌─────────────────────┐                                    │
│              │  TOP 3 SUGGESTIONS  │                                    │
│              │  (Sorted by Score)  │                                    │
│              └──────────┬──────────┘                                    │
│                         │                                               │
│                         ▼                                               │
│              ┌─────────────────────┐                                    │
│              │   DISPLAY MODAL     │                                    │
│              │   (If score > 50)   │                                    │
│              └─────────────────────┘                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

**Integration Hook Points:**

| Hook | Location | Purpose |
|------|----------|---------|
| `onCartUpdate` | `CartContext.tsx` | Trigger recommendation fetch |
| `useUpsellRecommendations` | Custom hook | Manage recommendation state |
| `UpsellModal.onShow` | Component mount | Track "SHOWN" event |
| `CheckoutDialog.beforePayment` | Payment flow | Final upsell opportunity |

---

### Flow 2: Recommendation Decision Tree

```
                        ┌─────────────────────┐
                        │   CART ITEM ADDED   │
                        └──────────┬──────────┘
                                   │
                        ┌──────────▼──────────┐
                        │ Agent Enabled?      │
                        └──────────┬──────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                   NO                            YES
                    │                             │
                    ▼                             ▼
              ┌─────────┐              ┌─────────────────────┐
              │ SKIP    │              │ Has Matching Rules? │
              └─────────┘              └──────────┬──────────┘
                                                  │
                                   ┌──────────────┴──────────────┐
                                   │                             │
                                  NO                            YES
                                   │                             │
                                   ▼                             ▼
                            ┌─────────────┐          ┌─────────────────────┐
                            │ Use Trending│          │ Apply Config Filters│
                            │ Fallback    │          └──────────┬──────────┘
                            └─────────────┘                     │
                                                                ▼
                                                 ┌──────────────────────────┐
                                                 │ Filter: Time Restriction │
                                                 │ (breakfast/lunch/dinner) │
                                                 └──────────────┬───────────┘
                                                                │
                                                                ▼
                                                 ┌──────────────────────────┐
                                                 │ Filter: Cart Value Range │
                                                 │ (min/max conditions)     │
                                                 └──────────────┬───────────┘
                                                                │
                                                                ▼
                                                 ┌──────────────────────────┐
                                                 │ Filter: Already In Cart  │
                                                 │ (exclude duplicates)     │
                                                 └──────────────┬───────────┘
                                                                │
                                                                ▼
                                                 ┌──────────────────────────┐
                                                 │ Filter: Recently Declined│
                                                 │ (cooldown 24h)           │
                                                 └──────────────┬───────────┘
                                                                │
                                                                ▼
                                                 ┌──────────────────────────┐
                                                 │    SCORE & RANK TOP 3    │
                                                 └──────────────────────────┘
```

---

### Flow 3: User Interaction State Machine

```
                              ┌─────────────────┐
                              │   IDLE STATE    │
                              │ (No suggestions)│
                              └────────┬────────┘
                                       │
                              Cart meets threshold
                                       │
                                       ▼
                         ┌─────────────────────────┐
                         │    FETCHING STATE      │
                         │ (Loading recommendations)│
                         └────────────┬───────────┘
                                      │
                         ┌────────────┴────────────┐
                         │                         │
                    No results               Has results
                         │                         │
                         ▼                         ▼
                   ┌──────────┐         ┌─────────────────────┐
                   │  IDLE    │         │   SHOWING STATE     │
                   └──────────┘         │ (Modal displayed)   │
                                        └──────────┬──────────┘
                                                   │
                    ┌──────────────────────────────┼──────────────────────────────┐
                    │                              │                              │
               User clicks                   Timer expires                User dismisses
               "Add to Cart"                 (30 seconds)                (clicks outside)
                    │                              │                              │
                    ▼                              ▼                              ▼
           ┌───────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
           │  ACCEPTED STATE   │     │    EXPIRED STATE     │     │   DISMISSED STATE    │
           │  • Add item       │     │    • Track timeout   │     │   • Track dismiss    │
           │  • Track accept   │     │    • Reset to IDLE   │     │   • Show toast       │
           │  • Update cart    │     └──────────────────────┘     └──────────────────────┘
           │  • Show toast     │
           └─────────┬─────────┘
                     │
                     ▼
           ┌───────────────────┐
           │  SHOW NEXT?       │──NO──▶ IDLE
           │  (More suggestions)│
           └─────────┬─────────┘
                     │
                    YES
                     │
                     ▼
           ┌───────────────────┐
           │  SHOWING STATE    │
           │  (Next suggestion)│
           └───────────────────┘
```

---

### Flow 4: POS Checkout Integration Points

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         POS CHECKOUT FLOW                                    │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   [1] PRODUCT SCAN/SELECT                                                    │
│         │                                                                    │
│         ▼                                                                    │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │ HOOK: afterAddToCart()                                               │   │
│   │ • Trigger recommendation fetch (debounced)                           │   │
│   │ • Check if upsell modal should appear                                │   │
│   └──────────────────────────────────────────────────────────────────────┘   │
│         │                                                                    │
│         ▼                                                                    │
│   [2] CART UPDATED (items visible)                                           │
│         │                                                                    │
│         ├──────────────────────────────────────────────┐                    │
│         │                                              │                    │
│         ▼                                              ▼                    │
│   ┌─────────────────┐                     ┌─────────────────────────┐       │
│   │ Inline Upsell   │ ◀────OR────▶        │ Modal Upsell           │       │
│   │ (Subtle banner) │                     │ (Full overlay)         │       │
│   │ Config: subtle  │                     │ Config: aggressive     │       │
│   └─────────────────┘                     └─────────────────────────┘       │
│         │                                              │                    │
│         └──────────────────────────────────────────────┘                    │
│                              │                                               │
│                              ▼                                               │
│   [3] USER CONTINUES SHOPPING OR PROCEEDS TO CHECKOUT                        │
│         │                                                                    │
│         ▼                                                                    │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │ HOOK: beforeCheckout()                                               │   │
│   │ • Final upsell opportunity (if enabled)                              │   │
│   │ • Show "Complete your order" suggestions                             │   │
│   └──────────────────────────────────────────────────────────────────────┘   │
│         │                                                                    │
│         ▼                                                                    │
│   [4] PAYMENT SELECTION                                                      │
│         │                                                                    │
│         ▼                                                                    │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │ HOOK: afterPaymentSuccess()                                          │   │
│   │ • Finalize tracking (convert SHOWN → DECLINED if not accepted)       │   │
│   │ • Update analytics aggregates                                        │   │
│   └──────────────────────────────────────────────────────────────────────┘   │
│         │                                                                    │
│         ▼                                                                    │
│   [5] ORDER COMPLETE                                                         │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

### Flow 5: Scoring Pipeline (Detailed)

```typescript
// lib/upsell/scoring-pipeline.ts

export async function generateRecommendations(
  context: UpsellContext
): Promise<ScoredRecommendation[]> {
  
  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 1: COLLECT CANDIDATES
  // ═══════════════════════════════════════════════════════════════════════════
  const candidates = await collectCandidates(context);
  /*
    Sources:
    - ProductUpsellRule matching cart items (COMPLEMENTARY, PREMIUM, BUNDLE)
    - Size variants of current items (SIZE_UP)
    - Today's trending products (TRENDING)
    - Customer's frequently purchased (PERSONALIZED)
  */

  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 2: APPLY HARD FILTERS (Pass/Fail)
  // ═══════════════════════════════════════════════════════════════════════════
  const filtered = candidates.filter(candidate => {
    // Filter 1: Not already in cart
    if (context.cartItems.some(i => i.productId === candidate.productId)) {
      return false;
    }
    
    // Filter 2: In stock
    if (candidate.stock <= 0) {
      return false;
    }
    
    // Filter 3: Time restriction matches
    if (candidate.timeRestriction && candidate.timeRestriction !== context.timeOfDay) {
      return false;
    }
    
    // Filter 4: Cart value in range
    if (candidate.minCartValue && context.cartTotal < candidate.minCartValue) {
      return false;
    }
    if (candidate.maxCartValue && context.cartTotal > candidate.maxCartValue) {
      return false;
    }
    
    // Filter 5: Not recently declined (24h cooldown)
    if (context.recentlyDeclined.includes(candidate.productId)) {
      return false;
    }
    
    return true;
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 3: CALCULATE SCORES
  // ═══════════════════════════════════════════════════════════════════════════
  const scored = filtered.map(candidate => {
    let score = 0;
    const breakdown: ScoreBreakdown = {};
    
    // Factor 1: Base Priority (30% weight)
    breakdown.priority = candidate.priority * 0.30;
    score += breakdown.priority;
    
    // Factor 2: Margin Optimization (20% weight)
    if (context.config.productPriority === 'margin') {
      breakdown.margin = (candidate.marginPercent / 100) * 20;
    } else if (context.config.productPriority === 'revenue') {
      breakdown.margin = Math.min(candidate.price / 50, 1) * 20;
    } else {
      breakdown.margin = 10; // Neutral
    }
    score += breakdown.margin;
    
    // Factor 3: Historical Conversion (25% weight)
    const conversionRate = candidate.impressions > 10 
      ? candidate.acceptances / candidate.impressions 
      : 0.25; // Default assumption
    breakdown.conversion = conversionRate * 25;
    score += breakdown.conversion;
    
    // Factor 4: Personalization Boost (15% weight)
    if (context.customer && context.config.personalizationLevel !== 'none') {
      const purchaseCount = context.customer.productPurchaseCounts[candidate.productId] || 0;
      breakdown.personalization = Math.min(purchaseCount * 3, 15);
    } else {
      breakdown.personalization = 0;
    }
    score += breakdown.personalization;
    
    // Factor 5: Contextual Relevance (10% weight)
    breakdown.contextual = 0;
    if (context.config.timeOfDayOptimization && isTimeRelevant(candidate, context.timeOfDay)) {
      breakdown.contextual += 5;
    }
    if (context.config.weatherBased && isWeatherRelevant(candidate, context.weather)) {
      breakdown.contextual += 5;
    }
    score += breakdown.contextual;
    
    return {
      ...candidate,
      score: Math.min(score, 100),
      breakdown
    };
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 4: RANK & LIMIT
  // ═══════════════════════════════════════════════════════════════════════════
  const ranked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3); // Top 3 only

  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 5: GENERATE DISPLAY CONTENT
  // ═══════════════════════════════════════════════════════════════════════════
  return ranked.map(r => ({
    id: generateRecommendationId(),
    product: r.product,
    ruleType: r.ruleType,
    reason: generateReason(r, context),
    score: r.score,
    breakdown: r.breakdown,
    expiresAt: new Date(Date.now() + 30000) // 30 second TTL
  }));
}
```

---

### Flow 6: Tracking & Analytics Pipeline

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      TRACKING & ANALYTICS PIPELINE                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   [REAL-TIME EVENTS]                                                        │
│                                                                             │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐                  │
│   │   SHOWN     │     │  ACCEPTED   │     │  DECLINED   │                  │
│   │   Event     │     │   Event     │     │   Event     │                  │
│   └──────┬──────┘     └──────┬──────┘     └──────┬──────┘                  │
│          │                   │                   │                          │
│          └───────────────────┼───────────────────┘                          │
│                              │                                              │
│                              ▼                                              │
│                    ┌─────────────────────┐                                  │
│                    │  UpsellInteraction  │  ← Immediate Insert              │
│                    │  (Raw Event Table)  │                                  │
│                    └──────────┬──────────┘                                  │
│                               │                                             │
│                               ▼                                             │
│                    ┌─────────────────────┐                                  │
│                    │  Update Rule Stats  │  ← Increment impressions/        │
│                    │  (ProductUpsellRule)│    acceptances on rule           │
│                    └──────────┬──────────┘                                  │
│                               │                                             │
│   [BATCH AGGREGATION - Every 1 Hour]                                        │
│                               │                                             │
│                               ▼                                             │
│                    ┌─────────────────────┐                                  │
│                    │ Aggregate to Daily  │                                  │
│                    │ Analytics Table     │                                  │
│                    └──────────┬──────────┘                                  │
│                               │                                             │
│                               ▼                                             │
│            ┌─────────────────────────────────────────────┐                  │
│            │            UpsellDailyAnalytics             │                  │
│            │  • Total Impressions/Acceptances/Declines   │                  │
│            │  • Revenue Generated                         │                  │
│            │  • AOV Comparison (with/without upsells)    │                  │
│            │  • Breakdown by Rule Type                   │                  │
│            └─────────────────────────────────────────────┘                  │
│                                                                             │
│   [AUTO-OPTIMIZATION - Daily at 3 AM]                                       │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  For each rule with impressions > 50:                               │   │
│   │    • If acceptance_rate < 10%: Lower priority by 10                 │   │
│   │    • If acceptance_rate > 40%: Increase priority by 5               │   │
│   │    • If revenue_per_impression declining: Flag for review           │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### Flow 7: Configuration Propagation

```
┌────────────────────────────────────────────────────────────────────────────┐
│                     CONFIGURATION PROPAGATION FLOW                         │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│   ┌─────────────────────────┐                                              │
│   │  AGENT CONFIG MODAL     │                                              │
│   │  (DynamicUpsellConfig)  │                                              │
│   └───────────┬─────────────┘                                              │
│               │                                                            │
│               │ User saves                                                 │
│               ▼                                                            │
│   ┌─────────────────────────┐                                              │
│   │  PUT /api/agents/config │                                              │
│   │  { agentType, config }  │                                              │
│   └───────────┬─────────────┘                                              │
│               │                                                            │
│               ▼                                                            │
│   ┌─────────────────────────┐                                              │
│   │  AgentConfig Table      │                                              │
│   │  (Persisted to DB)      │                                              │
│   └───────────┬─────────────┘                                              │
│               │                                                            │
│               │ On next recommendation request                             │
│               ▼                                                            │
│   ┌─────────────────────────────────────────────────────────────────────┐  │
│   │  CONFIG APPLIED TO:                                                  │  │
│   │                                                                      │  │
│   │  aggressiveness: 50         → Controls modal frequency               │  │
│   │                               (0-30: rare, 31-70: normal, 71+: often)│  │
│   │                                                                      │  │
│   │  timing: "optimal"          → AI decides when to show                │  │
│   │  timing: "checkout"         → Only at checkout                       │  │
│   │  timing: "immediate"        → After every cart addition              │  │
│   │                                                                      │  │
│   │  upsellStrategies: [...]    → Which rule types to include            │  │
│   │                                                                      │  │
│   │  productPriority: "margin"  → Sort by margin first                   │  │
│   │  productPriority: "revenue" → Sort by price first                    │  │
│   │  productPriority: "balanced"→ AI-optimized                           │  │
│   │                                                                      │  │
│   │  personalizationLevel       → How much customer history to use       │  │
│   │  timeOfDayOptimization      → Enable breakfast/lunch/dinner context  │  │
│   │  weatherBased               → Enable weather-aware suggestions       │  │
│   │                                                                      │  │
│   └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

### Flow 8: Error Handling & Fallbacks

```
┌───────────────────────────────────────────────────────────────────────────┐
│                    ERROR HANDLING & FALLBACK FLOW                         │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│   ┌─────────────────┐                                                     │
│   │ Recommendation  │                                                     │
│   │ Request         │                                                     │
│   └────────┬────────┘                                                     │
│            │                                                              │
│            ▼                                                              │
│   ┌────────────────────────────────────────┐                              │
│   │  TRY: Primary Recommendation Engine    │                              │
│   └────────────────┬───────────────────────┘                              │
│                    │                                                      │
│        ┌───────────┴───────────┐                                          │
│        │                       │                                          │
│     SUCCESS                  ERROR                                        │
│        │                       │                                          │
│        ▼                       ▼                                          │
│   Return Results     ┌─────────────────────────────┐                      │
│                      │ Error Type?                 │                      │
│                      └──────────┬──────────────────┘                      │
│                                 │                                         │
│          ┌──────────────────────┼──────────────────────┐                  │
│          │                      │                      │                  │
│      DATABASE              TIMEOUT                API ERROR               │
│       ERROR                 (>3s)                                         │
│          │                      │                      │                  │
│          ▼                      ▼                      ▼                  │
│   ┌─────────────┐      ┌─────────────┐      ┌─────────────────┐          │
│   │ Return:     │      │ Return:     │      │ Return:         │          │
│   │ Empty Array │      │ Cached      │      │ Static Trending │          │
│   │ (Graceful   │      │ Results     │      │ (Pre-computed)  │          │
│   │  Degradation)│     │ (If <5min)  │      │                 │          │
│   └─────────────┘      └─────────────┘      └─────────────────┘          │
│                                                                           │
│   ┌─────────────────────────────────────────────────────────────────────┐ │
│   │  LOGGING & MONITORING                                               │ │
│   │  • Log all errors to Sentry                                         │ │
│   │  • Track error rate metric                                          │ │
│   │  • Alert if error rate > 5% in 5 minutes                            │ │
│   └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│   ┌─────────────────────────────────────────────────────────────────────┐ │
│   │  USER EXPERIENCE GUARANTEE                                          │ │
│   │  • Never block checkout flow                                        │ │
│   │  • Never show error message to customer                             │ │
│   │  • Maximum 3s wait, then proceed without upsells                    │ │
│   └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

---

### Implementation Order (Precision Sequence)

```
Phase 1: Foundation (Days 1-5)
├─ Day 1: Schema & Migration
│   ├─ 1.1 Create ProductUpsellRule model
│   ├─ 1.2 Create UpsellInteraction model
│   ├─ 1.3 Create UpsellDailyAnalytics model
│   └─ 1.4 Add relations to Product, Tenant
│
├─ Day 2: Core API - /recommend
│   ├─ 2.1 Route scaffolding with auth
│   ├─ 2.2 Rule matching query
│   ├─ 2.3 Basic scoring (priority only)
│   └─ 2.4 Response formatting
│
├─ Day 3: Core API - /track
│   ├─ 3.1 Event recording
│   ├─ 3.2 Rule stats update
│   └─ 3.3 Session management
│
├─ Day 4: UpsellModal Component
│   ├─ 4.1 Modal structure
│   ├─ 4.2 Product card design
│   ├─ 4.3 Accept/Decline handlers
│   └─ 4.4 Animation & transitions
│
└─ Day 5: Basic Integration
    ├─ 5.1 Hook into CartContext
    ├─ 5.2 useUpsellRecommendations hook
    └─ 5.3 End-to-end test

Phase 2: POS Integration (Days 6-10)
├─ Day 6-7: Full Cart Integration
│   ├─ Debounced trigger on cart update
│   ├─ Add to cart from modal
│   └─ Cart total recalculation
│
├─ Day 8: Checkout Integration
│   ├─ beforeCheckout hook
│   ├─ Final opportunity modal
│   └─ Payment flow testing
│
└─ Day 9-10: Tracking Verification
    ├─ All events recorded correctly
    ├─ Rule stats incrementing
    └─ Session continuity

Phase 3: Intelligence (Days 11-15)
├─ Day 11-12: Full Scoring Algorithm
│   ├─ Margin optimization
│   ├─ Conversion rate factor
│   ├─ Personalization boost
│   └─ Time/weather context
│
├─ Day 13: Config Application
│   ├─ All config options wired
│   ├─ Aggressiveness affects frequency
│   └─ Strategy filters work
│
└─ Day 14-15: Analytics Dashboard
    ├─ KPI cards
    ├─ Trend charts
    └─ Top performers table

Phase 4: Polish (Days 16-20)
├─ Day 16-17: Rule Management UI
├─ Day 18: Auto-optimization job
├─ Day 19: Performance tuning
└─ Day 20: Testing & documentation
```

---

## �📊 Database Schema

### New Tables

```prisma
// Product relationship for upsell suggestions
model ProductUpsellRule {
  id              String   @id @default(cuid())
  tenantId        String
  
  // Source product (what's in cart)
  sourceProductId String
  sourceProduct   Product  @relation("SourceProduct", fields: [sourceProductId], references: [id])
  
  // Target product (what to suggest)
  targetProductId String
  targetProduct   Product  @relation("TargetProduct", fields: [targetProductId], references: [id])
  
  // Rule type
  ruleType        UpsellRuleType  // COMPLEMENTARY, PREMIUM_UPGRADE, BUNDLE, SIZE_UP
  
  // Priority and scoring
  priority        Int      @default(50)  // 0-100, higher = more likely to show
  margin          Decimal? // Override margin for sorting
  
  // Conditions
  minCartValue    Decimal? // Only show if cart >= this value
  maxCartValue    Decimal? // Only show if cart <= this value
  timeRestriction String?  // "breakfast", "lunch", "dinner", "all"
  
  // Performance tracking
  impressions     Int      @default(0)
  acceptances     Int      @default(0)
  
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  
  @@unique([tenantId, sourceProductId, targetProductId, ruleType])
  @@index([tenantId, sourceProductId, isActive])
}

enum UpsellRuleType {
  COMPLEMENTARY    // "Add fries with that"
  PREMIUM_UPGRADE  // "Upgrade to large"
  BUNDLE           // "Get the combo"
  SIZE_UP          // "Go grande for RM2 more"
  TRENDING         // "Most popular today"
  PERSONALIZED     // Based on customer history
}

// Track upsell interactions for analytics
model UpsellInteraction {
  id              String   @id @default(cuid())
  tenantId        String
  
  // Context
  orderId         String?
  customerId      String?
  staffId         String?
  
  // Upsell details
  sourceProductId String
  suggestedProductId String
  ruleType        UpsellRuleType
  
  // Outcome
  action          UpsellAction  // SHOWN, ACCEPTED, DECLINED, DISMISSED
  suggestedPrice  Decimal
  acceptedPrice   Decimal?
  
  // Metadata
  cartValue       Decimal
  cartItemCount   Int
  timeOfDay       String?   // morning, afternoon, evening
  
  createdAt       DateTime  @default(now())
  
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  
  @@index([tenantId, createdAt])
  @@index([tenantId, ruleType, action])
}

enum UpsellAction {
  SHOWN
  ACCEPTED
  DECLINED
  DISMISSED
}

// Daily aggregated analytics
model UpsellDailyAnalytics {
  id              String   @id @default(cuid())
  tenantId        String
  date            DateTime @db.Date
  
  // Metrics
  totalImpressions    Int      @default(0)
  totalAcceptances    Int      @default(0)
  totalDeclines       Int      @default(0)
  totalRevenue        Decimal  @default(0)
  averageOrderValue   Decimal  @default(0)
  baselineAOV         Decimal  @default(0)  // AOV without upsells
  
  // Breakdown by type
  complementaryAccepted   Int @default(0)
  premiumAccepted         Int @default(0)
  bundleAccepted          Int @default(0)
  
  createdAt       DateTime @default(now())
  
  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  
  @@unique([tenantId, date])
}
```

---

## 🔌 API Endpoints

### 1. GET /api/upsell/recommend

Generate upsell recommendations for current cart.

**Request:**
```typescript
POST /api/upsell/recommend
{
  "cartItems": [
    { "productId": "prod_123", "quantity": 1, "price": 12.50 }
  ],
  "customerId": "cust_456",  // optional
  "cartTotal": 12.50,
  "context": {
    "timeOfDay": "morning",   // optional, auto-detected
    "weather": "hot"          // optional, from weather API
  }
}
```

**Response:**
```typescript
{
  "recommendations": [
    {
      "id": "rec_001",
      "product": {
        "id": "prod_789",
        "name": "Butter Croissant",
        "price": 5.50,
        "image": "/images/croissant.jpg"
      },
      "ruleType": "COMPLEMENTARY",
      "reason": "Perfect with your latte",
      "discount": null,
      "priority": 95,
      "expiresIn": 30  // seconds
    },
    {
      "id": "rec_002",
      "product": {
        "id": "prod_456",
        "name": "Large Size",
        "price": 2.00,
        "originalPrice": 14.50
      },
      "ruleType": "SIZE_UP",
      "reason": "Upgrade for just RM2 more",
      "discount": null,
      "priority": 88
    }
  ],
  "meta": {
    "totalOptions": 2,
    "expires": "2025-12-18T15:25:00Z",
    "sessionId": "sess_abc123"
  }
}
```

### 2. POST /api/upsell/track

Track upsell interaction (shown, accepted, declined).

**Request:**
```typescript
POST /api/upsell/track
{
  "sessionId": "sess_abc123",
  "recommendationId": "rec_001",
  "action": "ACCEPTED",  // SHOWN | ACCEPTED | DECLINED | DISMISSED
  "orderId": "order_789",
  "customerId": "cust_456",
  "cartValue": 12.50,
  "acceptedPrice": 5.50
}
```

### 3. GET /api/upsell/analytics

Fetch upsell performance analytics.

**Request:**
```typescript
GET /api/upsell/analytics?period=30d&groupBy=day
```

**Response:**
```typescript
{
  "summary": {
    "totalImpressions": 1247,
    "totalAcceptances": 423,
    "acceptanceRate": 33.9,
    "totalRevenue": 2115.50,
    "aovIncrease": 18.5,
    "aovWithUpsells": 28.50,
    "aovWithoutUpsells": 24.05
  },
  "byType": {
    "COMPLEMENTARY": { "shown": 450, "accepted": 180, "rate": 40.0 },
    "SIZE_UP": { "shown": 380, "accepted": 145, "rate": 38.2 },
    "BUNDLE": { "shown": 220, "accepted": 65, "rate": 29.5 },
    "PREMIUM_UPGRADE": { "shown": 197, "accepted": 33, "rate": 16.8 }
  },
  "trend": [
    { "date": "2025-12-17", "impressions": 45, "acceptances": 16, "revenue": 80.50 },
    { "date": "2025-12-18", "impressions": 52, "acceptances": 19, "revenue": 95.00 }
  ],
  "topPerformers": [
    { "product": "Butter Croissant", "acceptances": 89, "revenue": 489.50 },
    { "product": "Size Upgrade", "acceptances": 145, "revenue": 290.00 }
  ]
}
```

### 4. GET/PUT /api/upsell/rules

Manage product upsell rules.

**GET Response:**
```typescript
{
  "rules": [
    {
      "id": "rule_001",
      "sourceProduct": { "id": "...", "name": "Iced Latte" },
      "targetProduct": { "id": "...", "name": "Croissant" },
      "ruleType": "COMPLEMENTARY",
      "priority": 80,
      "performance": {
        "impressions": 234,
        "acceptances": 89,
        "rate": 38.0
      },
      "isActive": true
    }
  ]
}
```

---

## 💻 Frontend Components

### 1. UpsellModal Component

Display recommendations during checkout.

```typescript
// components/pos/UpsellModal.tsx

interface UpsellModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendations: UpsellRecommendation[];
  onAccept: (recommendation: UpsellRecommendation) => void;
  onDecline: (recommendation: UpsellRecommendation) => void;
}

// Features:
// - Carousel or grid display
// - Product image, name, price
// - "Add" / "No Thanks" buttons
// - Timer countdown (urgency)
// - One-click add to cart
```

### 2. UpsellDashboard Component

Analytics and configuration dashboard.

```typescript
// components/upsell/UpsellDashboard.tsx

// Features:
// - KPI cards (Acceptance Rate, Revenue, AOV Impact)
// - Trend chart (7/30 day)
// - Top performing products
// - Rule management table
// - Quick enable/disable rules
// - A/B test results
```

### 3. ProductPairingManager Component

Set up product relationships.

```typescript
// components/upsell/ProductPairingManager.tsx

// Features:
// - Source product selector
// - Target product selector
// - Rule type dropdown
// - Priority slider
// - Conditions (time, cart value)
// - Bulk import/export
```

---

## 🧠 Recommendation Engine Logic

### Scoring Algorithm

```typescript
function calculateUpsellScore(
  product: Product,
  cart: CartItem[],
  customer: Customer | null,
  config: UpsellConfig
): number {
  let score = 0;
  
  // Base score from rule priority
  const rule = findMatchingRule(product, cart);
  score += rule.priority * 0.3;
  
  // Margin optimization
  if (config.productPriority === 'margin') {
    score += (product.margin / 100) * 25;
  }
  
  // Historical conversion rate
  const conversionRate = rule.acceptances / Math.max(rule.impressions, 1);
  score += conversionRate * 20;
  
  // Personalization boost
  if (customer && config.personalizationLevel !== 'none') {
    const purchaseHistory = customer.orderHistory.filter(
      o => o.items.some(i => i.productId === product.id)
    );
    if (purchaseHistory.length > 0) {
      score += 15; // Customer has bought this before
    }
  }
  
  // Time-of-day relevance
  if (config.timeOfDayOptimization) {
    const timeScore = getTimeRelevance(product, currentTimeOfDay());
    score += timeScore * 10;
  }
  
  // Weather boost (if enabled)
  if (config.weatherBased && isWeatherRelevant(product)) {
    score += 10;
  }
  
  // Prevent over-suggestion
  if (recentlyDeclined(customer, product)) {
    score -= 30;
  }
  
  return Math.min(score, 100);
}
```

### Strategy Modules

1. **Complementary**: Products frequently bought together
2. **Premium Upgrade**: Higher-tier versions
3. **Size Up**: Larger size for small increment
4. **Bundle**: Combo deals
5. **Trending**: Popular items today
6. **Personalized**: Based on customer history

---

## 📅 Implementation Timeline

### Week 1: Foundation

| Day | Task | Owner |
|-----|------|-------|
| 1-2 | Database schema & migration | Backend |
| 2-3 | Core API endpoints (/recommend, /track) | Backend |
| 3-4 | Basic recommendation engine | Backend |
| 4-5 | UpsellModal component | Frontend |

**Deliverables:**
- [ ] Prisma schema merged
- [ ] /api/upsell/recommend working
- [ ] Basic modal displays suggestions
- [ ] Manual rule creation works

### Week 2: POS Integration

| Day | Task | Owner |
|-----|------|-------|
| 1-2 | Integrate modal into checkout flow | Frontend |
| 2-3 | Add to cart from suggestions | Frontend |
| 3-4 | Track interactions (shown/accepted) | Full Stack |
| 4-5 | Test end-to-end flow | QA |

**Deliverables:**
- [ ] Upsells appear during checkout
- [ ] One-click add works
- [ ] All interactions tracked
- [ ] Works on tablet/desktop

### Week 3: Intelligence & Analytics

| Day | Task | Owner |
|-----|------|-------|
| 1-2 | Scoring algorithm implementation | Backend |
| 2-3 | /api/upsell/analytics endpoint | Backend |
| 3-4 | UpsellDashboard component | Frontend |
| 4-5 | Auto-optimization logic | Backend |

**Deliverables:**
- [ ] Smart scoring working
- [ ] Analytics dashboard live
- [ ] Top performers identified
- [ ] Config affects recommendations

### Week 4: Polish & Launch

| Day | Task | Owner |
|-----|------|-------|
| 1-2 | ProductPairingManager UI | Frontend |
| 2-3 | A/B testing framework | Backend |
| 3-4 | Performance optimization | Full Stack |
| 4-5 | Documentation & testing | All |

**Deliverables:**
- [ ] Easy rule management
- [ ] A/B tests running
- [ ] < 200ms response time
- [ ] Full test coverage

---

## 🧪 Testing Strategy

### Unit Tests
- Scoring algorithm edge cases
- Rule matching logic
- Time/weather relevance

### Integration Tests
- Full recommendation flow
- Tracking accuracy
- Analytics aggregation

### E2E Tests
- POS checkout with upsells
- Accept/decline flow
- Dashboard displays correctly

### Performance Tests
- 100 products, 50 rules
- Response time < 200ms
- Concurrent requests

---

## 📈 Success Metrics

### Week 1 (MVP)
- [ ] System functional
- [ ] Manual rules work
- [ ] Basic modal displays

### Week 2 (Integration)
- [ ] 50+ upsell impressions/day
- [ ] 20%+ initial acceptance rate
- [ ] No checkout flow issues

### Week 3 (Intelligence)
- [ ] Smart scoring improves acceptance 10%
- [ ] Analytics dashboard live
- [ ] Top 5 performers identified

### Week 4 (Optimization)
- [ ] 30%+ acceptance rate
- [ ] +15% AOV measured
- [ ] A/B tests running

---

## 🔒 Security Considerations

1. **Tenant Isolation**: All queries filtered by tenantId
2. **Rate Limiting**: 100 recommendations/minute per tenant
3. **Data Privacy**: Customer history opt-in only
4. **Audit Trail**: All interactions logged

---

## 📚 Related Documentation

- [Agent Configuration](./SYNCPOS_AGENTS_UI_IMPLEMENTATION.md)
- [AI Platform Vision](./AI_AGENT_PLATFORM_VISION.md)
- [Pricing Strategy](../product/PRICING_STRATEGY.md)

---

## ✅ Implementation Checklist

### Phase 1: Database & API
- [ ] Create Prisma schema
- [ ] Run migration
- [ ] Implement /api/upsell/recommend
- [ ] Implement /api/upsell/track
- [ ] Implement /api/upsell/rules
- [ ] Implement /api/upsell/analytics

### Phase 2: Frontend
- [ ] UpsellModal component
- [ ] Integrate with POS checkout
- [ ] Product pairing manager
- [ ] Upsell dashboard

### Phase 3: Intelligence
- [ ] Scoring algorithm
- [ ] Strategy modules
- [ ] Personalization
- [ ] Auto-optimization

### Phase 4: Launch
- [ ] Documentation
- [ ] Staff training materials
- [ ] A/B testing enabled
- [ ] Performance benchmarks met

---

**Document Owner:** Engineering Team  
**Last Updated:** 2025-12-18  
**Next Review:** After Week 1 completion
