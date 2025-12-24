# Phase 4 Technical Specification: AI UX & Visualization

**Version:** 1.0 (Draft)  
**Date:** 2025-12-13  
**Status:** Ready for Implementation

---

## 1. Overview
This document outlines the engineering plan for **Phase 4**, focusing on transforming the text-based AI experience into a rich, interactive application. We will leverage the structured data returned by our existing Agents (`BI_ANALYTICS`, `INVENTORY_FORECAST`, etc.) to render Charts, Tables, and Downloadable assets directly in the chat interface.

**Key Objectives:**
1.  **Visualize Data:** Replace/Augment dry text summaries with Bar Charts and Data Tables.
2.  **Perceived Performance:** Use "Skeletal UI" to mask latency.
3.  **Utility:** Enable export of generated content (SOPs).

---

## 2. Architecture: Client-Side Tool Rendering

The Vercel AI SDK provides `toolInvocations` in the message object. Currently, we only show a "Loading/Success" badge. We will upgrade this to conditionally render UI components based on the `toolName` and `result`.

### 2.1 Component Structure
We will introduce a new `components/ai/` directory.

```
components/ai/
├── tool-renderer.tsx       # Main dispatcher
├── charts/
│   ├── sales-trend.tsx     # Recharts implementation
│   └── inventory-bar.tsx 
├── tables/
│   ├── stock-table.tsx     # Shadcn Table
│   └── menu-grid.tsx
└── skeletons/
    ├── chart-skeleton.tsx
    └── table-skeleton.tsx
```

### 2.2 Data Flow
`Page.tsx` -> `MessageToolCalls` -> `ToolRenderer` -> `SpecificComponent`

If `toolInvocation.state === 'result'`, `ToolRenderer` passes `invocation.result` to the specific component.

---

## 3. Task 4.1: Rich Data Visualization

### Feature A: Sales Analytics (Charts)
**Tool:** `getSalesSummary`, `getHistoricalSales`  
**Visualization:** Bar Chart (Revenue vs Date)  
**Library:** `recharts` (Standard in Shadcn ecosystem)

**Implementation Snippet:**
```tsx
// components/ai/charts/sales-trend.tsx
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"

export function SalesTrendChart({ data }: { data: any[] }) {
  return (
    <div className="h-[200px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
          <Bar dataKey="revenue" fill="#f97316" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
```

### Feature B: Inventory Tables
**Tool:** `getInventoryLevel`, `checkStock`  
**Visualization:** DataTable with "Status" badges (Low Stock = Red).  
**Implementation:** Use `components/ui/table`.

---

## 4. Task 4.2: Loading Skeletons & Streaming

### Contextual Skeletons
Instead of a generic spinner, we will show what the AI is "preparing".

**Logic:**
- If `toolName === 'getSalesSummary'` && `state === 'call'`, render `<ChartSkeleton />`.
- If `agentType === 'SOP_GENERATOR'`, render `<DocumentSkeleton />`.

**Implementation:**
Modify `ToolCallIndicator` in `page.tsx` to accept a `renderSkeleton` prop or determine it internally.

### Markdown Optimization
Current `messages.map` re-renders frequently.
**Action:** Extract `MemoizedReactMarkdown` using `React.memo` to prevent flickering during streaming.

---

## 5. Task 4.3: SOP Export (PDF)

**Agent:** `SOP_GENERATOR`  
**Trigger:** When a message contains "SOP" or "Procedure" keywords, or specifically when `generateSOP` tool completes.

**Architecture:** Client-side generation.
1. Render the Markdown SOP into a hidden `div` with print styles.
2. Use `html2canvas` + `jspdf` to capture and download.

**Snippet:**
```tsx
const generatePDF = async () => {
    const element = document.getElementById('sop-content');
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF();
    pdf.addImage(imgData, 'PNG', 0, 0);
    pdf.save("SOP.pdf");
};
```

---

## 6. Implementation Stages

| Stage | Focus | Components | Est Time |
|---|---|---|---|
| **Step 1** | **Setup** | Install `recharts`, create folder structure | 30m |
| **Step 2** | **Tool Logic** | Implement `ToolRenderer` dispatcher | 45m |
| **Step 3** | **Visuals** | Create Charts & Tables for Sales/Stock | 2h |
| **Step 4** | **PDF** | Implement Export Feature | 1.5h |
| **Step 5** | **Polish** | Add Skeletons & Markdown memoization | 1h |

**Total Estimate:** ~5-6 Hours
