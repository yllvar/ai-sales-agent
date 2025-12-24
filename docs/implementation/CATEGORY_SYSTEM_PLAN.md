# Tenant-Specific Category System Implementation

**Document Version:** 1.2  
**Created:** 2025-12-12  
**Last Updated:** 2025-12-12  
**Status:** In Progress  

## ✅ Phase 1: Database Schema - COMPLETED
- [x] Added `Category` model with tenant relation
- [x] Added `categoryId` to `ProductStock` (nullable for backward compatibility)
- [x] Added `categories` relation to `Tenant`
- [x] Database synced with `prisma db push`
- [x] TypeScript types created in `types/category.ts`
- [x] Build verified passing

## ✅ Phase 2: Category API - COMPLETED
- [x] `GET /api/categories` - List all tenant categories with product count
- [x] `POST /api/categories` - Create new category with auto-increment sortOrder
- [x] `GET /api/categories/[id]` - Get single category
- [x] `PATCH /api/categories/[id]` - Update category (name, icon, image, sortOrder)
- [x] `DELETE /api/categories/[id]` - Soft delete + clear product categoryIds
- [x] `POST /api/categories/reorder` - Bulk update sortOrder via transaction
- [x] All endpoints enforce tenant isolation
- [x] Zod validation on all inputs
- [x] Build verified passing

## ✅ Phase 3: Category Management UI - COMPLETED
- [x] `/settings/categories` page created
- [x] `CategoryManager.tsx` - Main component with list and dialogs
- [x] `IconPicker.tsx` - Lucide icon picker with search
- [x] `CategorySettingsCard.tsx` - Settings page card with link
- [x] Add/Edit category dialogs with icon picker
- [x] Delete confirmation dialog
- [x] Reorder with up/down buttons (optimistic updates)
- [x] Build verified passing (165 kB for categories page)

## ✅ Phase 4: Product Form Integration - COMPLETED
- [x] `CategorySelect.tsx` - Reusable component that fetches tenant categories
- [x] Updated `sheetAdd.tsx` - Dynamic categories from API
- [x] Updated `sheetEdit.tsx` - Dynamic categories with categoryId support
- [x] Updated `lib/validation.ts` - Added optional categoryId to schemas
- [x] Updated `app/api/product/route.ts` - Save categoryId on create
- [x] Updated `app/api/product/[id]/route.ts` - Save categoryId on update
- [x] Build verified passing

## ✅ Phase 5: Digital Menu & POS Updates - COMPLETED
- [x] Updated `types/public-order.ts` - Added PublicCategory interface
- [x] Updated `lib/public-tenant.ts` - Include category in product queries
- [x] Updated `MenuInterface.tsx` - Dynamic categories with icons & sort order
- [x] Updated `lib/posDatabase.ts` - Added LocalCategory table (Dexie v2)
- [x] Updated `hooks/useCatalogSync.ts` - Sync categories to local DB
- [x] Updated `components/pos/ProductGrid.tsx` - Dynamic category tabs from Dexie
- [x] Fallback support for legacy `cat` field
- [x] Build verified passing

## ✅ Phase 6: Migration Helper - COMPLETED
- [x] Created `scripts/migrate-categories.ts` migration script
- [x] Supports `--dry-run` mode for preview
- [x] Supports `--tenant=ID` for single-tenant migration
- [x] Creates Category records from unique `cat` values
- [x] Maps legacy names to human-readable names (FOOD → "Food", DRINK → "Beverages")
- [x] Assigns default icons (utensils, coffee, laptop, shirt)
- [x] Updates products to link via categoryId
- [x] Successfully migrated 4 categories and 43 products

---

## Executive Summary

This document outlines the implementation plan for replacing the hardcoded `CatProduct` enum (`ELECTRO`, `DRINK`, `FOOD`, `FASHION`) with a flexible, tenant-specific category system. Each tenant will be able to create, edit, reorder, and optionally assign icons to their product categories.

---

## Current State Analysis

### Existing Implementation

| Component | Current State |
|-----------|---------------|
| **Database** | `CatProduct` enum with 4 hardcoded values |
| **ProductStock.cat** | `CatProduct` enum field |
| **Validation** | `lib/validation.ts` validates against enum |
| **Digital Menu** | Groups products by `product.cat` |
| **POS Terminal** | Filters products by `product.category` (Dexie) |
| **Product Forms** | Hardcoded dropdown options |

### Files Affected

