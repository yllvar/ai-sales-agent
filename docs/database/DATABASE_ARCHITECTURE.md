# Database Architecture & Multi-Tenancy Design

## Overview
This application uses **PostgreSQL** configured with **Prisma ORM**. The architecture follows a **Shared Database, Shared Schema** multi-tenancy strategy, where data isolation is enforcing at the application level using a mandatory `tenantId` column on all business-critical tables.

## 1. Multi-Tenancy Strategy

### Pattern: Shared Database (Discriminator Column)
- **Implementation**: Every table containing tenant-specific data (e.g., `ProductStock`, `Transaction`, `Customer`) includes a `tenantId` column.
- **Tenant Entity**: The `Tenant` table serves as the root entity.
- **Isolation**: Queries must explicitly filter by `where: { tenantId: "..." }`.

### Constraints & Safety
- **Foreign Keys**: `tenantId` references `Tenant.id` with `onDelete: Cascade`. This ensures that if a tenant is deleted, all their data is wiped automatically.
- **Indices**: All tables have an index on `[tenantId]` or composite indices starting with `tenantId` (e.g., `[tenantId, createdAt]`) to ensure performant filtered queries.

## 2. Core Data Models

### Authentication & Identification
- **Tenant**: Represents a business entity. Uniquely identified by `slug` (subdomain-ready).
- **User**: Belongs to a single `Tenant` (via `tenantId`). Roles (`OWNER`, `MANAGER`, `CASHIER`) define access levels.

### Inventory System
- **ProductStock**: The source of truth for inventory. 
  - **Uniqueness**: `id` is unique globally, but logic typically dictates strict scoping by `tenantId`.
  - **Relations**: Linked to `InventoryLog` for audit trails.
- **Product**: A wrapper connecting `ProductStock` to `OnSaleProduct`. 
  - *Design Note*: The separation between `ProductStock` and `Product` (referencing `productId`) is an artifact of the schema that requires careful handling during transactions.

### Transaction Processor
- **Transaction**: The central sales record.
  - **Status**: Tracks `isPaid`, `isComplete`.
  - **Atomic Operations**: Financial data (`totalAmount`) must be calculated and stored atomically.
- **OnSaleProduct**: Application-level line items for a transaction.
- **Payment**: Tracks individual payment attempts, methods, and integrations (HitPay).

## 3. Critical Indices

To ensure performance as the dataset grows, the following indices are mandatory:

| Model | Index | Purpose |
|Str |Str |Str |
| `Tenant` | `[slug]` | Fast lookup for public store pages/APIs |
| `ProductStock` | `[tenantId, name]` | Search products within a store |
| `Transaction` | `[tenantId, createdAt]` | Dashboard sales reporting (time-range queries) |
| `Customer` | `[tenantId, phone]` | Quick lookups during checkout |

## 4. Maintenance & Operations

### Database Migrations
We use Prisma Migrate.
- **Create**: `npx prisma migrate dev --name <descriptive_name>`
- **Deploy**: `npx prisma migrate deploy` (for production)

### Backup Strategy (Recommended)
- **Frequency**: Daily full backups, transaction log archiving for point-in-time recovery.
- **Verification**: Periodic restore tests.

## 5. Security Checklist
1. **Always Filter**: Every Prisma query in API routes MUST include `where: { tenantId }`.
2. **Context Validation**: Use `getTenantContext()` to validate the user's session before performing DB operations.
3. **Transaction Safety**: Use `prisma.$transaction([])` for operations touching stock and sales simultaneously.

## 6. Known Risks & Mitigations
- **Developer Error**: If `tenantId` is omitted in a `findMany`, data leaks occur. 
  - *Mitigation*: Unit tests, code reviews, and potential middleware (Prisma Extensions) to enforce `tenantId` injection.
- **Race Conditions**: High-concurrency checkout.
  - *Mitigation*: Atomic database transactions and optimistic concurrency control (future phase).
