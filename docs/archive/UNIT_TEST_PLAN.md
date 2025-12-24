# 🧪 syncPos Unit Test Plan

**Created:** December 8, 2025  
**Framework:** Vitest (recommended for Next.js 14)  
**Coverage Target:** 80%+

---

## 📋 Overview

This document outlines the comprehensive unit test plan for syncPos POS application. Tests are organized by priority and domain.

---

## 🎯 Test Categories

### 1. **Utility Functions** (Priority: HIGH)
Location: `lib/`

| File | Functions to Test | Complexity |
|------|-------------------|------------|
| `lib/utils.ts` | `cn()`, utility helpers | Low |
| `lib/validation.ts` | Zod schemas, validators | Medium |
| `lib/api-error.ts` | Error handling, `handleApiError()` | Medium |
| `lib/api-auth.ts` | `requireAuth()`, `requireRole()` | Medium |
| `lib/email.ts` | `sendEmail()`, `sendVerificationEmail()`, `sendPasswordResetEmail()` | Medium |
| `lib/logger.ts` | Logging functions | Low |

### 2. **API Routes** (Priority: HIGH)
Location: `app/api/`

| Endpoint | HTTP Methods | Tests Needed |
|----------|--------------|--------------|
| `/api/auth/signup` | POST | Validation, user creation, duplicate check |
| `/api/auth/verify-email` | POST | Token validation, email verification |
| `/api/auth/reset-password` | POST | Token validation, password update |
| `/api/auth/forgot-password` | POST | Email send, token generation |
| `/api/product` | GET, POST | CRUD operations, validation |
| `/api/product/[id]` | GET, PATCH, DELETE | Individual product operations |
| `/api/transactions` | GET, POST | Transaction creation, listing |
| `/api/dashboard` | GET | Dashboard data aggregation |
| `/api/shopdata` | GET, POST, PUT | Shop settings CRUD |
| `/api/storage` | GET | Storage/inventory data |
| `/api/profit` | GET | Profit calculations |
| `/api/favorite` | GET, POST | Favorite products |
| `/api/restock` | POST | Stock updates |
| `/api/onsale` | GET, POST | Sale item management |

### 3. **Authentication** (Priority: CRITICAL)
Location: `lib/auth.ts`

| Test Case | Description |
|-----------|-------------|
| Valid credentials | User signs in successfully |
| Invalid email | Returns error |
| Invalid password | Returns error |
| Unverified email | Blocks sign-in with message |
| JWT token generation | Token contains correct claims |
| Session callback | Session has user id and role |

### 4. **Components** (Priority: MEDIUM)
Location: `components/`

| Component | Tests Needed |
|-----------|--------------|
| `auth/SignOutButton` | Click triggers sign out |
| `ui/Button` | Renders, disabled state, variants |
| `ui/Input` | Value change, validation display |
| `ui/Dialog` | Open/close behavior |
| `order/demo` | Transaction flow |
| `tableproduct/*` | Product table operations |
| `charts/*` | Chart rendering with data |

### 5. **Hooks & Context** (Priority: MEDIUM)
| Hook/Context | Tests Needed |
|--------------|--------------|
| `AuthProvider` | Session management |
| Custom hooks | State management |

---

## 🏗️ Test File Structure

```
__tests__/
├── unit/
│   ├── lib/
│   │   ├── utils.test.ts
│   │   ├── validation.test.ts
│   │   ├── api-error.test.ts
│   │   ├── api-auth.test.ts
│   │   ├── email.test.ts
│   │   └── logger.test.ts
│   ├── api/
│   │   ├── auth/
│   │   │   ├── signup.test.ts
│   │   │   ├── verify-email.test.ts
│   │   │   ├── reset-password.test.ts
│   │   │   └── forgot-password.test.ts
│   │   ├── product.test.ts
│   │   ├── transactions.test.ts
│   │   ├── dashboard.test.ts
│   │   └── shopdata.test.ts
│   └── components/
│       ├── ui/
│       │   ├── Button.test.tsx
│       │   ├── Input.test.tsx
│       │   └── Dialog.test.tsx
│       └── auth/
│           └── SignOutButton.test.tsx
├── integration/
│   ├── auth-flow.test.ts
│   ├── product-crud.test.ts
│   └── transaction-flow.test.ts
└── e2e/
    ├── signin.test.ts
    ├── signup.test.ts
    └── product-management.test.ts
```