```
prisma/schema.prisma          # Add Category model
lib/validation.ts             # Update category validation
lib/posDatabase.ts            # Update LocalProduct interface
hooks/useCatalogSync.ts       # Sync categories
components/tableproduct/      # Product forms
components/pos/ProductGrid.tsx
app/[storeSlug]/menu/         # Digital menu
app/(root)/settings/          # New category management
app/api/categories/           # New API routes
```

---

## Design Principles

1. **No Breaking Changes** - Existing `cat` field remains, new `categoryId` is optional
2. **Tenant Isolation** - Categories are strictly tenant-scoped
3. **Minimal UI Changes** - Enhance existing forms, don't rebuild
4. **Progressive Migration** - Products without `categoryId` fall back to `cat`
5. **No Over-Engineering** - Simple CRUD, no nested categories or complex hierarchies

---

## Phase 1: Database Schema

### Duration: 1 Session

### 1.1 Add Category Model

```prisma
// prisma/schema.prisma

model Category {
  id          String   @id @default(cuid())
  tenantId    String
  name        String               // "Appetizers", "Main Course"
  icon        String?              // Lucide icon name: "utensils", "coffee"
  image       String?              // URL to uploaded image (optional)
  sortOrder   Int      @default(0) // For custom ordering
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  products    ProductStock[]

  @@unique([tenantId, name])
  @@index([tenantId, sortOrder])
  @@index([tenantId, isActive])
}
```

### 1.2 Modify ProductStock

```prisma
model ProductStock {
  // ... existing fields ...
  
  categoryId  String?              // NEW: Optional FK to Category
  category    Category? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  
  cat         CatProduct           // KEEP: For backward compatibility
  
  @@index([categoryId])            // NEW index
}
```

### 1.3 Update Tenant Model

```prisma
model Tenant {
  // ... existing fields ...
  categories  Category[]           // NEW relation
}
```

### 1.4 Migration Command

```bash
npx prisma migrate dev --name add_category_model
```

### 1.5 Verification Checklist

- [ ] Migration runs without errors
- [ ] Existing products retain `cat` values
- [ ] New `categoryId` defaults to null
- [ ] Build passes: `npm run build`

---

## Phase 2: Category API

### Duration: 1 Session

### 2.1 API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List all categories for tenant |
| POST | `/api/categories` | Create new category |
| PATCH | `/api/categories/[id]` | Update category (name, icon, sortOrder) |
| DELETE | `/api/categories/[id]` | Soft delete (set isActive=false) |
| POST | `/api/categories/reorder` | Bulk update sortOrder |

### 2.2 File: `app/api/categories/route.ts`

```typescript
// GET: Fetch tenant categories
// POST: Create new category

export async function GET(req: NextRequest) {
  const { tenantId } = await getTenantContext(req);
  
  const categories = await db.category.findMany({
    where: { tenantId, isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      name: true,
      icon: true,
      image: true,
      sortOrder: true,
      _count: { select: { products: true } }
    }
  });
  
  return NextResponse.json(categories);
}

export async function POST(req: NextRequest) {
  const { tenantId } = await getTenantContext(req);
  const { name, icon, image } = await req.json();
  
  // Get max sortOrder for this tenant
  const maxOrder = await db.category.aggregate({
    where: { tenantId },
    _max: { sortOrder: true }
  });
  
  const category = await db.category.create({
    data: {
      tenantId,
      name,
      icon,
      image,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1
    }
  });
  
  return NextResponse.json(category, { status: 201 });
}
```

### 2.3 File: `app/api/categories/[id]/route.ts`

```typescript
// PATCH: Update category
// DELETE: Soft delete

export async function PATCH(req, { params }) {
  const { tenantId } = await getTenantContext(req);
  const { name, icon, image, sortOrder } = await req.json();
  
  const category = await db.category.update({
    where: { id: params.id, tenantId },
    data: { name, icon, image, sortOrder }
  });
  
  return NextResponse.json(category);
}

export async function DELETE(req, { params }) {
  const { tenantId } = await getTenantContext(req);
  
  await db.category.update({
    where: { id: params.id, tenantId },
    data: { isActive: false }
  });
  
  return NextResponse.json({ success: true });
}
```

### 2.4 File: `app/api/categories/reorder/route.ts`

```typescript
// POST: Bulk reorder categories

export async function POST(req: NextRequest) {
  const { tenantId } = await getTenantContext(req);
  const { orderedIds } = await req.json(); // ["cat_1", "cat_2", "cat_3"]
  
  await db.$transaction(
    orderedIds.map((id: string, index: number) =>
      db.category.update({
        where: { id, tenantId },
        data: { sortOrder: index }
      })
    )
  );
  
  return NextResponse.json({ success: true });
}
```

