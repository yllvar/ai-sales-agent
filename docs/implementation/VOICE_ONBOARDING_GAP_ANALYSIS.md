# 🔍 Voice Onboarding Agent - Gap Analysis Report

> **Date:** 2025-12-21
> **Status:** Investigation Complete
> **Priority:** HIGH - Critical gaps blocking voice interaction

---

## 🚨 Executive Summary

The Voice Onboarding Agent (Rina) is **not functioning as intended**. The modal appears, but:
1. GeminiLive connects in the background (console logs show connection)
2. **No visible voice interaction UI** is displayed
3. Users cannot start/stop recording
4. Users cannot see transcripts
5. No indication of what to do after opening the modal

---

## 🔴 Critical Gaps

### Gap 1: GeminiLive Component Not Rendering Properly
**Status:** CRITICAL

**Problem:**
- GeminiLive uses `absolute` positioning for controls
- Inside the modal's fixed-height container, the controls are positioned off-screen
- The component expects a full-screen or large container to work

**Evidence:**
```jsx
// GeminiLive.tsx line 1058-1059
<div className="absolute bottom-8 md:bottom-12 left-1/2 -translate-x-1/2 ...">
```

This positions controls at absolute bottom, but the modal container has `min-h-[300px]`.

**Solution Options:**
1. Create a custom voice component for the modal (recommended)
2. Modify GeminiLive to work in smaller containers
3. Use GeminiLive's internal state externally via props

---

### Gap 2: No Recording Start Button Visible
**Status:** CRITICAL

**Problem:**
- The Start Recording button exists in GeminiLive but is not visible
- Users see only an empty dark area

**Evidence:**
- Screenshot shows empty `bg-black/30` container
- Console shows "Session Opened" but no visual feedback

**Solution:**
- Need visible "Start" button or auto-start recording
- Add visual indicator (animated orb) that responds to recording state

---

### Gap 3: No Transcript Display
**Status:** HIGH

**Problem:**
- GeminiLive has transcript display but it's not visible in modal
- Users can't see what they said or what Rina said

**Evidence:**
- GeminiLive lines 1020-1055 have transcript UI
- Modal container is too small to show it

**Solution:**
- Extract transcript component
- Show real-time transcript in modal

---

### Gap 4: GeminiLive Uses syncPOS Agent, Not Rina
**Status:** HIGH

**Problem:**
- GeminiLive uses the general syncPOS system prompt
- It does NOT use Rina's onboarding-specific prompt
- Conversation won't be focused on lead qualification

**Evidence:**
```jsx
// VoiceOnboardingModalSimple.tsx line 291
<GeminiLive />  // No custom prompt passed
```

GeminiLive doesn't accept `systemPrompt` as a prop.

**Solution:**
- Create dedicated OnboardingGeminiLive component
- Or modify GeminiLive to accept custom system prompt

---

### Gap 5: No Function Calling for Data Extraction
**Status:** HIGH

**Problem:**
- Original OnboardingVoiceAgent had function calling for:
  - `capture_lead_info` - extract business details
  - `show_demo` - trigger demo
  - `request_callback` - schedule callback
- Current GeminiLive doesn't have these tools

**Evidence:**
- GeminiLive has voice ordering tools, not onboarding tools
- Lead data won't be captured from conversation

**Solution:**
- Add onboarding-specific function declarations
- Handle function calls to extract lead data

---

### Gap 6: Lead Data Not Captured from Conversation
**Status:** HIGH

**Problem:**
- No mechanism to extract businessType, size, painPoints from voice
- Lead form has empty default values
- All conversation insights are lost

**Evidence:**
- VoiceOnboardingModalSimple line 51:
  ```jsx
  const [leadData, setLeadData] = useState<LeadData>({});
  ```
- leadData is never updated from conversation

**Solution:**
- Implement function calling to capture lead info
- Or parse transcript for business keywords

---

## 🟡 Medium Priority Gaps

### Gap 7: No Auto-Recording on Modal Open
**Problem:**
- User must manually find and click record button
- UX should be "seamless voice conversation"

**Solution:**
- Auto-start recording 2 seconds after modal opens
- Or show prominent "Tap to Talk" button

---

### Gap 8: No Visual Feedback During Conversation
**Problem:**
- No animated orb showing AI is speaking/listening
- No waveform visualization
- Modal looks "frozen"

