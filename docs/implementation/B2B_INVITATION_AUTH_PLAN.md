# B2B Invitation-Only Authentication Plan

**Document Version:** 1.0  
**Created:** 2025-12-12  
**Status:** Planning / Brainstorm  

---

## Table of Contents

1. [Business Model Overview](#business-model-overview)
2. [User Journey Flows](#user-journey-flows)
3. [Account Lifecycle](#account-lifecycle)
4. [Email Communications](#email-communications)
5. [Role & Permission Matrix](#role--permission-matrix)
6. [Technical Components](#technical-components)
7. [Integration Points](#integration-points)
8. [Edge Cases & Error Handling](#edge-cases--error-handling)
9. [Security Considerations](#security-considerations)
10. [Open Questions](#open-questions)
11. [Implementation Phases](#implementation-phases)

---

## Business Model Overview

### Core Principle

> **No public signup.** Every user in the system is invited - either by an admin (for tenant owners) or by tenant owners/managers (for staff).

### User Acquisition Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                     B2B SALES-ASSISTED FLOW                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [Prospect] ────► [Sales Contact] ────► [Demo/Trial Discussion]     │
│                                                │                    │
│                                                ▼                    │
│                                    [Subscription Payment]           │
│                                                │                    │
│                                                ▼                    │
│                                    [Admin Creates Tenant]           │
│                                                │                    │
│                                                ▼                    │
│                                    [Owner Receives Welcome Email]   │
│                                         (with login link)           │
│                                                │                    │
│                                                ▼                    │
│                                    [Owner Sets Password]            │
│                                                │                    │
│                                                ▼                    │
│                                    [Owner Invites Staff]            │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Key Characteristics

| Aspect | Description |
|--------|-------------|
| **Signup** | No public signup form |
| **Account Creation** | Admin-initiated only |
| **Payment** | Before account creation (sales-assisted) |
| **First Login** | Via email invitation with set-password link |
| **Staff Addition** | Owner/Manager invites via email |
| **Authentication** | Email + Password only (no OAuth) |

---

## User Journey Flows

### Journey 1: New Tenant Owner (Sales-Assisted)

```
┌─────────────────────────────────────────────────────────────────────┐
│                  NEW TENANT OWNER JOURNEY                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  SALES PHASE                                                        │
│  ───────────                                                        │
│  1. Prospect inquires about syncPos (website, referral, etc.)       │
│  2. Sales rep contacts prospect                                     │
│  3. Demo/trial discussion                                           │
│  4. Prospect agrees to subscribe                                    │
│                                                                     │
│  PAYMENT PHASE                                                      │
│  ─────────────                                                      │
│  5. Prospect pays via:                                              │
│     □ Stripe checkout link sent by sales                            │
│     □ Manual bank transfer + confirmation                           │
│     □ Invoice payment                                               │
│                                                                     │
│  PROVISIONING PHASE                                                 │
│  ──────────────────                                                 │
│  6. Payment confirmed (webhook or manual verification)              │
│  7. Admin creates tenant account via admin dashboard                │
│     - Business name                                                 │
│     - Owner email                                                   │
│     - Subscription plan                                             │
│     - Slug (for digital menu URL)                                   │
│  8. System generates:                                               │
│     - Tenant record                                                 │
│     - Owner user record (emailVerified=true, password=null)        │
│     - Secure invitation token                                       │
│                                                                     │
│  ONBOARDING PHASE                                                   │
│  ────────────────                                                   │
│  9. Owner receives "Welcome to syncPos" email with:                 │
│     - Business name confirmation                                    │
│     - "Set Your Password" button/link                               │
│     - Digital menu URL preview                                      │
│     - Getting started guide link                                    │
│  10. Owner clicks link → Set password page                          │
│  11. Owner sets password → Redirected to /home                      │
│                                                                     │
│  USAGE PHASE                                                        │
│  ───────────                                                        │
│  12. Owner configures shop settings                                 │
│  13. Owner adds products/categories                                 │
│  14. Owner invites staff                                            │
│  15. Owner starts using POS                                         │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Journey 2: Staff Member (Invited by Owner/Manager)

```
┌─────────────────────────────────────────────────────────────────────┐
│                    STAFF MEMBER JOURNEY                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  INVITATION PHASE                                                   │
│  ────────────────                                                   │
│  1. Owner/Manager goes to /staff page                               │
│  2. Clicks "Invite Staff"                                           │
│  3. Enters:                                                         │
│     - Staff email                                                   │
│     - Role (Cashier, Kitchen, Manager)                              │
│  4. System creates StaffInvitation                                  │
│  5. Staff receives invitation email with:                           │
│     - Business name                                                 │
│     - Inviter name                                                  │
│     - Assigned role                                                 │
│     - "Accept Invitation" button/link                               │
│                                                                     │
│  ACCEPTANCE PHASE                                                   │
│  ────────────────                                                   │
│  6. Staff clicks link → Accept invitation page                      │
│  7. Staff enters:                                                   │
│     - Full name                                                     │
│     - Username (for display)                                        │
│     - Password                                                      │
│  8. System creates User record linked to tenant                     │
│  9. Staff redirected to login or auto-logged in                     │
│                                                                     │
│  USAGE PHASE                                                        │
│  ───────────                                                        │
│  10. Staff accesses POS based on role permissions                   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Journey 3: Admin Creates Tenant (Internal)

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN CREATES TENANT                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  WHO IS "ADMIN"?                                                    │
│  ───────────────                                                    │
│  - syncPos internal staff (you, support team)                       │
│  - Super-admin role (separate from tenant OWNER)                    │
│  - Access to admin dashboard (not tenant dashboard)                 │
│                                                                     │
│  ADMIN DASHBOARD ACTIONS                                            │
│  ───────────────────────                                            │
│  1. Admin logs into admin portal                                    │
│  2. Navigates to "Tenants" → "Create New Tenant"                    │
│  3. Fills form:                                                     │
│     □ Business Name (required)                                      │
│     □ Owner Email (required)                                        │
│     □ Owner Name (required)                                         │
│     □ Phone (optional)                                              │
│     □ Address (optional)                                            │
│     □ Subscription Plan (dropdown)                                  │
│     □ Slug (auto-generated from business name, editable)            │
│  4. Clicks "Create Tenant"                                          │
│  5. System:                                                         │
│     a. Creates Tenant record                                        │
│     b. Creates User record (OWNER role, no password)                │
│     c. Creates default ShopData                                     │
│     d. Generates secure token                                       │
│     e. Sends welcome email to owner                                 │
│  6. Admin sees confirmation with:                                   │
│     - Tenant ID                                                     │
│     - Owner email                                                   │
│     - Digital menu URL                                              │
│     - "Resend Welcome Email" button                                 │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Account Lifecycle

### Tenant States

```
┌─────────────────────────────────────────────────────────────────────┐
│                     TENANT LIFECYCLE                                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [Payment Received] ────► [PENDING] ────► [ACTIVE]                  │
│                               │              │                      │
│                               │              ├──► [SUSPENDED]       │
│                               │              │        │             │
│                               │              │        ▼             │
│                               │              │    [ACTIVE]          │
│                               │              │    (if resolved)     │
│                               │              │                      │
│                               ▼              └──► [CANCELLED]       │
│                           [EXPIRED]                                 │
│                       (if not activated)                            │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

| Status | Meaning | User Access |
|--------|---------|-------------|
| PENDING | Tenant created, owner hasn't set password yet | Blocked |
| ACTIVE | Fully operational | Full access |
| SUSPENDED | Payment issue or policy violation | Blocked (data preserved) |
| CANCELLED | Subscription cancelled | Blocked (data retention TBD) |

### User States

```
┌─────────────────────────────────────────────────────────────────────┐
│                      USER LIFECYCLE                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [Invited] ────► [PENDING] ────► [ACTIVE]                          │
│                      │              │                               │
│                      │              └──► [DEACTIVATED]              │
│                      │                       │                      │
│                      ▼                       ▼                      │
│                  [EXPIRED]              [ACTIVE]                    │
│              (link expired)          (if reactivated)               │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

| Status | Meaning | Auth Impact |
|--------|---------|-------------|
| Invited (no password) | Invitation sent, awaiting acceptance | Cannot login |
| ACTIVE (password set) | Fully operational | Can login |
| DEACTIVATED (isActive=false) | Account disabled by owner | Cannot login |

---

## Email Communications

### Email 1: Welcome Email (New Tenant Owner)

**Trigger:** Admin creates tenant  
**Recipient:** Owner email  
**Subject:** Welcome to syncPos - Set Up Your Account  

**Content Structure:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  [syncPos Logo]                                                     │
│                                                                     │
│  Welcome to syncPos, [Owner Name]! 🎉                               │
│                                                                     │
│  Your business "[Business Name]" has been set up and is ready      │
│  for you to configure.                                              │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              [Set Your Password - Button]                   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  Your Digital Menu URL:                                             │
│  https://syncpos.app/[slug]/menu                                    │
│                                                                     │
│  Quick Start Guide:                                                 │
│  1. Set your password (click button above)                          │
│  2. Add your products and categories                                │
│  3. Configure your shop settings                                    │
│  4. Invite your staff                                               │
│  5. Start selling!                                                  │
│                                                                     │
│  This link expires in 7 days.                                       │
│                                                                     │
│  Need help? Reply to this email or visit our support center.        │
│                                                                     │
│  [Footer: Company info, unsubscribe, etc.]                          │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Email 2: Staff Invitation

**Trigger:** Owner/Manager invites staff  
**Recipient:** Staff email  
**Subject:** You're invited to join [Business Name] on syncPos  

**Content Structure:**
```
┌─────────────────────────────────────────────────────────────────────┐
│  [syncPos Logo]                                                     │
│                                                                     │
│  Hi there! 👋                                                       │
│                                                                     │
│  [Inviter Name] has invited you to join [Business Name]            │
│  as a [Role] on syncPos.                                            │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              [Accept Invitation - Button]                   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  What you'll be able to do as [Role]:                               │
│  • [Role-specific bullet points]                                    │
│                                                                     │
│  This invitation expires in 7 days.                                 │
│                                                                     │
│  [Footer]                                                           │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Email 3: Password Reset

**Already Implemented ✅**

---

### Email 4: Resend Welcome/Invitation

**Trigger:** Admin/Owner clicks "Resend"  
**Same content as original, with note about previous email**

---

## Role & Permission Matrix

### Current Roles

| Role | Created By | Invite Others | Manage Products | Access POS | View Reports | Settings |
|------|-----------|---------------|-----------------|------------|--------------|----------|
| OWNER | Admin | ✅ All roles | ✅ | ✅ | ✅ | ✅ Full |
| MANAGER | Owner | ✅ Cashier, Kitchen | ✅ | ✅ | ✅ | ⚠️ Limited |
| CASHIER | Owner/Manager | ❌ | ❌ View only | ✅ | ❌ | ❌ |
| KITCHEN | Owner/Manager | ❌ | ❌ | ⚠️ KDS only | ❌ | ❌ |
| WORKER | ? | ❌ | ❌ | ? | ❌ | ❌ |
| UNKNOWN | Legacy | ❌ | ❌ | ❌ | ❌ | ❌ |

### Questions About Roles

1. **What is WORKER role for?** Currently unused.
2. **Should MANAGER have full settings access?** Currently ambiguous.
3. **Can one tenant have multiple OWNERs?** Currently no, but might be needed for partnerships.

---

## Technical Components

### New Components Needed

| Component | Type | Purpose |
|-----------|------|---------|
| Admin Dashboard | New pages | `/admin/*` routes for super-admin |
| Create Tenant API | API Route | `/api/admin/tenants` POST |
| List Tenants API | API Route | `/api/admin/tenants` GET |
| Tenant Welcome Email | Email Template | `sendTenantWelcomeEmail()` |
| Set Password Page | UI Page | `/auth/set-password?token=` |
| Set Password API | API Route | `/api/auth/set-password` |
| Staff Invitation Email | Email Template | `sendStaffInvitationEmail()` |

### Existing Components to Modify

| Component | Change |
|-----------|--------|
| `/api/auth/signup` | Remove or restrict to admin-only API |
| `/auth/signup` page | Remove or show "Contact Sales" message |
| `TenantStatus` enum | Add CANCELLED if needed |
| Staff invite API | Ensure email is actually sent |

### Admin Authentication

**Question:** How should admins authenticate?

Options:
1. **Same system, special role** - Add SUPER_ADMIN role, check in middleware
2. **Separate admin app** - Different frontend, different auth
3. **Magic link for admins** - Admin emails get special links
4. **Hardcoded admin emails** - Check against env var list

---

## Integration Points

### Stripe Integration

```
┌─────────────────────────────────────────────────────────────────────┐
│                    STRIPE INTEGRATION OPTIONS                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  OPTION A: Manual Verification                                      │
│  ─────────────────────────────                                      │
│  1. Sales sends Stripe Payment Link to prospect                     │
│  2. Prospect pays                                                   │
│  3. Sales receives payment notification                             │
│  4. Sales manually creates tenant in admin dashboard                │
│                                                                     │
│  PROS: Simple, full control                                         │
│  CONS: Manual work, delay between payment and access                │
│                                                                     │
│  ────────────────────────────────────────────────────────────────   │
│                                                                     │
│  OPTION B: Webhook Automation                                       │
│  ────────────────────────────                                       │
│  1. Sales sends Stripe Checkout Link with metadata                  │
│     (business name, owner email, plan)                              │
│  2. Prospect pays                                                   │
│  3. Stripe webhook fires (checkout.session.completed)               │
│  4. Webhook handler auto-creates tenant + sends email               │
│                                                                     │
│  PROS: Instant provisioning, no manual work                         │
│  CONS: More complex, need to handle edge cases                      │
│                                                                     │
│  ────────────────────────────────────────────────────────────────   │
│                                                                     │
│  OPTION C: Hybrid                                                   │
│  ──────────────                                                     │
│  1. Webhook creates tenant in PENDING_PAYMENT_VERIFICATION status   │
│  2. Admin reviews and activates                                     │
│                                                                     │
│  PROS: Balance of automation and control                            │
│  CONS: Still requires manual step                                   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Current Stripe Setup:**
- `lib/stripe.ts` exists but minimal
- No webhook handlers found

---

## Edge Cases & Error Handling

### Edge Case 1: Owner Never Sets Password

**Scenario:** Admin creates tenant, sends welcome email, owner never clicks link.

**Options:**
- Token expires after 7 days
- Admin can resend email
- Admin can extend token
- After X days, auto-suspend tenant?

---

### Edge Case 2: Staff Invitation to Existing User

**Scenario:** Owner invites email that belongs to user in another tenant.

**Current Behavior:** Returns error "User is already registered with another organization"

**Question:** Is this correct, or should we allow cross-tenant staff?

---

### Edge Case 3: Owner Leaves Company

**Scenario:** The OWNER quits. Business needs to transfer ownership.

**Options:**
- Admin can change owner
- Owner can transfer to another user
- First manager auto-promoted?

---

### Edge Case 4: Payment Fails After Activation

**Scenario:** Subscription payment fails after tenant is active.

**Handling:**
- Stripe webhook detects failure
- Tenant status → SUSPENDED
- Grace period email sent
- After grace period → CANCELLED?

---

### Edge Case 5: Resending Welcome Email

**Scenario:** Owner didn't receive email or lost it.

**Handling:**
- Admin clicks "Resend Welcome Email"
- Old token invalidated
- New token generated
- New email sent

---

## Security Considerations

### Token Security

| Token Type | Length | Expiry | Storage |
|------------|--------|--------|---------|
| Owner Welcome | 32 bytes hex | 7 days | VerificationToken or new table |
| Staff Invitation | 32 bytes hex | 7 days | StaffInvitation table |
| Password Reset | 32 bytes hex | 1 hour | VerificationToken table |

### Admin Access Control

**Critical: Admin actions must be protected**

Options:
1. IP whitelist for admin routes
2. Admin-specific JWT with elevated claims
3. Separate admin subdomain (admin.syncpos.app)
4. VPN-only access for admin panel

### Audit Logging

For compliance and debugging, log:
- Tenant creation (who, when, what tenant)
- User creation (who invited, what role)
- Password sets/resets
- Login attempts (success/failure)
- Role changes
- Tenant status changes

---

## Open Questions

### Business Questions

1. **What subscription plans/pricing exist?**
   - This affects what data to store on tenant

2. **Is there a free trial period?**
   - If yes, how long? What limits?

3. **What happens when subscription is cancelled?**
   - Data retention policy?
   - Export option?

4. **Can a tenant have multiple locations (branches)?**
   - Current: 1 tenant = 1 business
   - Enterprise: 1 tenant = multiple branches?

5. **Who provides support?**
   - Email support?
   - In-app chat?
   - Phone support for enterprise?

### Technical Questions

6. **Where will the admin dashboard live?**
   - Same app (`/admin/*` routes)?
   - Separate app (admin.syncpos.app)?

7. **How will admins authenticate?**
   - Same NextAuth with SUPER_ADMIN role?
   - Separate system?

8. **Should we use a separate token table for owner invitations?**
   - Currently VerificationToken is shared

9. **Do we need idempotency for webhook handling?**
   - Prevent duplicate tenant creation on webhook retry

10. **Should email templates be stored in database?**
    - Allows editing without code deploy
    - More complex

---

## Implementation Phases

### Phase 1: Foundation (Critical Path)

**Goal:** Enable admin to create tenants and owners to login

| Task | Priority | Complexity |
|------|----------|------------|
| Remove public signup form or show "Contact Sales" | High | Low |
| Create "Set Password" page for owners | High | Medium |
| Create "Set Password" API | High | Medium |
| Update owner invitation email template | High | Medium |
| Test owner flow end-to-end | High | Low |

---

### Phase 2: Admin Dashboard (Core)

**Goal:** Admin UI for tenant management

| Task | Priority | Complexity |
|------|----------|------------|
| Create admin authentication (decide approach) | High | Medium |
| Create admin layout/navigation | High | Medium |
| Create tenant list page | High | Medium |
| Create tenant creation form | High | Medium |
| Create tenant detail/edit page | Medium | Medium |
| Add "Resend Welcome Email" action | Medium | Low |

---

### Phase 3: Staff Invitation (Enhancement)

**Goal:** Complete staff invitation flow with real emails

| Task | Priority | Complexity |
|------|----------|------------|
| Create staff invitation email template | High | Medium |
| Implement actual email sending (not just console.log) | High | Low |
| Test staff invitation flow end-to-end | High | Low |

---

### Phase 4: Stripe Integration (Revenue)

**Goal:** Automate tenant provisioning on payment

| Task | Priority | Complexity |
|------|----------|------------|
| Create Stripe checkout session with metadata | High | Medium |
| Create webhook handler for checkout.session.completed | High | High |
| Handle subscription lifecycle events | Medium | High |
| Add subscription info to tenant model | Medium | Medium |

---

### Phase 5: Polish & Security (Hardening)

**Goal:** Production-ready security and UX

| Task | Priority | Complexity |
|------|----------|------------|
| Add rate limiting to auth endpoints | High | Medium |
| Add audit logging | Medium | Medium |
| Add admin IP restrictions (if needed) | Medium | Medium |
| Add graceful handling for all edge cases | Medium | High |

---

## Summary

### The New Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│  [Prospect] ──► [Sales] ──► [Stripe Payment] ──► [Admin]           │
│                                                      │              │
│                                                      ▼              │
│                                        [Create Tenant in Dashboard] │
│                                                      │              │
│                                                      ▼              │
│                                        [Owner Gets Welcome Email]   │
│                                                      │              │
│                                                      ▼              │
│                                        [Owner Sets Password]        │
│                                                      │              │
│                                                      ▼              │
│                               [Owner Uses App & Invites Staff]      │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Key Decisions Made

| Decision | Choice |
|----------|--------|
| Public signup | ❌ Removed |
| Authentication method | Email + Password only |
| Tenant creation | Admin-initiated only |
| Owner onboarding | Set password via email link |
| Staff onboarding | Invitation by Owner/Manager |

---

# PART 2: DETAILED BRAINSTORM

---

## 📧 Email Template Content (Detailed)

### Email 1: Tenant Welcome Email

**Trigger:** Admin creates new tenant  
**Purpose:** Owner sets their password for first-time access  
**Expiry:** 7 days  

#### Subject Lines (A/B Test Options)

1. `Welcome to syncPos - Set Up Your Account`
2. `Your syncPos Account is Ready - [Business Name]`
3. `[Owner Name], Your POS System is Ready!`

#### Full HTML Email Content

```html
Subject: Welcome to syncPos - Set Up Your Account

---

[syncPos Logo - Blue gradient]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Welcome to syncPos, [Owner Name]! 🎉

Your business account for "[Business Name]" has been 
created and is ready for you to set up.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

YOUR SUBSCRIPTION DETAILS
─────────────────────────
📦 Plan: [Plan Name - e.g., "Cloud Starter"]
💰 Price: RM 1,500/year
📅 Billing Period: [Start Date] - [End Date]
🔗 Digital Menu URL: https://app.syncpos.my/[slug]/menu

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

              ┌─────────────────────────┐
              │   SET YOUR PASSWORD    │  ← Primary CTA
              │   (Click to activate)   │
              └─────────────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

QUICK START GUIDE
─────────────────

1. 🔐 Set your password (click button above)
2. 🏪 Configure your shop settings
3. 📦 Add your products & categories
4. 👥 Invite your staff members
5. 💳 Start accepting orders!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ This link expires in 7 days.
If the button doesn't work, copy this URL:
[https://app.syncpos.my/auth/set-password?token=xxxxx]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Need help? We're here for you:
📧 Email: support@syncpos.my
📱 WhatsApp: +60 12-XXX-XXXX

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Footer]
syncPos Sdn Bhd
[Address]

You're receiving this email because a syncPos account 
was created for [email]. If this wasn't you, please 
contact us immediately.

```

---

### Email 2: Staff Invitation Email

**Trigger:** Owner/Manager invites staff  
**Purpose:** Staff accepts and creates their credentials  
**Expiry:** 7 days  

#### Subject Lines

1. `You're invited to join [Business Name] on syncPos`
2. `[Inviter Name] invited you to [Business Name]`
3. `Join [Business Name] as [Role] - syncPos`

#### Full HTML Email Content

```html
Subject: You're invited to join [Business Name] on syncPos

---

[syncPos Logo]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Hi there! 👋

[Inviter Name] has invited you to join 
"[Business Name]" as a [Role].

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

YOUR ROLE: [ROLE]
─────────────────

[If CASHIER:]
As a Cashier, you'll be able to:
• Process sales and accept payments
• View product catalog
• Manage your active orders

[If KITCHEN:]
As Kitchen Staff, you'll be able to:
• View incoming orders on the Kitchen Display
• Mark orders as preparing/ready
• Manage kitchen workflow

[If MANAGER:]
As a Manager, you'll be able to:
• All Cashier capabilities
• Add and edit products
• View sales reports
• Invite new staff (Cashier & Kitchen)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

              ┌─────────────────────────┐
              │   ACCEPT INVITATION    │  ← Primary CTA
              │   (Create your account) │
              └─────────────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ This invitation expires in 7 days.
If the button doesn't work, copy this URL:
[https://app.syncpos.my/auth/accept-invite?token=xxxxx]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Footer]
This invitation was sent by [Inviter Name] ([Inviter Email]).
If you don't know this person, you can safely ignore this email.

```

---

### Email 3: Subscription Renewal Reminder

**Trigger:** 30 days, 7 days, 1 day before expiry  
**Purpose:** Prompt renewal  

```html
Subject: Your syncPos subscription expires in [X] days

---

[syncPos Logo]

Hi [Owner Name],

Your syncPos subscription for "[Business Name]" 
will expire on [Expiry Date].

Current Plan: [Plan Name]
Price: RM 1,500/year

To continue using syncPos without interruption, 
please renew your subscription.

              ┌─────────────────────────┐
              │   RENEW SUBSCRIPTION    │
              └─────────────────────────┘

What happens if you don't renew?
• Your account will be suspended
• Staff won't be able to log in
• Your data will be preserved for 30 days

Questions about renewal? Reply to this email.

```

---

### Email 4: Subscription Expired / Suspended

**Trigger:** Subscription expires or payment fails  
**Purpose:** Urgent action required  

```html
Subject: ⚠️ Your syncPos account has been suspended

---

[syncPos Logo]

Hi [Owner Name],

Your syncPos subscription for "[Business Name]" 
has expired as of [Expiry Date].

Your account is currently SUSPENDED.

What this means:
• You and your staff cannot log in
• Your POS is not operational
• Your digital menu is offline
• Your data is safe and preserved for 30 days

              ┌─────────────────────────┐
              │   REACTIVATE NOW        │
              │   Pay RM 1,500/year     │
              └─────────────────────────┘

Need to export your data before cancellation?
Contact support@syncpos.my within 30 days.

```

---

### Email 5: Owner Password Set/Account Activated

**Trigger:** Owner successfully sets password  
**Purpose:** Confirmation + next steps  

```html
Subject: ✅ Your syncPos account is now active!

---

[syncPos Logo]

Great news, [Owner Name]! 🎉

Your syncPos account for "[Business Name]" 
is now active and ready to use.

Login here: https://app.syncpos.my/auth/signin

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

NEXT STEPS TO GET STARTED
─────────────────────────

1. 🏪 Set up your store
   Go to Settings → Shop Info to add your 
   store details, logo, and tax settings.

2. 📦 Add your first products
   Go to Products → Add Product to build 
   your catalog.

3. 🗂️ Organize with categories
   Go to Settings → Categories to create 
   custom categories like "Food", "Drinks".

4. 👥 Invite your team
   Go to Staff → Invite to add your cashiers 
   and kitchen staff.

5. 🍽️ Share your digital menu
   Your customers can order from:
   https://app.syncpos.my/[slug]/menu

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Need help? Check our Getting Started Guide:
https://docs.syncpos.my/getting-started

Or contact us at support@syncpos.my

```

---

## 🔐 Admin Authentication Approach (Deep Dive)

### Option Analysis

| Option | Security | Complexity | Maintenance | Recommended |
|--------|----------|------------|-------------|-------------|
| **A: Same app, SUPER_ADMIN role** | Medium | Low | Low | ⭐ For MVP |
| **B: Separate admin app** | High | High | High | For Scale |
| **C: Magic link for admins** | High | Medium | Low | Alternative |
| **D: Hardcoded admin emails** | Medium | Very Low | Very Low | Simplest |

---

### Recommended: Option D + A Hybrid (MVP Approach)

**Phase 1 (MVP):** Hardcoded admin emails in environment variable  
**Phase 2 (Scale):** Add SUPER_ADMIN role with proper admin dashboard

#### Implementation Details

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN AUTH - MVP APPROACH                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ENVIRONMENT VARIABLE                                               │
│  ────────────────────                                               │
│  ADMIN_EMAILS=admin@syncpos.my,support@syncpos.my                   │
│                                                                     │
│  LOGIN FLOW                                                         │
│  ──────────                                                         │
│  1. Admin goes to /auth/signin (same as regular users)              │
│  2. Admin enters email + password                                   │
│  3. After authentication, system checks:                            │
│     - Is email in ADMIN_EMAILS list?                                │
│     - If YES: User gets isAdmin=true in session                     │
│     - If NO: Regular user session                                   │
│                                                                     │
│  ADMIN ROUTES PROTECTION                                            │
│  ───────────────────────                                            │
│  /admin/*  → Middleware checks session.user.isAdmin === true        │
│  If not admin → Redirect to /home                                   │
│                                                                     │
│  ADMIN DASHBOARD ACCESS                                             │
│  ──────────────────────                                             │
│  - Sidebar shows "Admin" link only for admins                       │
│  - Or separate /admin layout with its own navigation                │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### Admin User Creation

**Question:** How do admins get their accounts?

**Options:**
1. **Direct DB insert** - Create admin accounts directly in database
2. **Seed script** - `prisma/seed-admin.ts` creates default admin
3. **First admin bootstraps** - Special one-time setup route

**Recommended:** Seed script with environment-based admin credentials

```typescript
// Example: prisma/seed-admin.ts
// Creates admin user if not exists
// Password from env: ADMIN_DEFAULT_PASSWORD
```

---

### Admin Dashboard Features

| Feature | Priority | Description |
|---------|----------|-------------|
| **Tenant List** | High | View all tenants with search/filter |
| **Create Tenant** | High | Form to create new tenant + send welcome email |
| **Tenant Details** | High | View tenant info, subscription, users |
| **Resend Email** | High | Resend welcome/invitation emails |
| **Edit Tenant** | Medium | Change business name, plan, status |
| **Suspend/Activate** | Medium | Toggle tenant status |
| **User Management** | Medium | View all users across tenants |
| **Subscription Management** | Medium | View/edit subscription details |
| **Audit Log Viewer** | Low | View system activity logs |
| **Analytics Dashboard** | Low | Overall platform metrics |

---

## 💳 Stripe Integration Flow (Detailed)

### syncPos Pricing Model

Based on your market research:

| Plan | Price | Billing | Includes |
|------|-------|---------|----------|
| **Cloud Starter** | RM 1,500/year | Annual | Full software features |
| **Business Ready** | RM 1,500/year + RM 2,300 | Annual + One-time | Software + Hardware bundle |

> **Key Insight:** Simple, flat annual fee - all features included regardless of business size.

---

### Stripe Product/Price Setup

```
┌─────────────────────────────────────────────────────────────────────┐
│                    STRIPE PRODUCT STRUCTURE                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  PRODUCTS                                                           │
│  ────────                                                           │
│                                                                     │
│  Product 1: "syncPos Cloud Starter"                                 │
│  ├── Price: RM 1,500/year (recurring)                               │
│  ├── Billing: Yearly                                                │
│  └── Stripe ID: price_cloudstarter_yearly                           │
│                                                                     │
│  Product 2: "syncPos Hardware Bundle"                               │
│  ├── Price: RM 2,300 (one-time)                                     │
│  ├── Billing: One-time                                              │
│  └── Stripe ID: price_hardware_onetime                              │
│                                                                     │
│  CHECKOUT SESSIONS                                                  │
│  ─────────────────                                                  │
│                                                                     │
│  For Cloud Starter only:                                            │
│  └── line_items: [price_cloudstarter_yearly]                        │
│                                                                     │
│  For Business Ready (Software + Hardware):                          │
│  └── line_items: [                                                  │
│        price_cloudstarter_yearly,                                   │
│        price_hardware_onetime                                       │
│      ]                                                              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Checkout Flow Options

#### Option A: Sales Creates Checkout Link (Recommended for B2B)

```
┌─────────────────────────────────────────────────────────────────────┐
│                SALES-CREATED CHECKOUT FLOW                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  1. SALES CREATES LINK                                              │
│  ─────────────────────                                              │
│  Sales uses admin dashboard to create payment link:                 │
│  - Enters customer business name                                    │
│  - Enters customer email                                            │
│  - Selects plan (Cloud Starter / Business Ready)                    │
│  - System generates Stripe Checkout URL with metadata               │
│                                                                     │
│  2. CUSTOMER PAYS                                                   │
│  ────────────────                                                   │
│  - Customer receives link via WhatsApp/Email                        │
│  - Customer completes payment on Stripe Checkout                    │
│  - Stripe sends receipt                                             │
│                                                                     │
│  3. WEBHOOK FIRES                                                   │
│  ─────────────                                                      │
│  Event: checkout.session.completed                                  │
│  Metadata includes:                                                 │
│  - business_name: "Joe's Cafe"                                      │
│  - owner_email: "joe@example.com"                                   │
│  - owner_name: "Joe Smith"                                          │
│  - plan: "cloud_starter"                                            │
│                                                                     │
│  4. AUTO-PROVISIONING                                               │
│  ─────────────────────                                              │
│  Webhook handler:                                                   │
│  a. Creates Tenant (status: PENDING)                                │
│  b. Creates User (OWNER, no password)                               │
│  c. Creates ShopData defaults                                       │
│  d. Generates invitation token                                      │
│  e. Sends welcome email                                             │
│  f. Updates Tenant status → ACTIVE                                  │
│  g. Stores Stripe customer_id and subscription_id                   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Subscription Lifecycle Events

| Stripe Event | syncPos Action |
|--------------|----------------|
| `checkout.session.completed` | Create tenant + send welcome email |
| `invoice.paid` | Update subscription end date |
| `invoice.payment_failed` | Send payment reminder email |
| `customer.subscription.updated` | Sync plan changes |
| `customer.subscription.deleted` | Suspend tenant |

---

### Tenant Model Updates for Stripe

```prisma
model Tenant {
  // ... existing fields ...
  
  // Stripe Integration
  stripeCustomerId     String?   @unique
  stripeSubscriptionId String?
  stripePriceId        String?
  
  // Subscription Tracking
  plan                 PlanType  @default(CLOUD_STARTER)
  subscriptionStatus   SubStatus @default(ACTIVE)
  currentPeriodStart   DateTime?
  currentPeriodEnd     DateTime?
  cancelAtPeriodEnd    Boolean   @default(false)
}

enum PlanType {
  CLOUD_STARTER      // RM 1,500/year
  BUSINESS_READY     // RM 1,500/year + RM 2,300 hardware
}

enum SubStatus {
  TRIALING           // If we add trials later
  ACTIVE
  PAST_DUE           // Payment failed, grace period
  SUSPENDED          // Fully suspended
  CANCELLED          // End of subscription
}
```

---

### Payment Link Generation (Admin Dashboard)

```
┌─────────────────────────────────────────────────────────────────────┐
│                 GENERATE PAYMENT LINK FORM                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Create Payment Link for New Customer                               │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Business Name *                                             │   │
│  │  [Joe's Cafe                                            ]   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Owner Name *                                                │   │
│  │  [Joe Smith                                             ]   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Owner Email *                                               │   │
│  │  [joe@example.com                                       ]   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Phone (Optional)                                            │   │
│  │  [+60 12-345-6789                                       ]   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  Plan Selection                                                     │
│  ───────────────                                                    │
│  ○ Cloud Starter - RM 1,500/year                                    │
│    Full software features, no hardware                              │
│                                                                     │
│  ● Business Ready - RM 3,800 (RM 1,500/year + RM 2,300 one-time)   │
│    Full software + Hardware bundle                                  │
│                                                                     │
│              ┌──────────────────────────┐                          │
│              │  GENERATE PAYMENT LINK   │                          │
│              └──────────────────────────┘                          │
│                                                                     │
│  ─────────────────────────────────────────────────────────────────  │
│                                                                     │
│  Generated Link:                                                    │
│  https://checkout.stripe.com/pay/cs_live_xxxxxxx                    │
│                                                                     │
│  [Copy Link]  [Send via Email]  [Send via WhatsApp]                │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🎭 Role Permissions (Detailed Matrix)

### Complete Permission Matrix

| Permission | OWNER | MANAGER | CASHIER | KITCHEN |
|------------|:-----:|:-------:|:-------:|:-------:|
| **AUTHENTICATION** |
| Login to system | ✅ | ✅ | ✅ | ✅ |
| Change own password | ✅ | ✅ | ✅ | ✅ |
| **STAFF MANAGEMENT** |
| View staff list | ✅ | ✅ | ❌ | ❌ |
| Invite Manager | ✅ | ❌ | ❌ | ❌ |
| Invite Cashier | ✅ | ✅ | ❌ | ❌ |
| Invite Kitchen | ✅ | ✅ | ❌ | ❌ |
| Deactivate staff | ✅ | ⚠️ (not Managers) | ❌ | ❌ |
| **PRODUCTS** |
| View products | ✅ | ✅ | ✅ | ✅ |
| Add products | ✅ | ✅ | ❌ | ❌ |
| Edit products | ✅ | ✅ | ❌ | ❌ |
| Delete products | ✅ | ✅ | ❌ | ❌ |
| Manage categories | ✅ | ✅ | ❌ | ❌ |
| **INVENTORY** |
| View stock levels | ✅ | ✅ | ✅ | ❌ |
| Adjust stock | ✅ | ✅ | ❌ | ❌ |
| View inventory logs | ✅ | ✅ | ❌ | ❌ |
| **POS / ORDERS** |
| Access POS screen | ✅ | ✅ | ✅ | ❌ |
| Create orders | ✅ | ✅ | ✅ | ❌ |
| Process payments | ✅ | ✅ | ✅ | ❌ |
| Apply discounts | ✅ | ✅ | ⚠️ (if allowed) | ❌ |
| Void orders | ✅ | ✅ | ❌ | ❌ |
| Recall orders | ✅ | ✅ | ❌ | ❌ |
| **KITCHEN DISPLAY** |
| View KDS screen | ✅ | ✅ | ❌ | ✅ |
| Update order status | ✅ | ✅ | ❌ | ✅ |
| **RECORDS / REPORTS** |
| View transaction history | ✅ | ✅ | ⚠️ (own only) | ❌ |
| Export reports | ✅ | ✅ | ❌ | ❌ |
| View analytics | ✅ | ✅ | ❌ | ❌ |
| **SETTINGS** |
| Shop info settings | ✅ | ⚠️ (view only) | ❌ | ❌ |
| Tax settings | ✅ | ❌ | ❌ | ❌ |
| Payment methods | ✅ | ❌ | ❌ | ❌ |
| Table management | ✅ | ✅ | ❌ | ❌ |
| Receipt customization | ✅ | ❌ | ❌ | ❌ |
| **DIGITAL MENU** |
| View menu settings | ✅ | ✅ | ❌ | ❌ |
| Edit menu settings | ✅ | ✅ | ❌ | ❌ |
| QR code management | ✅ | ✅ | ❌ | ❌ |
| **SUBSCRIPTION** |
| View billing info | ✅ | ❌ | ❌ | ❌ |
| Manage subscription | ✅ | ❌ | ❌ | ❌ |

---

### Role Descriptions for Staff (User-Facing)

#### Owner
> The business owner with full control over all aspects of syncPos. 
> Can manage products, staff, settings, and view all reports.

#### Manager
> Trusted team leads who help manage daily operations. 
> Can handle products, staff hiring (except managers), and reports.

#### Cashier
> Front-line staff who handle sales transactions. 
> Can use the POS, process payments, and view their own transactions.

#### Kitchen
> Kitchen staff who prepare orders. 
> Can view and update order statuses on the Kitchen Display System.

---

### Permission Enforcement Points

| Layer | How Permissions are Checked |
|-------|----------------------------|
| **Middleware** | Route-level protection (`/settings/*` OWNER only) |
| **API Routes** | `requireTenantRole(['OWNER', 'MANAGER'])` |
| **UI Components** | Conditional rendering based on `session.user.role` |
| **Navigation** | Hide menu items user can't access |

---

## 📅 Subscription Model (Detailed)

### syncPos Pricing

Based on Malaysian market positioning:

| Plan | Annual Price | Hardware | Target Customer |
|------|-------------|----------|-----------------|
| **Cloud Starter** | RM 1,500/year | Not included | Existing hardware/device |
| **Business Ready** | RM 1,500/year + RM 2,300 | Included | New setup, needs hardware |

> **USP:** Simple, predictable pricing. All features included at every tier.
> No per-transaction fees. No feature-gating.

---

### Feature Comparison (vs Competitors)

| Feature | syncPos | Qashier Lite (Free) | StoreHub Starter |
|---------|---------|---------------------|------------------|
| Price | RM 1,500/year | Free | Contact for price |
| Unlimited Products | ✅ | ❌ (100 limit) | ✅ |
| Staff Accounts | ✅ Unlimited | ❌ (1 user) | ? |
| Analytics | ✅ Full | ❌ Basic | ✅ |
| Digital Menu/QR | ✅ | ❌ | ❌ |
| Multi-device | ✅ | ❌ | ✅ |
| Support | ✅ Email+WhatsApp | ❌ Limited | ✅ |

---

### Trial Period Considerations

**Current Decision:** No free trial

**Rationale:**
- B2B sales model → demo during sales call
- Simple pricing removes "try before you buy" need
- Reduces abuse/spam accounts

**Future Option:** 
- 14-day trial with limited features
- Requires credit card upfront
- Auto-converts or suspends

---

### Billing Cycle

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ANNUAL BILLING CYCLE                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  DAY 0: Purchase                                                    │
│  ─────────────                                                      │
│  • Customer pays RM 1,500                                           │
│  • Subscription starts                                              │
│  • Tenant created, welcome email sent                               │
│                                                                     │
│  DAY 335: Renewal Reminder #1                                       │
│  ────────────────────────────                                       │
│  • Email: "Your subscription renews in 30 days"                     │
│  • Shows renewal date and amount                                    │
│                                                                     │
│  DAY 358: Renewal Reminder #2                                       │
│  ────────────────────────────                                       │
│  • Email: "Your subscription renews in 7 days"                      │
│                                                                     │
│  DAY 364: Renewal Reminder #3                                       │
│  ────────────────────────────                                       │
│  • Email: "Your subscription renews tomorrow"                       │
│                                                                     │
│  DAY 365: Auto-Renewal                                              │
│  ─────────────────────                                              │
│  • Stripe charges saved payment method                              │
│  • SUCCESS: Subscription extended 1 year                            │
│  • FAILED: Grace period starts                                      │
│                                                                     │
│  PAYMENT FAILED: Grace Period                                       │
│  ────────────────────────────                                       │
│  • Day 1: Payment failed email                                      │
│  • Day 3: Retry payment + reminder                                  │
│  • Day 7: Final warning email                                       │
│  • Day 14: Account SUSPENDED                                        │
│                                                                     │
│  SUSPENDED STATE                                                    │
│  ───────────────                                                    │
│  • Cannot login                                                     │
│  • Digital menu offline                                             │
│  • Data preserved for 30 days                                       │
│  • Can reactivate by paying                                         │
│                                                                     │
│  DAY 30 AFTER SUSPENSION                                            │
│  ────────────────────────                                           │
│  • Final email: "Account will be deleted in 7 days"                 │
│  • Offer data export                                                │
│                                                                     │
│  DAY 37 AFTER SUSPENSION                                            │
│  ────────────────────────                                           │
│  • Account CANCELLED                                                │
│  • Data deletion scheduled                                          │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Database Schema for Subscriptions

```prisma
// Addition to Tenant model
model Tenant {
  // ... existing fields ...
  
  // Stripe
  stripeCustomerId     String?   @unique
  stripeSubscriptionId String?
  
  // Plan
  plan                 PlanType  @default(CLOUD_STARTER)
  
  // Subscription Status
  subscriptionStatus   SubStatus @default(ACTIVE)
  currentPeriodStart   DateTime?
  currentPeriodEnd     DateTime?
  trialEnd             DateTime? // If we add trials
  cancelAtPeriodEnd    Boolean   @default(false)
  
  // Hardware tracking (for Business Ready)
  hardwarePurchased    Boolean   @default(false)
  hardwareShippedAt    DateTime?
  hardwareDeliveredAt  DateTime?
}

enum PlanType {
  CLOUD_STARTER
  BUSINESS_READY
}

enum SubStatus {
  ACTIVE             // Paid and current
  PAST_DUE           // Payment failed, within grace period
  SUSPENDED          // Grace period expired
  CANCELLED          // Subscription ended
  TRIALING           // Future: trial period
}
```

---

### Revenue Projections (Example)

| Metric | Year 1 | Year 2 | Year 3 |
|--------|--------|--------|--------|
| New Customers | 50 | 100 | 150 |
| Total Customers | 50 | 140 | 270 |
| Churn Rate | - | 10% | 10% |
| ARR (Software) | RM 75,000 | RM 210,000 | RM 405,000 |
| Hardware Revenue | RM 50,000 | RM 100,000 | RM 150,000 |

---

## Summary & Next Steps

### Decisions Made

| Area | Decision |
|------|----------|
| Authentication | Email only, no OAuth |
| Signup | Invitation-only (no public signup) |
| Admin Auth | Hardcoded admin emails (MVP) → SUPER_ADMIN role (later) |
| Pricing | Simple annual: RM 1,500/year |
| Plans | Cloud Starter, Business Ready |
| Trial | No free trial (sales-assisted demo instead) |
| Payment | Stripe Checkout with metadata |
| Provisioning | Auto via webhook on successful payment |

### Implementation Priority

1. **Phase 1: Foundation**
   - Remove public signup
   - Set password flow for owners
   - Welcome email template

2. **Phase 2: Admin Dashboard**
   - Admin auth (hardcoded emails)
   - Create tenant manually
   - Resend welcome email

3. **Phase 3: Stripe Integration**
   - Payment link generation
   - Webhook handler
   - Auto-provisioning

4. **Phase 4: Staff Features**
   - Staff invitation emails
   - Permission enforcement

5. **Phase 5: Lifecycle**
   - Renewal reminders
   - Suspension flow
   - Reactivation

---

### Open Items Remaining

| # | Question | Status |
|---|----------|--------|
| 1 | Admin email addresses to use? | ⏳ Pending - use personal email for MVP |
| 2 | Support channels (WhatsApp number?) | ⏳ Pending |
| 3 | Hardware bundle contents? | ⏳ Pending |
| 4 | Data retention policy after cancellation? | ✅ Suggested 30 days |
| 5 | Admin dashboard at /admin or admin.syncpos.my? | ✅ Suggested /admin/* |

---

## Environment Variables Guide

### Current Status (syncpos.xyz)

| Variable | Current Value | Status | Action |
|----------|---------------|--------|--------|
| `NEXTAUTH_URL` | `http://localhost:3000` | ✅ Correct for local | Set `https://syncpos.xyz` in Vercel |
| `NEXTAUTH_SECRET` | Set | ✅ OK | Keep |
| `RESEND_API_KEY` | `re_TSXWttQw_...` | ✅ OK | Keep |
| `RESEND_FROM_EMAIL` | `noreply@syncpos.xyz` | ✅ OK (domain verified) | Keep |
| `ADMIN_SIGNUP_KEY` | `secure-admin-key-123` | ⚠️ **DEPRECATED** | Remove after B2B implementation |
| `STRIPE_SECRET_KEY` | Set | ✅ OK | Keep |
| `STRIPE_WEBHOOK_SECRET` | Set | ✅ OK | Keep |

### New Variables Needed (B2B Model)

| Variable | Purpose | Example Value |
|----------|---------|---------------|
| `ADMIN_EMAILS` | Comma-separated list of admin emails | `youremail@gmail.com,admin@syncpos.xyz` |
| `LEADS_EMAIL` | Where contact form submissions go | `admin@syncpos.xyz` |

### Variables to Remove (After B2B Implementation)

| Variable | Reason |
|----------|--------|
| `ADMIN_SIGNUP_KEY` | Public signup removed; tenant creation via admin only |

### Vercel Production Environment Variables

Ensure these are set in Vercel Dashboard → Settings → Environment Variables:

```bash
# Required for Production
NEXTAUTH_URL=https://syncpos.xyz
NEXTAUTH_SECRET=<keep-current-value>
DATABASE_URL=<production-database-url>
DIRECT_URL=<production-database-url>

# Email
RESEND_API_KEY=<keep-current-value>
RESEND_FROM_EMAIL=noreply@syncpos.xyz

# Stripe
STRIPE_SECRET_KEY=<keep-current-value>
STRIPE_WEBHOOK_SECRET=<keep-current-value>

# New for B2B Model
ADMIN_EMAILS=youremail@gmail.com
```

---

*Document updated: 2025-12-12*  
*Status: Planning Complete - Ready for Implementation*