---

## 📊 Test Coverage Goals

| Category | Target Coverage |
|----------|-----------------|
| **Utility Functions** | 95% |
| **API Routes** | 85% |
| **Authentication** | 95% |
| **Components** | 70% |
| **Overall** | 80% |

---

## 🔧 Required Setup

### Dependencies to Install:
```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event msw
```

### Configuration Files Needed:
1. `vitest.config.ts` - Main test configuration
2. `vitest.setup.ts` - Global test setup
3. `__mocks__/` - Module mocks (Prisma, Resend, etc.)

---

## 📝 Test Templates

### Unit Test Template (Utility Function):
```typescript
import { describe, it, expect } from 'vitest';
import { functionName } from '@/lib/utils';

describe('functionName', () => {
  it('should return expected result for valid input', () => {
    const result = functionName('input');
    expect(result).toBe('expected');
  });

  it('should handle edge cases', () => {
    expect(functionName('')).toBe('');
    expect(functionName(null)).toBeNull();
  });

  it('should throw error for invalid input', () => {
    expect(() => functionName(undefined)).toThrow();
  });
});
```

### API Route Test Template:
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/auth/signup/route';
import { NextRequest } from 'next/server';

// Mock Prisma
vi.mock('@/lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    verificationToken: {
      create: vi.fn(),
    },
  },
}));

describe('POST /api/auth/signup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create user with valid data', async () => {
    const request = new NextRequest('http://localhost/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        username: 'testuser',
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.message).toContain('created');
  });

  it('should return 400 for missing fields', async () => {
    const request = new NextRequest('http://localhost/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});
```

### Component Test Template:
```typescript
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByText('Click me')).toBeDisabled();
  });
});
```

---

## 🚀 Implementation Order

### Phase 1: Setup & Utilities (Day 1)
- [x] Create test plan
- [ ] Install dependencies
- [ ] Configure Vitest
- [ ] Create mock files
- [ ] Test `lib/utils.ts`
- [ ] Test `lib/validation.ts`

### Phase 2: API Authentication (Day 2)
- [ ] Test `lib/api-auth.ts`
- [ ] Test `lib/api-error.ts`
- [ ] Test `/api/auth/signup`
- [ ] Test `/api/auth/verify-email`
- [ ] Test `/api/auth/forgot-password`
- [ ] Test `/api/auth/reset-password`

### Phase 3: Core API Routes (Day 3)
- [ ] Test `/api/product`
- [ ] Test `/api/transactions`
- [ ] Test `/api/dashboard`
- [ ] Test `/api/shopdata`

### Phase 4: Components (Day 4)
- [ ] Test UI components
- [ ] Test auth components
- [ ] Test form components

### Phase 5: Integration Tests (Day 5)
- [ ] Auth flow integration
- [ ] Product CRUD integration
- [ ] Transaction flow integration

---

## 📈 Progress Tracker

| Phase | Status | Tests Written | Coverage |
|-------|--------|---------------|----------|
| Setup | ⏳ Pending | 0 | 0% |
| Phase 1 | ⏳ Pending | 0 | 0% |
| Phase 2 | ⏳ Pending | 0 | 0% |
| Phase 3 | ⏳ Pending | 0 | 0% |
| Phase 4 | ⏳ Pending | 0 | 0% |
| Phase 5 | ⏳ Pending | 0 | 0% |

---

## 🎯 Ready to Start?

Run this to set up testing:
```bash
# Install dependencies
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

---

**Next Step:** Shall I proceed with Phase 1 - Setup & Utilities?