**Solution:**
- Add animated voice orb (like the intro screen)
- Implement audio visualization

---

### Gap 9: No Error Handling in GeminiLive
**Problem:**
- If Gemini connection fails, no user-friendly message
- Console shows errors but user sees blank screen

**Solution:**
- Pass error state from GeminiLive to parent
- Show retry button on failure

---

### Gap 10: Trial Start Not Implemented
**Problem:**
- Success screen has "Done" button only
- No "Start Trial" → Stripe checkout flow

**Evidence:**
- SuccessState component (line 308-337) only has `onClose`
- No Stripe integration

**Solution:**
- Add Stripe checkout link to success screen
- Pass leadId to checkout session

---

## 🟢 Low Priority Gaps

### Gap 11: Analytics Not Firing for All Events
**Problem:**
- Analytics utilities exist but may not be called
- Need to verify all events are tracked

### Gap 12: Sales Notification Email Not Implemented
**Problem:**
- Lead is captured but sales email not sent
- Need to verify Resend integration on lead capture

### Gap 13: HTTPS Required for Microphone
**Problem:**
- Microphone API requires HTTPS in production
- Local HTTP works but production needs secure context

---

## 📋 Solution Architecture

### Recommended Approach: Create Dedicated Onboarding Voice Component

```
VoiceOnboardingModalSimple
├── IntroState (existing, OK)
├── ConversationState
│   └── OnboardingGeminiLive (NEW)
│       ├── Uses Rina system prompt
│       ├── Has onboarding function tools
│       ├── Renders visible UI controls
│       ├── Shows transcript
│       └── Emits leadData when captured
├── LeadCaptureForm (existing, needs data)
└── SuccessState (needs Stripe link)
```

### Component: OnboardingGeminiLive

```typescript
interface OnboardingGeminiLiveProps {
    onLeadDataCaptured: (data: LeadData) => void;
    onConversationEnd: () => void;
    onError: (error: string) => void;
}

// Features:
// 1. Uses Rina's system prompt
// 2. Has capture_lead_info function tool
// 3. Renders compact UI for modal
// 4. Auto-starts recording
// 5. Shows real-time transcript
// 6. Animated voice orb
```

---

## 🛠️ Implementation Tasks

### Priority 1: Fix Voice UI (MUST DO)
- [ ] Create `OnboardingGeminiLive` component
- [ ] Implement visible record/stop buttons
- [ ] Add animated voice orb
- [ ] Show real-time transcript
- [ ] Auto-start recording after intro

### Priority 2: Implement Rina's Logic
- [ ] Use Rina's system prompt
- [ ] Add function calling for lead capture
- [ ] Extract business info from conversation
- [ ] Pass lead data to form

### Priority 3: Complete Flow
- [ ] Add Stripe checkout to success screen
- [ ] Implement sales notification email
- [ ] Verify analytics tracking
- [ ] Test end-to-end flow

### Priority 4: Polish
- [ ] Add error states
- [ ] Add loading states
- [ ] Mobile responsiveness
- [ ] Cross-browser testing

---

## ⏱️ Estimated Effort

| Task | Effort | Priority |
|------|--------|----------|
| OnboardingGeminiLive component | 3-4 hours | P1 |
| Rina prompt + function calling | 2 hours | P2 |
| Lead data flow | 1 hour | P2 |
| Stripe checkout link | 1 hour | P3 |
| Sales email | 30 mins | P3 |
| Testing & polish | 2 hours | P4 |
| **Total** | **~10 hours** | |

---

## 🎯 Immediate Next Steps

1. **Create OnboardingGeminiLive component**
   - Copy relevant code from GeminiLive
   - Use Rina's system prompt
   - Compact UI for modal
   - Visible controls

2. **Test voice interaction**
   - Verify recording works
   - Verify AI responds
   - Verify transcript displays

3. **Implement function calling**
   - Add capture_lead_info tool
   - Extract data on function call
   - Pass to lead form

4. **Complete success flow**
   - Add Stripe checkout
   - Add trial start button

---

## 📝 Notes

- The original `OnboardingVoiceAgent.tsx` had correct architecture but was incorrectly implemented as React.FC
- The simplification to use GeminiLive directly broke the onboarding-specific features
- Need a middle ground: simpler than original, but more featured than current

---

**Report prepared by:** Antigravity AI
**Next review:** After OnboardingGeminiLive implementation