### 2.5 Verification Checklist

- [ ] GET returns empty array for new tenants
- [ ] POST creates category with auto-incrementing sortOrder
- [ ] PATCH updates only specified fields
- [ ] DELETE sets isActive=false (not hard delete)
- [ ] Reorder correctly updates multiple records
- [ ] All endpoints enforce tenantId isolation

---

## Phase 3: Category Management UI

### Duration: 1-2 Sessions

### 3.1 New Page: `/settings/categories`

**Location:** `app/(root)/settings/categories/page.tsx`

**Features:**
- List of categories with drag-to-reorder (DnD Kit or manual arrows)
- Add new category dialog
- Edit category inline or via dialog
- Delete with confirmation
- Product count badge per category

### 3.2 Component: `CategoryList.tsx`

```
┌────────────────────────────────────────────────────────────────┐
│  Categories                                    [+ Add Category]│
├────────────────────────────────────────────────────────────────┤
│  ☰  🍔  Appetizers                              12 products  ⋮ │
│  ☰  🍽️  Main Course                             24 products  ⋮ │
│  ☰  🍰  Desserts                                 8 products  ⋮ │
│  ☰  ☕  Beverages                               15 products  ⋮ │
└────────────────────────────────────────────────────────────────┘
     ↑                                                         ↑
   Drag handle                                           Dropdown menu
   for reorder                                           (Edit, Delete)
```

### 3.3 Icon Picker Component

**Options (choose ONE to avoid over-engineering):**

**Option A: Preset Icons List (Recommended)**
- Show grid of 20-30 common Lucide icons
- User clicks to select
- Examples: `utensils`, `coffee`, `shirt`, `laptop`, `gift`, `star`

**Option B: Text Input**
- User types Lucide icon name manually
- Show preview
- Simplest implementation

### 3.4 Add to Settings Navigation

Update `components/setting/setting.tsx` or create settings sidebar:

```typescript
const settingsNav = [
  { name: 'General', href: '/settings' },
  { name: 'Digital Menu', href: '/settings/tables' },
  { name: 'Categories', href: '/settings/categories' }, // NEW
];
```

### 3.5 Verification Checklist

- [ ] Categories list loads on page visit
- [ ] Add category creates and appears in list
- [ ] Edit updates name/icon immediately
- [ ] Delete removes from list (with confirmation)
- [ ] Drag reorder persists after refresh
- [ ] Icons render correctly
- [ ] Mobile-responsive layout

---

## Phase 4: Product Form Integration

### Duration: 1 Session

### 4.1 Update Product Creation Form

**File:** `components/tableproduct/components/btn/sheetAdd.tsx`

**Change:** Replace hardcoded category dropdown with dynamic fetch.

```typescript
// Before: Hardcoded
const categories = ['FOOD', 'DRINK', 'ELECTRO', 'FASHION'];

// After: Fetch from API
const { data: categories } = useSWR('/api/categories', fetcher);
```

### 4.2 Update Product Edit Form

**File:** `components/tableproduct/components/btn/sheetEdit.tsx`

Same changes as Add form.

### 4.3 Update Validation Schema

**File:** `lib/validation.ts`

```typescript
// Before
category: z.enum(['ELECTRO', 'DRINK', 'FOOD', 'FASHION'])

// After
categoryId: z.string().cuid().optional(),
category: z.enum(['ELECTRO', 'DRINK', 'FOOD', 'FASHION']).optional() // Keep for backwards
```

### 4.4 Update Product API

**File:** `app/api/product/route.ts` (POST)

```typescript
// Accept either categoryId or legacy cat
const data = {
  ...existingFields,
  categoryId: body.categoryId || null,
  cat: body.category || 'FOOD' // Fallback for legacy
};
```

### 4.5 Verification Checklist

- [ ] Product form shows tenant's categories
- [ ] New products save with categoryId
- [ ] Legacy products (cat only) still editable
- [ ] Validation accepts both systems

---

## Phase 5: Digital Menu & POS Updates

### Duration: 1 Session

### 5.1 Update Public Tenant Helper

**File:** `lib/public-tenant.ts`

```typescript
export async function getPublicProducts(tenantId: string) {
  return await db.productStock.findMany({
    where: { tenantId, stock: { gt: 0 } },
    include: {
      Product: true,
      category: { select: { id: true, name: true, icon: true, sortOrder: true } }
    },
    orderBy: [
      { category: { sortOrder: 'asc' } },
      { name: 'asc' }
    ]
  });
}
```

