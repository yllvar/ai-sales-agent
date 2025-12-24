# Payment Gateway Selection for syncPos Malaysia

**Document Version:** 1.0  
**Created:** December 9, 2025  
**Status:** 📋 Brainstorming & Decision Phase

---

## Executive Summary

syncPos needs a payment gateway solution for the Malaysian SME market. This document compares **iPay88**, **HitPay**, and **Adyen**, along with considerations for the POS use case.

### Quick Recommendation Matrix

| Factor | iPay88 | HitPay | Adyen |
|--------|--------|--------|-------|
| **Best For** | Established Malaysian businesses | Startups & SMEs | Enterprise scale |
| **Setup Cost** | RM 527-2,579 | FREE | FREE |
| **Monthly/Annual Fee** | RM 540/year | FREE | FREE |
| **Local Payment Methods** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **API Quality** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **POS Integration** | ⚠️ Limited | ✅ Built-in | ✅ Unified Commerce |
| **Developer Experience** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **SME Friendly** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |

---

## Detailed Comparison

### 1. iPay88 (Malaysia's Market Leader)

**Overview:** Established Malaysian payment gateway with deep local market penetration.

#### Pricing (2024)

| Plan | Setup Fee | Annual Fee | Credit Card | Debit Card | FPX | E-Wallets |
|------|-----------|------------|-------------|------------|-----|-----------|
| **SME Plan** | RM 527 | RM 540 | 2.7% | 2.5% | 2.7% (min RM0.60) | 1.5% |
| **Enterprise** | RM 2,579 | RM 540 | 1.6% | 1.5% | 1.9% (min RM0.60) | 1.5% |
| **Basic Plan** | FREE | FREE | 1.8% | 1.0% | RM1.10 flat | N/A |

**Settlement:** Bi-weekly (funds arrive ~5 days after settlement)

#### Payment Methods Supported
- ✅ Credit/Debit Cards (Visa, Mastercard, UnionPay)
- ✅ FPX (All major Malaysian banks)
- ✅ E-Wallets: Boost, Touch 'n Go, GrabPay, ShopeePay, MaybankQR
- ✅ Alipay (for Chinese tourists)
- ✅ Recurring billing

#### Pros
- 🟢 Widest local payment method support in Malaysia
- 🟢 Well-established brand (trusted by merchants)
- 🟢 Multi-currency support (good for international)
- 🟢 Strong local bank relationships

#### Cons
- 🔴 **Upfront costs** - Setup + annual fees add up
- 🔴 **Bi-weekly settlement** - Cash flow impact for small businesses
- 🔴 **Older API** - Redirect-based, less modern developer experience
- 🔴 **No native POS app** - Mainly for online payments
- 🔴 **Complex pricing** - Many plans, hard to compare

#### Best For
- Established businesses with existing online presence
- Businesses needing widest possible payment method coverage
- Companies with dedicated dev team familiar with traditional integrations

---

### 2. HitPay (Modern SME-Focused)

**Overview:** Singapore-based fintech designed specifically for small businesses.

#### Pricing (2024 - Malaysia)

| Payment Method | Fee |
|---------------|-----|
| **Domestic Cards** | 1.2% + RM1 |
| **International Cards** | 3.0% + RM1 |
| **E-Wallets** | ~1.5% |
| **FPX** | ~RM0.70 |
| **Setup Fee** | FREE |
| **Monthly Fee** | FREE |
| **Annual Fee** | FREE |

**Settlement:** T+3 to T+5 business days (faster than iPay88)

#### Payment Methods Supported
- ✅ Credit/Debit Cards (Visa, Mastercard)
- ✅ FPX
- ✅ DuitNow QR (built-in!)
- ✅ E-Wallets: GrabPay, Touch 'n Go, SPayLater
- ✅ Apple Pay, Google Pay
- ✅ PayNow (for Singapore customers)

#### Pros
- 🟢 **ZERO upfront costs** - Perfect for startups
- 🟢 **Modern REST API** - Easy Next.js integration
- 🟢 **Built-in POS solution** - Free POS app + card terminal options
- 🟢 **DuitNow QR native support** - Critical for in-person payments
- 🟢 **Free business tools** - Payment links, invoicing, online store
- 🟢 **Developer-friendly** - Great documentation, SDKs
- 🟢 **Omnichannel ready** - Online + In-store unified

#### Cons
- 🔴 Fewer e-wallet options than iPay88 (no Boost, ShopeePay)
- 🔴 Newer in Malaysia market (less brand recognition)
- 🔴 Card terminal has additional rental/purchase cost

#### Best For
- **Startups and SMEs** - No barrier to entry
- **POS applications** - Built-in terminal support
- **Developers** - Modern API experience
- **syncPos** - This aligns well with your use case!

---

### 3. Adyen (Enterprise Grade)

**Overview:** Dutch global payment platform for high-volume businesses.

#### Pricing (2024 - Malaysia)

| Payment Method | Fee |
|---------------|-----|
| **Domestic Cards (Visa/MC)** | $0.13 + 0.80% + Interchange++ |
| **GrabPay** | $0.13 + 1.5% |
| **FPX** | $0.13 + $0.52 |
| **American Express** | $0.13 + 0.80% + 3.95% |
| **Setup Fee** | FREE |
| **Monthly Fee** | N/A (minimum volume may apply) |

**Note:** Interchange++ means base cost + card network fee + Adyen margin. Transparent but complex.

**Settlement:** Configurable (daily, weekly, etc.)

#### Payment Methods Supported
- ✅ Credit/Debit Cards (Visa, Mastercard, Amex)
- ✅ FPX
- ✅ GrabPay
- ✅ Apple Pay, Google Pay
- ✅ 250+ payment methods globally
- ✅ Buy Now Pay Later options

