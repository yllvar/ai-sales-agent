# Production Readiness Implementation Plan

**Created:** 2025-12-14  
**Status:** 🟡 In Progress  
**Estimated Duration:** 4-6 days  

---

## 📋 Executive Summary

This document outlines the implementation plan for bringing SyncPOS to production-ready status. The plan covers four critical areas:
1. **Logging Infrastructure** - Replace console.logs with structured Sentry logging
2. **Sentry Configuration** - Migrate to Next.js instrumentation format
3. **Production Testing** - Complete comprehensive testing checklist
4. **Receipt Printing** - Implement browser-based receipt printing system

---

## 🎯 Objectives

- ✅ Eliminate all console.log statements from production code
- ✅ Properly configure Sentry for Next.js 14.2.35
- ✅ Complete production testing for all critical features
- ✅ Implement functional receipt printing mechanism
- ✅ Improve observability and debugging capabilities
- ✅ Ensure production deployment stability

---

## 📊 Current State Analysis

### Console.log Locations (14 instances)
```
app/api/webhooks/stripe/route.ts       - 6 instances
app/api/admin/tenants/route.ts         - 1 instance
app/api/admin/tenants/[id]/...         - 1 instance
app/api/upload/route.ts                - 1 instance
app/api/staff/invite/route.ts          - 1 instance
app/api/staff/invite/[id]/route.ts     - 1 instance
app/api/admin/stripe/checkout/route.ts - 1 instance
app/api/auth/signup/route.ts           - 1 instance
app/api/auth/forgot-password/route.ts  - 1 instance
app/(root)/records/[id]/page.tsx       - 1 instance
```

### Sentry Configuration Status
- ✅ Sentry SDK installed: `@sentry/nextjs@10.29.0`
- ❌ Using deprecated config files:
  - `sentry.server.config.ts`
  - `sentry.edge.config.ts`
  - `sentry.client.config.ts`
- ❌ Missing `instrumentation.ts` (Next.js 14+ requirement)
- ❌ Missing `global-error.js` for React error boundaries

### Receipt Printing Status
- ✅ Receipt data structure defined
- ✅ Payment flow complete
- ❌ Print functionality not implemented
- ❌ Receipt template not created

### Testing Checklist Status
- ✅ Pre-deployment checks complete
- ❌ Feature testing incomplete (0/6 categories)
- ❌ Sign-off section incomplete

---

## 🚀 Implementation Plan

---

## **PHASE 1: Logging Infrastructure** (Day 1-2)

### Objective
Replace all console.log statements with structured, production-grade logging using Sentry.

### Tasks

#### 1.1 Create Logging Utility Service
**File:** `lib/logger.ts`

