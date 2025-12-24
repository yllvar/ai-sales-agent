# Remaining Prisma Client Fixes

## Files to Fix (8 remaining):

1. app/api/favorite/route.ts
2. app/api/product/route.ts
3. app/api/product/[id]/route.ts
4. app/api/storage/route.ts
5. app/api/transactions/route.ts
6. app/api/restock/route.ts
7. app/api/restock/[id]/route.ts
8. app/api/shopdata/[id]/route.ts

## Pattern Applied:

### Replace Import:
```typescript
// OLD
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// NEW
import prisma from '@/lib/prisma';
```

### Remove Disconnects:
```typescript
// Remove all instances of:
await prisma.$disconnect();

// And remove finally blocks containing only disconnect
```

## Status: Fixing in progress...
