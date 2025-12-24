# 📚 Testing Guide & Troubleshooting

## Overview
This guide provides a **step‑by‑step workflow** for running the test suite, interpreting failures, and fixing common issues across the POS‑Syarikat‑Papa codebase. It is designed for developers of all experience levels and follows the **premium design aesthetic** (clear headings, concise sections, and visual cues).

---

## 1️⃣ Running the Test Suite
```bash
# From the project root
npm test --silent
```
- The command runs **Vitest** in silent mode, outputting a concise summary.
- Use `npm run test:watch` (defined in `package.json`) for continuous feedback while developing.

---

## 2️⃣ Interpreting the Output
- **PASS** – ✅ Test succeeded.
- **FAIL** – ❌ See the stack trace; the line number points to the failing assertion.
- **QUEUED** – ⏳ Test waiting for async operations; may indicate a missing `await`.

---

## 3️⃣ Common Failure Categories & Fixes
### 3.1 API Route Errors (500 → 200)
**Symptoms**: Tests expecting `200` receive `500`.
**Root Causes**:
- Missing or mismatched Prisma mock (`mockPrisma` not returning expected shape).
- New request payload (e.g., `image` field) not accounted for in mocks.
**Fix**:
1. Open the relevant route file (e.g., `pages/api/dashboard/route.ts`).
2. Verify the **try/catch** block returns `res.status(200).json(...)` on success.
3. Update the test mock to include any new fields:
   ```ts
   mockPrisma.dashboard.findUnique.mockResolvedValue({ /* expected data */ });
   ```
4. Re‑run the test.

---

### 3.2 Staff Invitation Endpoint
**Symptoms**: Expected `201/400/403` become `500`.
**Typical Issues**:
- Validation schema not imported in the test environment.
- Missing environment variables (`NEXT_PUBLIC_*`).
- New `image` handling added to the request body.
**Fix**:
- Mock `prisma.staffInvitation.create` and related queries.
- Ensure the request body matches the API signature.
- Add `process.env.NEXT_PUBLIC_...` stubs in the test `beforeAll`.

---

### 3.3 UI Component Validation (CategoryManager)
**Symptoms**: `toast.error` not called for empty name.
**Cause**: Validation moved from UI to API; the component now shows inline error instead of toast.
**Solution**:
- Update the test to check for the inline `<p class="text‑destructive">` element:
  ```ts
  expect(screen.getByText('Category name is required')).toBeInTheDocument();
  ```
- Keep the toast for server‑side errors only.

---

### 3.4 State‑Dependent Components (CartSidebar, PosTerminal)
**Symptoms**: `state.heldOrders` is `undefined` causing crashes.
**Fix**:
1. Ensure the component receives a **default state** via a provider or mock:
   ```ts
   const mockState = { heldOrders: [] };
   render(<CartSidebar state={mockState} />);
   ```
2. Add a defensive guard in the component (already present in production) and update tests accordingly.

---

### 3.5 Filtering & Category Buttons (ProductGrid)
**Symptoms**: `screen.getByRole('button', { name: /FOOD/i })` fails.
**Cause**: Category button text changed (e.g., now uses an icon only).
**Fix**:
- Query by `aria-label` if the button now has one:
  ```ts
  screen.getByRole('button', { name: 'Food' })
  // or
  screen.getByLabelText('Food')
  ```
- Update the component to include `aria-label` for accessibility.

---

## 4️⃣ Updating Mocks
- All API tests use **`vi.mock('@/server/prisma')`**. Ensure the mock returns the same shape as the real Prisma client.
- When you add new fields (e.g., `image`), extend the mock objects accordingly.
- Example mock update:
  ```ts
  vi.mock('@/server/prisma', () => ({
    staffInvitation: {
      create: vi.fn().mockResolvedValue({ id: 'inv-1' }),
      // include new fields here
    },
    // other models …
  }));
  ```

---

## 5️⃣ Workflow: Run & Verify Tests
Create a workflow file to automate the process.
```markdown
---
description: Run test suite and generate a failure report
---
1. Install dependencies (`npm ci`).
2. Run `npm test --silent`.
3. If failures > 0, output a markdown report summarising each failing test.
4. // turbo-all
5. Commit any updated snapshots.
```
Save this as **`.agent/workflows/run_tests.md`**.

---

## 6️⃣ Best Practices
- **Keep tests deterministic**: mock all external services (Prisma, external APIs, `axios`).
- **Validate UI accessibility**: use `aria-label` for interactive elements; tests should rely on these labels.
- **Separate concerns**: UI validation (inline messages) vs. server validation (toast). Update tests to reflect the correct source.
- **Run tests locally before pushing**: `npm run test:watch` helps catch regressions early.

---

## 7️⃣ Quick Checklist Before PR
- [ ] All API mocks updated for new payload fields.
- [ ] UI tests assert on visible error messages, not toast, where appropriate.
- [ ] State providers are mocked for components that depend on context.
- [ ] `npm test` passes with **0 failures**.
- [ ] Documentation (`TESTING_GUIDE.md`) reflects any new changes.

---

*Happy testing! 🎉*