### 5.2 Update MenuInterface

**File:** `app/[storeSlug]/menu/components/MenuInterface.tsx`

```typescript
// Before: Derive from product.cat
const categories = Array.from(new Set(products.map(p => p.cat)));

// After: Use category objects
const categories = useMemo(() => {
  const catMap = new Map();
  products.forEach(p => {
    const cat = p.category || { id: p.cat, name: p.cat, sortOrder: 999 };
    catMap.set(cat.id, cat);
  });
  return Array.from(catMap.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}, [products]);
```

### 5.3 Update POS ProductGrid

**File:** `components/pos/ProductGrid.tsx`

Dexie local database needs category sync:

**File:** `hooks/useCatalogSync.ts`

```typescript
// Also sync categories to local DB
const categories = await axios.get('/api/categories');
await db.categories.bulkPut(categories.data);
```

### 5.4 Verification Checklist

- [ ] Digital menu shows categories in custom order
- [ ] Category icons appear (if using icons)
- [ ] Products without categoryId use fallback cat
- [ ] POS terminal filters by new categories

---

## Phase 6: Migration Helper (Optional)

### Duration: 0.5 Session

### 6.1 One-Time Migration Script

**File:** `scripts/migrate-categories.ts`

```typescript
// For each tenant:
// 1. Create Category records from unique `cat` values
// 2. Update ProductStock.categoryId to match

const tenants = await db.tenant.findMany();

for (const tenant of tenants) {
  const uniqueCats = await db.productStock.findMany({
    where: { tenantId: tenant.id },
    distinct: ['cat'],
    select: { cat: true }
  });
  
  for (let i = 0; i < uniqueCats.length; i++) {
    const catName = uniqueCats[i].cat;
    const category = await db.category.create({
      data: {
        tenantId: tenant.id,
        name: catName,
        sortOrder: i
      }
    });
    
    await db.productStock.updateMany({
      where: { tenantId: tenant.id, cat: catName as any },
      data: { categoryId: category.id }
    });
  }
}
```

---

## Testing Strategy

### Unit Tests

| Test | Location |
|------|----------|
| Category validation | `__tests__/unit/lib/validation.test.ts` |
| API response format | `__tests__/integration/categories.test.ts` |

### Integration Tests

| Test | Scenario |
|------|----------|
| Category CRUD | Create, read, update, delete flow |
| Product-Category Link | Assign category, verify display |
| Reorder Persistence | Reorder, refresh, verify order |

### E2E Tests

| Test | Flow |
|------|------|
| CAT-001 | Settings → Categories → Add → Verify in Product Form |
| CAT-002 | Reorder categories → Verify in Digital Menu |

---

## Rollback Plan

If issues arise:

1. **Schema Rollback:**
   ```bash
   npx prisma migrate resolve --rolled-back add_category_model
   ```

2. **Code Rollback:**
   - Revert to using `cat` field directly
   - Remove Category API routes
   - Remove Settings/Categories page

3. **Data:**
   - CategoryId is nullable, no data loss
   - Legacy `cat` field preserved

---

## Timeline Summary

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| 1. Schema | 1 session | None |
| 2. API | 1 session | Phase 1 |
| 3. Settings UI | 1-2 sessions | Phase 2 |
| 4. Product Forms | 1 session | Phase 2 |
| 5. Menu/POS | 1 session | Phase 4 |
| 6. Migration | 0.5 session | Phase 4 |

**Total: 5-7 sessions**

---

## Appendix A: Lucide Icon Suggestions

```typescript
const CATEGORY_ICONS = [
  // Food & Drink
  'utensils', 'coffee', 'pizza', 'sandwich', 'beer', 'wine', 'cake', 'ice-cream',
  // Fashion
  'shirt', 'shoe', 'glasses', 'watch', 'gem', 'crown',
  // Electronics
  'laptop', 'smartphone', 'headphones', 'tv', 'camera', 'gamepad',
  // General
  'shopping-bag', 'gift', 'star', 'heart', 'tag', 'box', 'package', 'store'
];
```

---

## Appendix B: Type Definitions

```typescript
// types/category.ts

export interface Category {
  id: string;
  name: string;
  icon?: string;
  image?: string;
  sortOrder: number;
  productCount?: number;
}

export interface CategoryFormData {
  name: string;
  icon?: string;
  image?: string;
}
```

---

## Sign-Off

- [ ] Reviewed by: _______________
- [ ] Approved for implementation: _______________
- [ ] Start Date: _______________