```typescript
/**
 * Centralized logging service using Sentry
 * Provides structured logging with context and severity levels
 */

import * as Sentry from '@sentry/nextjs';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';
export type LogContext = Record<string, any>;

interface LogPayload {
  message: string;
  level: LogLevel;
  context?: LogContext;
  error?: Error;
  tags?: Record<string, string>;
}

class Logger {
  /**
   * Log debug information (development only)
   */
  debug(message: string, context?: LogContext) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEBUG] ${message}`, context);
    }
  }

  /**
   * Log informational messages
   */
  info(message: string, context?: LogContext) {
    Sentry.addBreadcrumb({
      message,
      level: 'info',
      data: context,
    });

    if (process.env.NODE_ENV === 'development') {
      console.info(`[INFO] ${message}`, context);
    }
  }

  /**
   * Log warnings that need attention
   */
  warn(message: string, context?: LogContext) {
    Sentry.captureMessage(message, {
      level: 'warning',
      contexts: { custom: context },
    });

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[WARN] ${message}`, context);
    }
  }

  /**
   * Log errors (non-fatal)
   */
  error(message: string, error?: Error, context?: LogContext) {
    if (error) {
      Sentry.captureException(error, {
        contexts: { custom: context },
        tags: { message },
      });
    } else {
      Sentry.captureMessage(message, {
        level: 'error',
        contexts: { custom: context },
      });
    }

    if (process.env.NODE_ENV === 'development') {
      console.error(`[ERROR] ${message}`, error, context);
    }
  }

  /**
   * Log fatal errors that require immediate attention
   */
  fatal(message: string, error: Error, context?: LogContext) {
    Sentry.captureException(error, {
      level: 'fatal',
      contexts: { custom: context },
      tags: { message, fatal: 'true' },
    });

    console.error(`[FATAL] ${message}`, error, context);
  }

  /**
   * Set user context for all subsequent logs
   */
  setUser(user: { id: string; email?: string; tenantId?: string }) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
    });
    
    if (user.tenantId) {
      Sentry.setTag('tenantId', user.tenantId);
    }
  }

  /**
   * Clear user context (e.g., on logout)
   */
  clearUser() {
    Sentry.setUser(null);
  }

  /**
   * Set custom tags for filtering
   */
  setTags(tags: Record<string, string>) {
    Object.entries(tags).forEach(([key, value]) => {
      Sentry.setTag(key, value);
    });
  }
}

export const logger = new Logger();
```

#### 1.2 Migration Strategy

**Priority Order:**
1. **High-severity** → Webhooks, Authentication (critical paths)
2. **Medium-severity** → Admin operations, Staff invites
3. **Low-severity** → Upload endpoints, UI components

**Migration Example:**

**Before:**
```typescript
console.log(`[Webhook] User ${ownerEmail} already exists, skipping creation`);
```

**After:**
```typescript
import { logger } from '@/lib/logger';

logger.info('Webhook: User already exists', {
  event: 'checkout.session.completed',
  email: ownerEmail,
  action: 'skipped_user_creation',
});
```

#### 1.3 Files to Update

| File | Type | Instances | Severity |
|------|------|-----------|----------|
| `app/api/webhooks/stripe/route.ts` | Webhook | 6 | Critical |
| `app/api/auth/signup/route.ts` | Auth | 1 | Critical |
| `app/api/auth/forgot-password/route.ts` | Auth | 1 | Critical |
| `app/api/admin/stripe/checkout/route.ts` | Admin | 1 | High |
| `app/api/staff/invite/route.ts` | Staff | 1 | Medium |
| `app/api/staff/invite/[id]/route.ts` | Staff | 1 | Medium |
| `app/api/admin/tenants/route.ts` | Admin | 1 | Medium |
| `app/api/admin/tenants/[id]/resend-email/route.ts` | Admin | 1 | Medium |
| `app/api/upload/route.ts` | Upload | 1 | Low |
| `app/(root)/records/[id]/page.tsx` | UI | 1 | Low |

**Acceptance Criteria:**
- ✅ Zero console.log statements in production code
- ✅ All logs include structured context
- ✅ Appropriate log levels used
- ✅ Development console.log still available for debugging

---

## **PHASE 2: Sentry Configuration** (Day 2)

### Objective
Migrate Sentry configuration to Next.js 14+ instrumentation format.

### Tasks

#### 2.1 Create Instrumentation File
**File:** `instrumentation.ts` (root level)

```typescript
/**
 * Next.js Instrumentation File
 * Runs once when the server starts (Node.js runtime)
 */

export async function register() {
  // Server-side instrumentation
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const Sentry = await import('@sentry/nextjs');
    
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      
      // Environment
      environment: process.env.NODE_ENV,
      
      // Performance monitoring
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      
      // Session replay
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
      
      // Integrations
      integrations: [
        Sentry.prismaIntegration(),
      ],
      
      // Filtering
      beforeSend(event, hint) {
        // Filter out ECONNRESET errors (common in serverless)
        if (event.exception?.values?.[0]?.value?.includes('ECONNRESET')) {
          return null;
        }
        return event;
      },
      
      // Additional options
      debug: false,
      
      // Ignore certain errors
      ignoreErrors: [
        'ResizeObserver loop limit exceeded',
        'Non-Error promise rejection captured',
      ],
    });
  }

  // Edge runtime instrumentation
  if (process.env.NEXT_RUNTIME === 'edge') {
    const Sentry = await import('@sentry/nextjs');
    
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV,
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    });
  }
}
```

#### 2.2 Create Client Instrumentation
**File:** `instrumentation-client.ts` (root level)

```typescript
/**
 * Client-side Sentry configuration
 */

import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  
  environment: process.env.NODE_ENV,
  
  // Performance monitoring
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Session replay
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
  
  // Filtering
  beforeSend(event) {
    // Don't send events in development
    if (process.env.NODE_ENV === 'development') {
      return null;
    }
    return event;
  },
});
```

#### 2.3 Create Global Error Handler
**File:** `app/global-error.tsx`

```typescript
'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="flex min-h-screen items-center justify-center p-4">
          <div className="max-w-md text-center">
            <h1 className="text-2xl font-bold mb-4">Something went wrong!</h1>
            <p className="text-muted-foreground mb-6">
              We've logged this error and will look into it.
            </p>
            <button
              onClick={() => reset()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
```

#### 2.4 Update Next.js Config
**File:** `next.config.mjs`

Add instrumentation hook:
```javascript
const nextConfig = {
  // ... existing config
  experimental: {
    instrumentationHook: true,
  },
};
```

#### 2.5 Remove Deprecated Files
```bash
rm sentry.server.config.ts
rm sentry.edge.config.ts
rm sentry.client.config.ts
```

**Acceptance Criteria:**
- ✅ `instrumentation.ts` created and functioning
- ✅ `global-error.tsx` catches React errors
- ✅ No Sentry configuration warnings in build
- ✅ Sentry dashboard receiving events correctly

---

## **PHASE 3: Receipt Printing System** (Day 3-4)

### Objective
Implement browser-based receipt printing with professional styling and offline support.

---

### 🧠 **PRINTING MECHANISM BRAINSTORM**

#### Option 1: Browser Window Print (Recommended ⭐)
**Approach:** Generate styled HTML receipt → Open in new window → Call `window.print()`

**Pros:**
- ✅ Works on all devices (desktop, tablet, mobile)
- ✅ No external dependencies or drivers
- ✅ Supports standard printers (thermal, laser, inkjet)
- ✅ Print preview available
- ✅ Can save as PDF
- ✅ Works offline

**Cons:**
- ❌ Requires user to click print dialog
- ❌ Browser print settings affect output
- ❌ Less control over exact formatting

**Best For:** General POS use, multi-device support, flexibility

---

#### Option 2: Thermal Printer (ESC/POS)
**Approach:** Use WebUSB/WebSerial API → Send ESC/POS commands directly to thermal printer

**Pros:**
- ✅ Fast printing (no dialog)
- ✅ Professional receipt format
- ✅ Silent printing (auto-cut)
- ✅ Common in retail POS

**Cons:**
- ❌ Requires compatible thermal printer
- ❌ Only works on Chrome/Edge (WebUSB support)
- ❌ Complex setup (printer drivers, permissions)
- ❌ Not mobile-friendly
- ❌ Additional hardware cost

**Best For:** Fixed POS terminals with dedicated thermal printers

---

#### Option 3: PDF Generation + Download
**Approach:** Generate PDF using jsPDF → Auto-download or open in new tab

**Pros:**
- ✅ Exact control over layout
- ✅ Can email or store receipts
- ✅ Works on all devices
- ✅ Professional appearance

**Cons:**
- ❌ Requires additional click to print PDF
- ❌ Slower than direct print
- ❌ File management overhead

**Best For:** Email receipts, record-keeping, archival

---

#### Option 4: Hybrid Approach (Best of All Worlds) ⭐⭐⭐
**Approach:** Offer multiple print methods based on device and user preference

```typescript
enum PrintMethod {
  BROWSER = 'browser',      // Default: window.print()
  THERMAL = 'thermal',      // ESC/POS via WebUSB
  PDF = 'pdf',              // Download PDF
  EMAIL = 'email',          // Email receipt
}
```

**Implementation:**
1. **Default:** Browser print with optimized thermal-style CSS
2. **Optional:** Connect thermal printer via settings
3. **Fallback:** PDF download if print fails
4. **Always Available:** Email receipt option

**Pros:**
- ✅ Maximum flexibility
- ✅ Works in all scenarios
- ✅ Progressive enhancement
- ✅ Future-proof

**Cons:**
- ❌ More complex codebase

---

### 📝 **RECOMMENDATION: Hybrid Approach**

**Phase 1 (Immediate):** Browser Print
- Implement styled HTML receipt with `@media print` CSS
- Optimize for thermal receipt format (80mm width)
- Add "Print" button that opens print dialog

**Phase 2 (Future):** Thermal Printer Support
- Add thermal printer connection in settings
- Implement ESC/POS commands for supported printers
- Auto-detect printer and use if available

**Phase 3 (Future):** PDF & Email
- Add "Download PDF" option
- Add "Email Receipt" option
- Store receipts in transaction history

---

### Tasks (Phase 1: Browser Print)

#### 3.1 Create Receipt Component
**File:** `components/receipts/ReceiptTemplate.tsx`

```typescript
'use client';

import { formatCurrency } from '@/lib/payment-config';
import { format } from 'date-fns';

interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
}

interface ReceiptData {
  transactionId: string;
  paymentId: string;
  date: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  payment: {
    method: string;
    methodDisplay: string;
    amount: number;
    received: number;
    change: number;
  };
}

interface ReceiptSettings {
  businessName: string;
  address?: string;
  phone?: string;
  email?: string;
  logo?: string;
  header?: string;
  footer?: string;
  showLogo?: boolean;
}

interface ReceiptTemplateProps {
  receipt: ReceiptData;
  settings: ReceiptSettings;
}

export function ReceiptTemplate({ receipt, settings }: ReceiptTemplateProps) {
  return (
    <div className="receipt-container">
      {/* Header */}
      <div className="receipt-header">
        {settings.showLogo && settings.logo && (
          <img src={settings.logo} alt="Logo" className="receipt-logo" />
        )}
        <h1 className="receipt-business-name">{settings.businessName}</h1>
        {settings.address && <p className="receipt-info">{settings.address}</p>}
        {settings.phone && <p className="receipt-info">{settings.phone}</p>}
        {settings.email && <p className="receipt-info">{settings.email}</p>}
        {settings.header && (
          <p className="receipt-custom-header">{settings.header}</p>
        )}
      </div>

      <div className="receipt-divider">= = = = = = = = = = = = = = = =</div>

      {/* Transaction Info */}
      <div className="receipt-meta">
        <p>Receipt #: {receipt.paymentId.slice(-8).toUpperCase()}</p>
        <p>Order #: {receipt.transactionId.slice(-8).toUpperCase()}</p>
        <p>Date: {format(new Date(receipt.date), 'PPpp')}</p>
      </div>

      <div className="receipt-divider">- - - - - - - - - - - - - - - -</div>

      {/* Items */}
      <table className="receipt-items">
        <thead>
          <tr>
            <th align="left">Item</th>
            <th align="center">Qty</th>
            <th align="right">Price</th>
            <th align="right">Total</th>
          </tr>
        </thead>
        <tbody>
          {receipt.items.map((item, index) => (
            <tr key={index}>
              <td>{item.name}</td>
              <td align="center">{item.quantity}</td>
              <td align="right">{formatCurrency(item.price)}</td>
              <td align="right">{formatCurrency(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="receipt-divider">- - - - - - - - - - - - - - - -</div>

      {/* Totals */}
      <div className="receipt-totals">
        <div className="receipt-total-row">
          <span>Subtotal:</span>
          <span>{formatCurrency(receipt.subtotal)}</span>
        </div>
        {receipt.tax > 0 && (
          <div className="receipt-total-row">
            <span>Tax:</span>
            <span>{formatCurrency(receipt.tax)}</span>
          </div>
        )}
        <div className="receipt-total-row receipt-grand-total">
          <span>TOTAL:</span>
          <span>{formatCurrency(receipt.total)}</span>
        </div>
      </div>

      <div className="receipt-divider">= = = = = = = = = = = = = = = =</div>

      {/* Payment */}
      <div className="receipt-payment">
        <div className="receipt-total-row">
          <span>Payment Method:</span>
          <span>{receipt.payment.methodDisplay}</span>
        </div>
        {receipt.payment.method === 'CASH' && (
          <>
            <div className="receipt-total-row">
              <span>Amount Received:</span>
              <span>{formatCurrency(receipt.payment.received)}</span>
            </div>
            {receipt.payment.change > 0 && (
              <div className="receipt-total-row receipt-change">
                <span>CHANGE:</span>
                <span>{formatCurrency(receipt.payment.change)}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      {settings.footer && (
        <>
          <div className="receipt-divider">- - - - - - - - - - - - - - - -</div>
          <div className="receipt-footer">
            <p>{settings.footer}</p>
          </div>
        </>
      )}

      <div className="receipt-thank-you">
        Thank you for your business!
      </div>
    </div>
  );
}
```

#### 3.2 Create Receipt Print Styles
**File:** `styles/receipt-print.css`

```css
/* Receipt Print Styles - Optimized for thermal printers (80mm) */

.receipt-container {
  font-family: 'Courier New', monospace;
  max-width: 80mm;
  margin: 0 auto;
  padding: 10mm;
  font-size: 12pt;
  line-height: 1.4;
}

.receipt-header {
  text-align: center;
  margin-bottom: 10pt;
}

.receipt-logo {
  max-width: 150px;
  height: auto;
  margin-bottom: 5pt;
}

.receipt-business-name {
  font-size: 16pt;
  font-weight: bold;
  margin: 5pt 0;
}

.receipt-info {
  font-size: 10pt;
  margin: 2pt 0;
}

.receipt-custom-header {
  font-size: 11pt;
  margin-top: 5pt;
  font-style: italic;
}

.receipt-divider {
  text-align: center;
  margin: 5pt 0;
  font-size: 10pt;
}

.receipt-meta {
  font-size: 10pt;
  margin: 5pt 0;
}

.receipt-meta p {
  margin: 2pt 0;
}

.receipt-items {
  width: 100%;
  border-collapse: collapse;
  margin: 5pt 0;
  font-size: 10pt;
}

.receipt-items th {
  border-bottom: 1px solid #000;
  padding-bottom: 3pt;
  font-weight: bold;
}

.receipt-items td,
.receipt-items th {
  padding: 3pt 2pt;
}

.receipt-totals {
  margin: 5pt 0;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  margin: 3pt 0;
  font-size: 11pt;
}

.receipt-grand-total {
  font-size: 13pt;
  font-weight: bold;
  border-top: 1px solid #000;
  border-bottom: 1px solid #000;
  padding: 5pt 0;
  margin-top: 5pt;
}

.receipt-payment {
  margin: 5pt 0;
}

.receipt-change {
  font-weight: bold;
  font-size: 12pt;
}

.receipt-footer {
  text-align: center;
  font-size: 10pt;
  margin: 5pt 0;
}

.receipt-thank-you {
  text-align: center;
  font-size: 12pt;
  font-weight: bold;
  margin-top: 10pt;
}

/* Print-specific styles */
@media print {
  body {
    margin: 0;
    padding: 0;
  }

  .receipt-container {
    padding: 5mm;
  }

  /* Hide everything except receipt */
  body * {
    visibility: hidden;
  }

  .receipt-container,
  .receipt-container * {
    visibility: visible;
  }

  .receipt-container {
    position: absolute;
    left: 0;
    top: 0;
  }

  /* Remove page breaks within receipt */
  .receipt-container {
    page-break-inside: avoid;
  }

  /* Optimize for thermal printer */
  @page {
    size: 80mm auto;
    margin: 0;
  }
}

/* Screen preview styles */
@media screen {
  .receipt-container {
    border: 1px dashed #ccc;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
}
```

#### 3.3 Create Print Service
**File:** `lib/receipt-print.ts`

```typescript
/**
 * Receipt Printing Service
 * Handles browser-based receipt printing with proper formatting
 */

import { ReceiptData } from '@/types/receipt';

export interface PrintOptions {
  autoClose?: boolean;
  delay?: number;
}

/**
 * Open receipt in new window and trigger print dialog
 */
export function printReceipt(
  receiptHTML: string,
  options: PrintOptions = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    const { autoClose = true, delay = 500 } = options;

    // Create new window for printing
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    
    if (!printWindow) {
      console.error('Failed to open print window - popup blocker?');
      resolve(false);
      return;
    }

    // Build complete HTML document
    const fullHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Receipt</title>
          <link rel="stylesheet" href="/styles/receipt-print.css">
          <style>
            body {
              margin: 0;
              padding: 0;
              background: white;
            }
          </style>
        </head>
        <body>
          ${receiptHTML}
          <script>
            // Wait for styles to load then print
            window.onload = function() {
              setTimeout(function() {
                window.print();
                ${autoClose ? 'window.close();' : ''}
              }, ${delay});
            };
            
            // Close on print dialog cancel/complete
            window.onafterprint = function() {
              ${autoClose ? 'window.close();' : ''}
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(fullHTML);
    printWindow.document.close();

    resolve(true);
  });
}

/**
 * Generate receipt HTML from data
 */
export function generateReceiptHTML(
  receipt: ReceiptData,
  settings: any
): string {
  // Use ReceiptTemplate component logic
  // This will be implemented using ReactDOMServer.renderToString
  // For now, return placeholder
  return '<div>Receipt HTML</div>';
}

/**
 * Download receipt as PDF (future enhancement)
 */
export async function downloadReceiptPDF(
  receipt: ReceiptData,
  settings: any
): Promise<void> {
  // TODO: Implement jsPDF generation
  console.warn('PDF download not yet implemented');
}

/**
 * Email receipt (future enhancement)
 */
export async function emailReceipt(
  receipt: ReceiptData,
  email: string
): Promise<void> {
  // TODO: Implement email API call
  console.warn('Email receipt not yet implemented');
}
```

#### 3.4 Update CashPaymentModal
**File:** `components/payment/CashPaymentModal.tsx`

Replace the `handlePrintReceipt` function (line 297-300):

```typescript
import { printReceipt } from '@/lib/receipt-print';
import ReactDOMServer from 'react-dom/server';
import { ReceiptTemplate } from '@/components/receipts/ReceiptTemplate';

const handlePrintReceipt = async () => {
  if (!paymentResult) return;

  try {
    // Fetch shop settings for receipt customization
    const settingsRes = await fetch('/api/settings/shop');
    const shopData = await settingsRes.json();

    const receiptSettings = {
      businessName: shopData.businessName || 'SyncPOS',
      address: shopData.address,
      phone: shopData.phone,
      email: shopData.email,
      logo: shopData.logo,
      header: shopData.receiptHeader,
      footer: shopData.receiptFooter,
      showLogo: shopData.showLogo ?? true,
    };

    // Generate receipt HTML
    const receiptHTML = ReactDOMServer.renderToString(
      <ReceiptTemplate
        receipt={paymentResult.receipt}
        settings={receiptSettings}
      />
    );

    // Print receipt
    const success = await printReceipt(receiptHTML, {
      autoClose: true,
      delay: 500,
    });

    if (success) {
      toast.success('Receipt sent to printer');
    } else {
      toast.error('Failed to open print window. Check popup settings.');
    }
  } catch (error) {
    console.error('Print error:', error);
    toast.error('Failed to print receipt');
  }
};
```

#### 3.5 Add Receipt Preview Feature
**File:** `components/receipts/ReceiptPreview.tsx`

```typescript
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ReceiptTemplate } from './ReceiptTemplate';
import { Printer, Download, Mail } from 'lucide-react';

interface ReceiptPreviewProps {
  receipt: any;
  settings: any;
}

export function ReceiptPreview({ receipt, settings }: ReceiptPreviewProps) {
  const [showPreview, setShowPreview] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setShowPreview(true)}>
        Preview Receipt
      </Button>

      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Receipt Preview</DialogTitle>
          </DialogHeader>

          <div className="max-h-[500px] overflow-auto border rounded p-4 bg-white">
            <ReceiptTemplate receipt={receipt} settings={settings} />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              PDF
            </Button>
            <Button size="sm">
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

**Acceptance Criteria:**
- ✅ Receipt prints in browser with professional format
- ✅ Optimized for thermal printer (80mm width)
- ✅ Works on desktop, tablet, and mobile
- ✅ Custom header/footer from shop settings
- ✅ Print preview available
- ✅ Graceful error handling

---

## **PHASE 4: Production Testing** (Day 5-6)

### Objective
Complete comprehensive production testing checklist before final deployment.

### Tasks

#### 4.1 Create Testing Script
**File:** `docs/deployment/TESTING_SCRIPT.md`

Structure for each test category with:
- [ ] Test steps
- [ ] Expected results
- [ ] Actual results
- [ ] Pass/Fail status
- [ ] Screenshots (if applicable)

#### 4.2 Test Categories

1. **Authentication & Access**
   - Login with Owner, Manager, Staff roles
   - Session persistence across page refreshes
   - Role-based access control

2. **Core POS Features**
   - Create transaction
   - Add/remove items
   - Apply discounts
   - Process cash payment
   - Process card payment (Stripe)
   - Print receipt

3. **Kitchen Display System**
   - View pending orders
   - Update order status
   - Complete orders
   - Real-time updates

4. **Inventory Management**
   - View inventory
   - Restock products
   - Low stock alerts
   - Inventory history logs

5. **Audit Logs**
   - View audit trails
   - Filter by date/user/action
   - Export logs (if available)

6. **Receipt Customization**
   - Edit header/footer
   - Toggle logo display
   - Save settings
   - Verify changes in printed receipt

#### 4.3 Performance Testing

**Metrics to Measure:**
- [ ] Page load times (all major routes)
- [ ] API response times
- [ ] Database query performance
- [ ] Concurrent user handling

**Tools:**
- Lighthouse (performance audit)
- Vercel Analytics
- Sentry Performance monitoring

#### 4.4 Error Handling Testing

**Scenarios:**
- [ ] Network failure during transaction
- [ ] Invalid payment amount
- [ ] Duplicate transaction attempts
- [ ] Unauthorized access attempts
- [ ] Invalid API requests

**Expected:**
- ✅ Graceful error messages
- ✅ No data corruption
- ✅ Proper error logging to Sentry

#### 4.5 Cross-Device Testing

**Devices:**
- [ ] Desktop (Chrome, Firefox, Safari)
- [ ] Tablet (iPad, Android)
- [ ] Mobile (iOS, Android)

**Focus Areas:**
- Responsive layout
- Touch interactions
- Print functionality
- Performance

**Acceptance Criteria:**
- ✅ All critical features tested and passing
- ✅ No blocking bugs
- ✅ Performance metrics within acceptable range
- ✅ Cross-device compatibility verified
- ✅ Testing checklist 100% complete with sign-off

---

## 📅 Timeline

| Phase | Duration | Start | End |
|-------|----------|-------|-----|
| Phase 1: Logging | 2 days | Day 1 | Day 2 |
| Phase 2: Sentry Config | 1 day | Day 2 | Day 2 |
| Phase 3: Receipt Printing | 2 days | Day 3 | Day 4 |
| Phase 4: Testing | 2 days | Day 5 | Day 6 |
| **TOTAL** | **6 days** | | |

---

## 🎯 Success Metrics

- [ ] Zero console.log in production build
- [ ] Zero Sentry configuration warnings
- [ ] Receipt printing success rate > 95%
- [ ] 100% test checklist completion
- [ ] Sentry receiving structured logs
- [ ] Production deployment stable for 48 hours

---

## 🚨 Risks & Mitigation

### Risk 1: Popup Blocker Prevents Receipt Printing
**Mitigation:** 
- Add user instruction to allow popups
- Provide fallback PDF download option
- Show clear error message with instructions

### Risk 2: Sentry Migration Breaks Existing Error Tracking
**Mitigation:**
- Test thoroughly in development
- Deploy to staging first
- Keep rollback plan ready

### Risk 3: Performance Degradation from Logging
**Mitigation:**
- Use appropriate log levels
- Sample traces in production (10%)
- Monitor Sentry quota usage

---

## 📝 Post-Implementation Checklist

- [ ] Update PENDING_TASKS.md
- [ ] Document all changes in CHANGELOG.md
- [ ] Update README with logging documentation
- [ ] Push changes to GitHub
- [ ] Deploy to Vercel staging
- [ ] Run full test suite
- [ ] Deploy to Vercel production
- [ ] Monitor Sentry dashboard for 48 hours
- [ ] Update PRODUCTION_SETUP.md

---

## 📚 References

- [Sentry Next.js Documentation](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Next.js Instrumentation](https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation)
- [Web Print API](https://developer.mozilla.org/en-US/docs/Web/API/Window/print)
- [ESC/POS Specification](https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/)

---

**Document Status:** ✅ Ready for Implementation  
**Reviewed By:** [Pending]  
**Approved By:** [Pending]
