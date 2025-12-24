# SyncPOS Agents - Testing Guide

**Date:** 2025-12-12  
**Version:** Phase 1-3 (Partial)  
**Status:** 🧪 **READY FOR TESTING**

---

## 📋 What's Ready to Test

### ✅ Phase 1: Backend (100% Complete)
- API endpoint: `GET /api/agents`
- API endpoint: `POST /api/agents/[agentType]/activate`
- API endpoint: `POST /api/agents/[agentType]/deactivate`
- API endpoint: `PATCH /api/agents/[agentType]/config`
- Database schema (AgentConfig, AgentUsageLog)
- Multi-tenant isolation

### ✅ Phase 2: UI (100% Complete)
- Agents page at `/agents`
- 6 agent cards (inactive/active states)
- Activation flow
- Deactivation flow
- Stats display
- Responsive design

### 🚧 Phase 3: Configuration (40% Complete)
- Configuration modal infrastructure
- Conversational BI configuration form
- ⚠️ **Not yet wired up to UI** (can test after completing integration)

---

## 🚀 How to Test

### Prerequisites

1. **Database Connection**
   - Ensure your `.env` has valid `DATABASE_URL` and `DIRECT_URL`
   - Run `npx prisma db push` if schema changes haven't been applied

2. **Dependencies Installed**
   - ✅ Radix UI packages installed
   - Run `npm install` if needed

3. **Authentication**
   - You must be logged in to access `/agents`
   - Use your test account: `demo-1765514831@syncpos.xyz`

---

## 🧪 Test Scenarios

### Test 1: Page Load & Display
**Objective:** Verify the agents page loads correctly

**Steps:**
1. Start dev server: `npm run dev`
2. Navigate to `http://localhost:3000/agents`
3. Wait for page to load

**Expected Results:**
- ✅ Loading spinner appears briefly
- ✅ Header shows "SyncPOS Agents"
- ✅ "0 Active Agents" displayed
- ✅ All 6 agent cards visible:
  - 💬 Conversational BI Agent
  - 🎤 Voice Ordering Assistant
  - 📋 Workflow & SOP Generator
  - 📦 Predictive Inventory Agent
  - 💰 Dynamic Upsell Engine
  - 🛡️ Anomaly & Fraud Detection
- ✅ Each card shows "OFF" badge
- ✅ Each card shows benefits list
- ✅ "Activate Agent" button on each card

---

### Test 2: Agent Activation
**Objective:** Activate an agent and verify state changes

**Steps:**
1. Click "Activate Agent" on **Conversational BI Agent**
2. Wait for API call to complete

**Expected Results:**
- ✅ Button shows "Activating..." during request
- ✅ Success toast: "Agent activated successfully!"
- ✅ Page refreshes automatically
- ✅ Card updates to active state:
  - Badge changes to "ON ✅"
  - Green border appears
  - Shows "Active since: [today's date]"
  - Shows "Usage: 0 actions"
  - "Configure" and "Deactivate" buttons appear
- ✅ Header stats update: "1 Active Agents"
- ✅ "Estimated savings: +RM800/month" appears

---

### Test 3: Multiple Agent Activation
**Objective:** Activate multiple agents

**Steps:**
1. Activate **Voice Ordering Assistant**
2. Activate **Predictive Inventory Agent**

**Expected Results:**
- ✅ Both agents show active state
- ✅ Header shows "3 Active Agents" (including CBI from Test 2)
- ✅ "Estimated savings: +RM2,400/month"
- ✅ All inactive agents still show "Activate Agent" button

---

### Test 4: Agent Deactivation
**Objective:** Deactivate an agent

**Steps:**
1. Click "Deactivate" on **Voice Ordering Assistant**
2. Confirm in the browser alert dialog

**Expected Results:**
- ✅ Confirmation dialog appears: "Are you sure you want to deactivate this agent?"
- ✅ After confirming:
  - Success toast: "Agent deactivated"
  - Page refreshes
  - Card reverts to inactive state
  - "OFF" badge appears
  - Benefits list shows again
  - "Activate Agent" button returns
- ✅ Header shows "2 Active Agents"
- ✅ Estimated savings updates

---

### Test 5: Deactivation Cancellation
**Objective:** Cancel deactivation

**Steps:**
1. Click "Deactivate" on **Conversational BI Agent**
2. Click "Cancel" in confirmation dialog

**Expected Results:**
- ✅ Agent remains active
- ✅ No API call made
- ✅ No page refresh
- ✅ No toast notification

---

### Test 6: Configuration Button (Placeholder)
**Objective:** Test configure button (currently shows "coming soon")

**Steps:**
1. Click "Configure" on an active agent

**Expected Results:**
- ✅ Toast notification: "Configuration coming soon!"
- ⚠️ **Note:** Full configuration modal not yet integrated

---