#### Pros
- 🟢 **Unified Commerce** - Single platform for online + in-store
- 🟢 **Global scale** - Expand internationally easily
- 🟢 **Enterprise features** - Advanced fraud detection, analytics
- 🟢 **Local acquiring in Malaysia** - Higher authorization rates
- 🟢 **Transparent pricing** - Interchange++ model

#### Cons
- 🔴 **Enterprise focus** - May not prioritize SME support
- 🔴 **Minimum volume expectations** - Typically want high-volume merchants
- 🔴 **Complex pricing** - Hard to predict exact costs
- 🔴 **Fewer local e-wallets** - Missing Touch 'n Go, Boost, ShopeePay
- 🔴 **Longer onboarding** - More compliance requirements

#### Best For
- Large enterprises with high transaction volumes
- Businesses planning international expansion
- Companies needing unified commerce across multiple countries

---

## Critical Considerations for syncPos POS System

### 1. In-Person Payment Requirements

For a POS system, you need to consider:

| Requirement | iPay88 | HitPay | Adyen |
|-------------|--------|--------|-------|
| **QR Code Payments** | Via e-wallets | ✅ DuitNow QR native | ✅ Via terminal |
| **Card Terminal** | 3rd party | ✅ Own terminals | ✅ Own terminals |
| **Tap-to-Pay (NFC)** | ❌ | ✅ Apple/Google | ✅ Apple/Google |
| **Offline Mode** | ❌ | ⚠️ Limited | ✅ Yes |
| **Cash Handling** | N/A (software) | N/A (software) | N/A (software) |

**Note:** Cash payments will be handled by syncPos software (change calculation, drawer management) - no gateway needed.

### 2. Malaysian Payment Landscape (2024)

The most important payment methods for Malaysian consumers:

| Method | Importance | Notes |
|--------|------------|-------|
| **Cash** | 🔴 Critical | Still ~40% of retail transactions |
| **E-Wallets** | 🔴 Critical | TnG, GrabPay dominate |
| **DuitNow QR** | 🔴 Critical | Universal QR standard, growing fast |
| **FPX** | 🟡 High | For online payments |
| **Credit Card** | 🟡 High | Higher-value transactions |
| **Debit Card** | 🟡 High | Everyday purchases |

### 3. Technical Integration with Next.js

| Gateway | Integration Style | Complexity | Documentation |
|---------|------------------|------------|---------------|
| **iPay88** | Redirect-based | Medium | OK |
| **HitPay** | REST API + Webhooks | Low | Excellent |
| **Adyen** | Drop-in Components | Medium | Excellent |

For a Next.js application, HitPay or Adyen would offer the cleanest integration.

---

## Hybrid Approach: Consider This

Since syncPos is a **POS software platform** (not a payment processor), consider:

### Option A: Gateway-Agnostic Architecture

Build syncPos to support **multiple payment gateways**:

```
┌─────────────────────────────────────────────────────┐
│                    syncPos POS                       │
├─────────────────────────────────────────────────────┤
│               Payment Abstraction Layer              │
├──────────┬──────────┬──────────┬───────────────────┤
│  HitPay  │  iPay88  │  Adyen   │  Cash (built-in)  │
└──────────┴──────────┴──────────┴───────────────────┘
```

**Benefits:**
- Tenants choose their preferred gateway
- No lock-in to single provider
- Can start with one gateway, add more later
- Competitive advantage

### Option B: Strategic Partnership

Partner with **one gateway** deeply:

| Partner Choice | Reasoning |
|---------------|-----------|
| **HitPay** | Best SME fit, POS-ready, zero cost to start |
| **iPay88** | Market leader, widest payment methods |
| **Adyen** | If targeting enterprise customers |

---

## Recommended Path Forward

### For syncPos Targeting Malaysian SMEs:

**🏆 Primary Recommendation: HitPay**

| Reason | Detail |
|--------|--------|
| Zero barrier | No setup costs for your tenants |
| POS-native | Built for in-person payments |
| Modern API | Easy Next.js integration |
| DuitNow QR | Critical for retail |
| SME focus | Aligned with your market |

### Implementation Strategy:

```
Phase 2A: Payment Foundation
├── 1. Implement Cash Payment (immediately)
│   └── Change calculation, drawer management
│
├── 2. Choose Primary Gateway
│   └── Register with HitPay (recommended)
│
├── 3. Build Payment Abstraction Layer
│   └── Interface for future gateway additions
│
└── 4. Integrate Primary Gateway
    └── HitPay API + Webhooks
```

---

## Decision Checklist

Before deciding, consider:

- [ ] What payment methods do your target SME customers accept most?
- [ ] Do your tenants need card terminals? (rental vs purchase)
- [ ] How important is DuitNow QR for in-person sales?
- [ ] Budget constraints for initial launch?
- [ ] Plans for international expansion?
- [ ] Technical resources for integration?

---

## Next Steps

1. **Register for sandbox accounts** with HitPay and iPay88 to test APIs
2. **Talk to potential customers** about their payment preferences
3. **Decide on Phase 2 scope** - Start with cash only, or include gateway?
4. **Design payment abstraction layer** for future flexibility

---

## Resources

- [HitPay Malaysia](https://www.hitpayapp.com/my)
- [iPay88 Developer Portal](https://www.ipay88.com)
- [Adyen Malaysia](https://www.adyen.com/en_MY)
- [DuitNow QR Info](https://www.paynet.my/duitnow-qr.html)

---

*Document will be updated as decisions are made.*
