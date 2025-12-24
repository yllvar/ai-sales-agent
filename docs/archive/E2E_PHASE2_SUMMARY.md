# Phase 2: Product Management E2E Tests

## Status: COMPLETE
**Pass Rate:** 100% (4/4 tests passing)

## Implemented Scenarios
1.  ✅ **PROD-001: Add Product**
    - Verifies full flow: Sheet open, Select usage, Submit, Search, Verify Row.
2.  ✅ **PROD-002: Edit Product**
    - Verifies: Search existing, Open dropdown, Open edit sheet, Update fields, Save, Verify updates.
3.  ✅ **PROD-003: Delete Product**
    - Verifies: Search existing, Open dropdown, Delete with confirmation, Verify removal.
4.  ✅ **PROD-005: Validation**
    - Verifies: Empty submission errors.

## Key Technical Decisions
- **Robust Selectors:** Switched to `aria-haspopup="true"` for dropdown triggers to avoid SVG class ambiguity.
- **Handling Delays:** Added explicit 2s wait after search logic to account for the 1s skeleton loading simulation in `TableBody.tsx`.
- **Force Clicks:** Used `force: true` for overlay-prone elements (toasts, menus).
- **Timeouts:** Increased test suite timeout to 180s to accommodate creating fresh test data for every scenario involving multiple async steps.

## Next Steps
- Consider setting up global teardown to clean up any leftover products if tests crash.
- Move to Phase 3: Order Processing Tests.