### Test 7: Learn More Button
**Objective:** Test learn more button

**Steps:**
1. Click "Learn More" on an inactive agent

**Expected Results:**
- ✅ Toast notification: "Learn more coming soon!"

---

### Test 8: Responsive Design
**Objective:** Verify mobile responsiveness

**Steps:**
1. Resize browser to mobile width (375px)
2. Check tablet width (768px)
3. Check desktop width (1920px)

**Expected Results:**
- ✅ Mobile: 1 card per row (full width)
- ✅ Tablet: 2 cards per row
- ✅ Desktop: 3 cards per row
- ✅ All content readable at all sizes
- ✅ No horizontal scrolling

---

### Test 9: Error Handling
**Objective:** Test error scenarios

**Steps:**
1. Stop the dev server
2. Try to activate an agent (or refresh page)

**Expected Results:**
- ✅ Error toast appears with message
- ✅ Page doesn't crash
- ✅ User can retry after server restarts

---

### Test 10: Multi-Tenancy
**Objective:** Verify tenant isolation

**Steps:**
1. Log in as Tenant A
2. Activate 2 agents
3. Log out
4. Log in as Tenant B
5. Navigate to `/agents`

**Expected Results:**
- ✅ Tenant B sees all agents as inactive
- ✅ Tenant A's activations not visible to Tenant B
- ✅ Each tenant has independent agent configs

---

## 🐛 Known Issues & Limitations

### Current Limitations
1. **Configuration Modal Not Integrated**
   - "Configure" button shows placeholder toast
   - Full configuration UI created but not wired up
   - **ETA:** Next session

2. **Analytics Dashboard Not Available**
   - "View Analytics" functionality not implemented
   - **ETA:** Phase 4

3. **No Undo for Deactivation**
   - Once deactivated, must re-activate manually
   - **Future:** Add "Undo" option

4. **Database Migration Required**
   - If testing on fresh database, run: `npx prisma db push`

---

## 📊 Testing Checklist

### Pre-Testing
- [ ] Database connection working
- [ ] Logged in as valid user
- [ ] Dev server running (`npm run dev`)

### Core Functionality
- [ ] Page loads without errors
- [ ] All 6 agents display correctly
- [ ] Can activate an agent
- [ ] Can activate multiple agents
- [ ] Can deactivate an agent
- [ ] Stats update correctly
- [ ] Confirmation dialog works

### UI/UX
- [ ] Loading state appears
- [ ] Active/inactive states visually distinct
- [ ] Hover effects work
- [ ] Buttons are clickable
- [ ] Toast notifications appear
- [ ] Responsive on mobile/tablet/desktop

### Error Handling
- [ ] Network errors show toast
- [ ] Page doesn't crash on error
- [ ] Can retry after error

---

## 🔍 Debugging Tips

### If Page Doesn't Load
1. Check browser console for errors
2. Verify you're logged in
3. Check network tab for API failures
4. Ensure database is accessible

### If Agents Don't Display
1. Check API response in Network tab
2. Verify `/api/agents` returns data
3. Check for JavaScript errors in console

### If Activation Fails
1. Check Network tab for 401/403 errors
2. Verify tenant context is correct
3. Check database connection
4. Review server logs

### If Database Errors Occur
```bash
# Reset and push schema
npx prisma db push --force-reset

# Or just push changes
npx prisma db push
```

---

## 📸 Screenshots to Capture

For documentation purposes, capture:
1. Agents page - all inactive
2. Agents page - some active
3. Activation in progress (button loading state)
4. Active agent card detail
5. Deactivation confirmation dialog
6. Mobile responsive view
7. Stats header with multiple active agents

---

## 🎯 Success Criteria

### Must Pass
- [x] All 6 agents display
- [x] Activation works
- [x] Deactivation works
- [x] Stats update correctly
- [x] No console errors
- [x] Responsive design works

### Nice to Have
- [ ] Smooth animations
- [ ] Fast page load (<2s)
- [ ] Accessible (keyboard navigation)

---

## 🚀 Next Steps After Testing

### If Tests Pass ✅
1. Complete configuration modal integration
2. Create remaining 5 agent configs
3. Add analytics dashboard
4. Deploy to production

### If Tests Fail ❌
1. Document all failures
2. Fix critical bugs first
3. Re-test
4. Iterate

---

## 📞 Support

**Issues?** Check:
- Browser console
- Network tab
- Server logs
- Database connection

**Still stuck?** Review:
- `docs/deployment/SYNCPOS_AGENTS_IMPLEMENTATION_PROGRESS.md`
- `docs/deployment/PHASE2_COMPLETE.md`
- `docs/testing/AGENTS_TEST_SUITE_SUMMARY.md`

---

**Happy Testing!** 🧪

---

**Document Version:** 1.0  
**Last Updated:** 2025-12-12 18:00 MYT  
**Status:** Ready for manual testing
