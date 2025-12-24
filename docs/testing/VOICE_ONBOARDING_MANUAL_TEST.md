# 🧪 Voice Onboarding Agent - Manual Testing Guide

> **Version:** 1.0
> **Last Updated:** 2025-12-21
> **Environment:** Production (https://syncpos.my) or Local (http://localhost:3000)

---

## 📋 Pre-Test Checklist

Before starting manual tests, ensure:

- [ ] Browser: Chrome 88+ / Firefox 85+ / Safari 14+ / Edge 88+
- [ ] Microphone: Connected and working
- [ ] Network: Stable internet connection
- [ ] Environment: `NEXT_PUBLIC_GEMINI_API_KEY` is set
- [ ] Database: Accessible (check `/api/health`)
- [ ] Email Service: Resend API key configured

---

## 🎯 Test 1: User Clicks "Talk to Rina" from Landing Page

### Steps:
1. Navigate to homepage: `https://syncpos.my` or `http://localhost:3000`
2. Scroll to the Hero section
3. Locate the button: **"Interested? Talk with AI Rina Now"**
4. Click the button

### Expected Results:
- [ ] Button is visible and styled with purple gradient
- [ ] Button has microphone icon
- [ ] Modal opens with smooth animation
- [ ] Modal shows "Meet Rina 👋" intro screen
- [ ] Animated purple orb is visible
- [ ] "Start Conversation" button is visible
- [ ] "2 min chat" and "100% refundable" badges visible

### Screenshot Evidence:
```
[ ] Before click - Button visible in hero
[ ] After click - Modal open with intro state
```

---

## 🎯 Test 2: Voice Conversation Works Bidirectionally

### Steps:
1. Click "Start Conversation" button
2. Grant microphone permission when prompted
3. Wait for connection to establish
4. Speak: "Hello, I run a small restaurant in KL"
5. Listen for Rina's response
6. Continue conversation for 2-3 exchanges

### Expected Results:
- [ ] Browser prompts for microphone permission
- [ ] After permission granted, conversation starts
- [ ] User speech is transcribed (visible in transcript)
- [ ] Rina responds with audio (speakers play voice)
- [ ] Rina's response appears in transcript
- [ ] Visual indicators show when recording/speaking

### Test Phrases to Use:
```
User: "Hello, I run a small restaurant in KL"
Expected: Rina asks about business type or size

User: "We have about 5 staff members"
Expected: Rina asks about pain points or challenges

User: "Our biggest problem is managing inventory"
Expected: Rina acknowledges and may recommend a plan
```

### Screenshot Evidence:
```
[ ] Microphone permission prompt
[ ] Recording indicator active
[ ] Transcript showing user + Rina messages
```

---

## 🎯 Test 3: Rina Extracts Business Information Correctly

### Steps:
1. During conversation, mention:
   - Business type: "restaurant" / "cafe" / "retail"
   - Business size: "solo" / "small team" / "5 employees"
   - Location: "Kuala Lumpur" / "Penang" / "Johor"
   - Pain points: "inventory" / "staff scheduling" / "reporting"
2. Continue until Rina summarizes your information

### Expected Results:
- [ ] Rina correctly identifies business type
- [ ] Rina understands team size
- [ ] Rina acknowledges location
- [ ] Rina identifies pain points from conversation
- [ ] Information is used to personalize responses

### Data Extraction Verification:
| Mentioned | Rina Understood | ✓/✗ |
|-----------|-----------------|-----|
| Business Type | | |
| Team Size | | |
| Location | | |
| Pain Point 1 | | |
| Pain Point 2 | | |

---

## 🎯 Test 4: Rina Recommends Appropriate Plan

### Steps:
1. Complete a conversation with business details
2. When Rina makes a recommendation, note the plan
3. Verify the recommendation matches business size

### Expected Plan Recommendations:
| Business Size | Expected Plan | Actual Plan | Match? |
|---------------|---------------|-------------|---------|
| Solo (1 person) | STARTER | | |
| Small (2-5) | STARTER/PRO | | |
| Medium (6-20) | PRO | | |
| Large (21+) | PRO/ENTERPRISE | | |

### Expected Results:
- [ ] Rina mentions a specific plan (STARTER/PRO/ENTERPRISE)
- [ ] Rina explains why this plan suits the business
- [ ] Rina mentions the RM99 trial fee
- [ ] Recommendation matches business size

---

## 🎯 Test 5: Lead Capture Form Collects Email/Phone

### Steps:
1. Click "Done - Get My Recommendation" button
2. Form appears with input fields
3. Enter test data:
   - Email: `test-manual-[timestamp]@example.com`
   - Phone: `+60123456789`
   - Name (if available): `Test User`
4. Submit the form

### Test Cases:

#### 5a. Valid Data
- Email: `valid@test.com`
- Phone: `+60123456789`
- [ ] Form submits successfully
- [ ] Success screen appears

#### 5b. Invalid Email
- Email: `notanemail`
- [ ] Error message: "Please enter a valid email"
- [ ] Form does NOT submit

#### 5c. Invalid Phone
- Phone: `+1234567890` (non-Malaysian)
- [ ] Error message: "Please enter a valid Malaysian phone"
- [ ] Form does NOT submit

#### 5d. Empty Email
- Leave email empty
- [ ] Error message: "Email is required"
- [ ] Form does NOT submit

### Screenshot Evidence:
```
[ ] Form with validation errors
[ ] Form submitting (loading state)
[ ] Success screen after submission
```

---

## 🎯 Test 6: Lead is Stored in Database

### Steps:
1. Complete a successful form submission
2. Note the email used: `______________________`
3. Check database for the lead

### Verification Method:

#### Option A: Prisma Studio
```bash
npx prisma studio
# Navigate to Lead table
# Search for the email used
```

#### Option B: API Check
```bash
curl -X GET "https://syncpos.my/api/leads?email=test@example.com" \
  -H "Authorization: Bearer [admin-token]"
```

#### Option C: Database Query
```sql
SELECT * FROM "Lead" 
WHERE email = 'test-manual-[timestamp]@example.com'
ORDER BY "createdAt" DESC
LIMIT 1;
```

### Expected Lead Data:
| Field | Expected Value | Actual Value | Match? |
|-------|----------------|--------------|--------|
| email | test email | | |
| phone | +60123456789 | | |
| source | voice_rina | | |
| businessType | (from conversation) | | |
| businessSize | (from conversation) | | |
| createdAt | Recent timestamp | | |

---

## 🎯 Test 7: Sales Team Receives Notification Email

### Steps:
1. Complete a lead submission
2. Check the sales team email inbox
3. Verify email content

### Email Check:
- [ ] Email received at: `sales@syncpos.my` (or configured address)
- [ ] Subject contains lead information
- [ ] Body includes:
  - Lead email
  - Lead phone
  - Business type
  - Recommended plan
  - Source: "voice_rina"

### Alternative: Check Resend Dashboard
1. Go to https://resend.com/emails
2. Find the most recent email
3. Verify recipient, subject, and content

### Screenshot Evidence:
```
[ ] Email inbox showing notification
[ ] Email content with lead details
```

---

## 🎯 Test 8: User Can Start Paid Trial from Form

### Steps:
1. On the success screen, look for "Start Trial" button
2. Click the button
3. Verify redirect to Stripe checkout

### Expected Results:
- [ ] "Start Trial" or "Start Free Trial" button visible
- [ ] Button redirects to Stripe checkout
- [ ] Checkout shows RM99 trial fee
- [ ] Checkout pre-fills user email

### Stripe Checkout Verification:
- [ ] Amount: RM99.00
- [ ] Currency: MYR
- [ ] Description mentions syncPOS trial
- [ ] Email pre-populated from form

### Alternative (Test Mode):
If using Stripe test mode:
- Card: `4242 4242 4242 4242`
- Expiry: Any future date
- CVC: Any 3 digits

---

## 🎯 Test 9: Error States Are Handled Gracefully

### 9a. Microphone Permission Denied
1. Start conversation
2. When prompted, click "Block" or deny permission
3. Verify error handling

- [ ] Clear error message displayed
- [ ] "Try Again" button appears
- [ ] User can retry after changing settings

### 9b. Browser Not Supported
1. Open in IE11 or unsupported browser
2. Try to start conversation

- [ ] Warning message displayed
- [ ] Button disabled or shows alternative

### 9c. Network Error During Submission
1. Fill out lead form
2. Disconnect internet
3. Submit form

- [ ] Loading state visible
- [ ] Error message after timeout
- [ ] User can retry

### 9d. Modal Close Mid-Conversation
1. Start conversation
2. Click X or backdrop to close
3. Reopen modal

- [ ] Modal closes gracefully
- [ ] State resets on reopen
- [ ] No stuck audio/microphone

---

## 🎯 Test 10: All Automated Tests Pass

### Steps:
```bash
cd /Users/apple/POS-syarikat-papa
npm test -- --run
```

### Expected Results:
- [ ] All voice onboarding tests pass
- [ ] No test failures related to voice onboarding
- [ ] Coverage above 80% for critical paths

### Test Summary:
| Test Suite | Tests | Pass | Fail |
|------------|-------|------|------|
| phase2-rina-config | 31 | | |
| phase3-ui-components | 22 | | |
| integration-flow | 20 | | |
| comprehensive-modal | 45+ | | |
| comprehensive-api | 36+ | | |
| e2e-scenarios | 46+ | | |
| real-world-validation | 196 | | |

---

## 🎯 Test 11: Production Deployment Successful

### Steps:
1. Trigger deployment to Vercel
2. Wait for build completion
3. Verify deployment

### Deployment Checklist:
- [ ] Build completed without errors
- [ ] No TypeScript errors
- [ ] All environment variables set in Vercel
- [ ] Domain accessible: https://syncpos.my

### Production Smoke Test:
1. Navigate to https://syncpos.my
2. Repeat Tests 1-3 quickly
3. Verify modal opens and voice works

### Vercel Dashboard Check:
- [ ] Build status: ✓ Success
- [ ] Deploy time: < 5 minutes
- [ ] No runtime errors in logs

---

## 🎯 Test 12: Analytics Tracking Verified

### Steps:
1. Open browser DevTools (F12)
2. Go to Network tab
3. Filter by "analytics" or "gtag"
4. Perform actions and verify events

### Events to Verify:

| Action | Event Name | Tracked? |
|--------|------------|----------|
| Click "Talk to Rina" | voice_onboarding_button_clicked | |
| Modal opens | voice_onboarding_modal_opened | |
| Start conversation | voice_conversation_started | |
| End conversation | voice_conversation_ended | |
| Submit lead form | voice_lead_captured | |
| Start trial | voice_trial_started | |
| Close modal | voice_onboarding_modal_closed | |
| Error occurs | voice_onboarding_error | |
| Mic permission denied | voice_mic_permission_denied | |

### Console Log Verification:
Open DevTools Console and look for:
```
[VoiceAnalytics] voice_onboarding_button_clicked {...}
[VoiceAnalytics] voice_onboarding_modal_opened {...}
```

### Google Analytics Verification:
1. Go to GA4 Realtime
2. Trigger events
3. Verify events appear in dashboard

---

## 📊 Test Results Summary

### Date: _______________
### Tester: _______________

| Test | Description | Pass/Fail | Notes |
|------|-------------|-----------|-------|
| 1 | Click "Talk to Rina" | | |
| 2 | Voice bidirectional | | |
| 3 | Business info extraction | | |
| 4 | Plan recommendation | | |
| 5 | Lead form collection | | |
| 6 | Database storage | | |
| 7 | Sales email notification | | |
| 8 | Paid trial start | | |
| 9 | Error handling | | |
| 10 | Automated tests | | |
| 11 | Production deploy | | |
| 12 | Analytics tracking | | |

### Overall Status: [ ] PASS  [ ] FAIL

### Issues Found:
1. 
2. 
3. 

### Sign-off:
- Tester: _________________________ Date: _________
- Reviewer: ________________________ Date: _________

---

## 🐛 Bug Report Template

If issues are found, use this template:

```markdown
**Bug ID:** VOA-XXX
**Title:** [Brief description]
**Severity:** Critical / High / Medium / Low
**Test Case:** Test #X

**Steps to Reproduce:**
1. 
2. 
3. 

**Expected Result:**


**Actual Result:**


**Environment:**
- Browser: 
- OS: 
- URL: 

**Screenshots/Logs:**
[Attach here]
```

---

## 📝 Notes

- Use unique email addresses for each test run
- Clear browser cache between major test sections
- Test on mobile devices if time permits
- Record screen during voice tests for evidence
- Save all console logs for debugging
