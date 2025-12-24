# Database Testing & Maintenance Guide

## 1. Maintenance Procedures

### Routine Maintenance
1.  **Schema Validation**: Run `npx prisma validate` after any schema changes.
2.  **Migration History**: Keep `prisma/migrations` checked into version control. Do not edit existing migration SQL files manually unless necessary.
3.  **Pruning**:
    - **Sessions**: Clean up expired `Session` records monthly.
    - **Verification Tokens**: Prune expired tokens daily.

### disaster Recovery
1.  **Backup**: Ensure your hosting provider (e.g., Vercel Postgres / Neon / Supabase) has PITR (Point-in-Time Recovery) enabled.
2.  **Restore Drill**: Once a quarter, restore a backup to a *staging* database to verify integrity.

## 2. Testing Strategy

### A. Unit Tests (Mocked)
- **Goal**: Verify logic without touching DB.
- **Tools**: `vitest`, `vi.mock`.
- **Scope**: Service functions, utility helpers (e.g., `lib/tenant.ts`).

### B. Integration Tests (Real DB)
*Critically important for Multi-Tenancy Safety*

To run real database tests:
1.  **Test Database**: Spin up a separate Postgres container or use a dedicated `TEST_DATABASE_URL`.
2.  **Seeding**: Use `prisma/seed-test-user.ts` to create Tenant A and Tenant B.
3.  **Isolation Check**:
    - Log in as Tenant A.
    - Create a Product.
    - Log in as Tenant B.
    - Attempt to query Tenant A's product.
    - **Expected**: Return 0 results or 403 Forbidden.

### C. Performance Testing
- **Goal**: Ensure indices are working.
- **Tools**: `k6` or custom scripts.
- **Scenario**:
    - Seed database with 10k products.
    - Run 50 concurrent requests to `GET /api/product?search=apple`.
    - Monitor Latency.

## 3. Database Organization

### File Structure
```
prisma/
├── schema.prisma       # Master schema
├── migrations/         # History
├── dbml/               # Visual diagrams (auto-generated)
└── seeds/              # Environment-specific seeds
    ├── staging.ts
    └── production.ts
```

### Naming Conventions
- **Tables**: PascalCase (Prisma default), singular (e.g., `ProductStock`).
- **Fields**: camelCase (e.g., `tenantId`).
- **Indices**: Explicit naming `[Table]_[Field]_idx`.

## 4. Troubleshooting
**Common Error**: `Transaction already closed`
- **Cause**: Long-running loops inside `$transaction`.
- **Fix**: Use `Promise.all` for concurrency or increase timeout config in `lib/db.ts`.

**Common Error**: `Foreign key constraint failed`
- **Cause**: Deleting a Tenant without cascading deletes configured, or creating data with invalid `tenantId`.
- **Fix**: Ensure `onDelete: Cascade` is set in `schema.prisma` for all tenant relations.
