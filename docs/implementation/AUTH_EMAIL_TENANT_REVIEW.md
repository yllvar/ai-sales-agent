# Authentication, Email & Multi-Tenancy Review

**Document Version:** 1.0  
**Created:** 2025-12-12  
**Status:** Review Draft  

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Current Implementation Review](#current-implementation-review)
3. [Issues & Gaps Identified](#issues--gaps-identified)
4. [Security Concerns](#security-concerns)
5. [Questions for Refinement](#questions-for-refinement)
6. [Recommendations](#recommendations)

---

## Executive Summary

This document reviews the authentication, email integration, and multi-tenant mechanisms in the syncPos POS application. The system implements a multi-tenant architecture where each tenant (business) has isolated data, and users belong to exactly one tenant with role-based access control.

### Technology Stack

| Component | Technology |
|-----------|------------|
| Authentication | NextAuth.js v4 with Credentials Provider |
| Password Hashing | bcryptjs (12 rounds) |
| Session Strategy | JWT (JSON Web Tokens) |
| Email Service | Resend API |
| Database | PostgreSQL via Prisma ORM |
| Multi-Tenancy | Row-Level Isolation via `tenantId` |

---

## Current Implementation Review

### 1. Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AUTHENTICATION FLOW                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [Signup] ────► [Create Tenant+User] ────► [Send Verification Email]│
│                         │                           │               │
│                         ▼                           ▼               │
│              [User unverified]          [User clicks email link]    │
│                                                     │               │
│                                                     ▼               │
│                                         [Verify Email API]          │
│                                                     │               │
│                                                     ▼               │
│  [Signin] ◄────────────────────────────[User verified, can login]   │
│      │                                                              │
│      ▼                                                              │
│  [NextAuth Credentials] ────► [JWT Token Issued]                    │
│      │                                                              │
│      ▼                                                              │
│  [Session includes tenantId, role, tenantSlug]                      │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### Files Involved

| File | Purpose |
|------|---------|
| `lib/auth.ts` | NextAuth configuration with callbacks |
| `app/api/auth/signup/route.ts` | User+Tenant registration |
| `app/api/auth/[...nextauth]/route.ts` | NextAuth API handler |
| `app/api/auth/verify-email/route.ts` | Email verification |
| `app/api/auth/forgot-password/route.ts` | Password reset request |
| `app/api/auth/reset-password/route.ts` | Password reset execution |
| `app/auth/signin/page.tsx` | Sign-in UI |
| `app/auth/signup/page.tsx` | Sign-up UI |
| `middleware.ts` | Route protection |

#### Authentication Features

| Feature | Status | Notes |
|---------|--------|-------|
| Email/Password Login | ✅ Implemented | bcryptjs hashing |
| Email Verification | ✅ Implemented | Required before login |
| Password Reset | ✅ Implemented | Token-based, 1hr expiry |
| JWT Sessions | ✅ Implemented | Contains tenant info |
| Admin-Only Signup | ⚠️ Broken | Requires `x-admin-key` but form doesn't send it |
| OAuth (Google/GitHub) | ❌ Not Needed | Decision: Email-only auth |
| 2FA/MFA | ❌ Not Implemented | |
| Rate Limiting | ❌ Not Implemented | |

> **📝 User Note:** OAuth/Social Login is intentionally NOT wanted. The application will use email-only authentication.

---

### 2. Multi-Tenant Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MULTI-TENANT MODEL                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────┐     1:N     ┌─────────────┐                       │
│  │   Tenant    │─────────────│    User     │                       │
│  │             │             │  (OWNER,    │                       │
│  │  - name     │             │   MANAGER,  │                       │
│  │  - slug     │             │   CASHIER,  │                       │
│  │  - status   │             │   KITCHEN)  │                       │
│  └─────────────┘             └─────────────┘                       │
│         │                                                           │
│         │ 1:N                                                       │
│         ▼                                                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │ ProductStock│  │ Transaction │  │  Category   │                 │
│  │ (tenantId)  │  │ (tenantId)  │  │ (tenantId)  │                 │
│  └─────────────┘  └─────────────┘  └─────────────┘                 │
│                                                                     │
│  ALL business data is scoped by tenantId                           │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### Tenant Data Isolation

| Model | tenantId | Isolation |
|-------|----------|-----------|
| User | ✅ | Users belong to one tenant |
| ProductStock | ✅ | Products scoped to tenant |
| Transaction | ✅ | Transactions scoped to tenant |
| Category | ✅ | Categories scoped to tenant |
| ShopData | ✅ | Shop settings per tenant |
| Customer | ✅ | Customers per tenant |
| Discount | ✅ | Discounts per tenant |
| Booking | ✅ | Bookings per tenant |
| StaffInvitation | ✅ | Invitations per tenant |
| InventoryLog | ✅ | Logs per tenant |

#### Tenant Context Helper (`lib/tenant.ts`)

```typescript
// Key functions for tenant isolation
getTenantContext(request): Promise<TenantContext>  // Get current tenant from session
requireTenantRole(request, roles): Promise<TenantContext>  // Enforce role
requireOwner(request): Promise<TenantContext>  // Shortcut for owner-only
registerNewTenant(data): Promise<RegistrationResult>  // Create tenant+user
createTenantForUser(userId, data): Promise  // Legacy onboarding
```

#### Tenant Statuses

| Status | Meaning |
|--------|---------|
| `ACTIVE` | Fully operational |
| `PENDING` | Awaiting approval (blocked) |
| `SUSPENDED` | Account suspended (blocked) |

---

### 3. Email Integration

#### Email Provider: Resend

| Configuration | Value |
|---------------|-------|
| Provider | Resend API |
| Env Variables | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` |
| Fallback From | `onboarding@resend.dev` |

#### Email Templates

| Email Type | Trigger | Expiry |
|------------|---------|--------|
| Verification Email | Signup | 24 hours |
| Password Reset | Forgot Password | 1 hour |
| Staff Invitation | Owner/Manager invites | 7 days |

#### Email Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                         EMAIL FLOW                                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [User Action] ────► [Generate Token] ────► [Store in DB]           │
│                                                     │               │
│                                                     ▼               │
│                                         [Send Email via Resend]     │
│                                                     │               │
│                                                     ▼               │
│                                         [User Clicks Link]          │
│                                                     │               │
│                                                     ▼               │
│                                         [API Validates Token]       │
│                                                     │               │
│                                                     ▼               │
│                                         [Action Executed]           │
│                                         [Token Deleted]             │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

### 4. Staff Invitation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    STAFF INVITATION FLOW                             │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  [Owner/Manager] ────► POST /api/staff/invite                       │
│        │                    │                                       │
│        │                    ▼                                       │
│        │         [Create StaffInvitation]                           │
│        │                    │                                       │
│        │                    ▼                                       │
│        │         [Console.log email link] ⚠️ NO EMAIL ACTUALLY SENT │
│        │                    │                                       │
│        ▼                    ▼                                       │
│  [Share link manually] ──► [Staff visits /auth/accept-invite?token=]│
│                                    │                                │
│                                    ▼                                │
│                          [Staff sets password]                      │
│                                    │                                │
│                                    ▼                                │
│                          [User created, linked to tenant]           │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

### 5. Route Protection (Middleware)

**File:** `middleware.ts`

```typescript
export const config = {
    matcher: [
        "/home/:path*",
        "/product/:path*",
        "/orders/:path*",
        "/records/:path*",
        "/analytics/:path*",
        "/settings/:path*",
        "/technologies/:path*",
        "/onboarding/:path*",
    ],
};
```

| Route | Protection |
|-------|------------|
| `/home/*` | ✅ Requires Auth |
| `/product/*` | ✅ Requires Auth |
| `/orders/*` | ✅ Requires Auth |
| `/settings/*` | ✅ Requires Auth |
| `/auth/*` | ❌ Public |
| `/[storeSlug]/menu/*` | ❌ Public (intentional) |
| `/api/*` | ⚠️ Mixed (protected by getTenantContext) |

---

## Issues & Gaps Identified

### 🔴 Critical Issues

#### 1. Admin Signup Key Security - ⚠️ DEPRECATED WITH B2B MODEL
**Location:** `app/api/auth/signup/route.ts`

```typescript
const adminKey = req.headers.get("x-admin-key");
if (adminKey !== process.env.ADMIN_SIGNUP_KEY) {
    return NextResponse.json({ error: "Public signup is disabled." }, { status: 403 });
}
```

**Current Status:**
- ⚠️ Local `.env`: Using placeholder `ADMIN_SIGNUP_KEY=secure-admin-key-123`
- ⚠️ Vercel: **NOT YET SET** (needs to be added)

**Issue:** The signup form (`app/auth/signup/page.tsx`) does NOT send the `x-admin-key` header, meaning ALL public signups will fail with 403.

**Impact:** Users cannot sign up through the UI.

---

### 🔄 TRANSITION PLAN: B2B Invitation-Only Model

With the new B2B model (see `B2B_INVITATION_AUTH_PLAN.md`), this issue becomes **irrelevant**:

| Current State | New B2B Model |
|--------------|---------------|
| Public signup form exists but broken | Public signup form **REMOVED** |
| ADMIN_SIGNUP_KEY required | ADMIN_SIGNUP_KEY **DEPRECATED** |
| Users self-register | Admin creates tenants after payment |
| Signup → Verify email → Login | Payment → Admin creates tenant → Owner sets password |

**Action Items:**
1. ✅ Document the B2B model (completed)
2. ⏳ Remove/replace public signup form with "Contact Sales" message
3. ⏳ Remove ADMIN_SIGNUP_KEY from codebase
4. ⏳ Remove from `.env` and Vercel
5. ⏳ Implement admin tenant creation flow

**Timeline:** Part of Phase 1 implementation

---

#### 2. Staff Invitation Email Not Sent
**Location:** `app/api/staff/invite/route.ts`

```typescript
// 7. Send Email (Log for Phase 6 MVP)
console.log(`[Email Service] Invitation Sent to ${email}`);
console.log(`[Email Service] Link: http://localhost:3000/auth/accept-invite?token=${token}`);
```

**Issue:** Email is only logged to console, not actually sent. Staff won't receive invitation links.

**Impact:** Staff can only be invited by manually sharing the link.

---

#### 3. Signup Form Missing x-admin-key Header
**Location:** `app/auth/signup/page.tsx`

The form submits without the required header, making it non-functional.

---

### 🟡 Medium Issues

#### 4. No Rate Limiting
**Issue:** No rate limiting on auth endpoints:
- `/api/auth/signup`
- `/api/auth/signin` (via NextAuth)
- `/api/auth/forgot-password`

**Risk:** Brute force attacks, credential stuffing.

---

#### 5. Token Storage in Same Table
**Location:** All tokens use `VerificationToken` model

```typescript
// Used for BOTH:
// - Email verification tokens (24hr)
// - Password reset tokens (1hr)
```

**Issue:** No distinction between token types. A password reset token could theoretically be used for email verification if the identifier matches.

---

#### 6. Session Update After Tenant Creation
**Issue:** After onboarding, the session needs to be updated with new tenant info. This relies on NextAuth's `update` trigger which may not persist correctly in all scenarios.

---

#### 7. No Email Service Fallback
**Issue:** If Resend API fails, emails silently fail:

```typescript
try {
    await sendVerificationEmail(email, result.verificationToken);
} catch (emailError) {
    console.error("Failed to send verification email:", emailError);
    // User created but can't verify!
}
```

---

### 🟢 Minor Issues

#### 8. Hardcoded Localhost in Invite Link
```typescript
console.log(`Link: http://localhost:3000/auth/accept-invite?token=${token}`);
```

Should use `process.env.NEXTAUTH_URL`.

---

#### 9. Username Uniqueness Not Enforced
The `User.username` field is not marked as unique in the schema:

```prisma
model User {
  username String  // Not @unique
}
```

---

#### 10. Missing Staff Invitation Email Template
The `lib/email.ts` has templates for:
- ✅ Verification email
- ✅ Password reset email
- ❌ Staff invitation email (missing)

---

## Security Concerns

### Authentication Security

| Concern | Status | Notes |
|---------|--------|-------|
| Password Hashing | ✅ Secure | bcrypt with 12 rounds |
| Credential Storage | ✅ Secure | Passwords never returned in responses |
| Session Security | ✅ JWT | Tokens signed with secret |
| Email Verification | ✅ Required | Blocks login until verified |
| Token Expiry | ✅ Implemented | Different expiry per type |
| CSRF Protection | ✅ NextAuth | Built-in CSRF tokens |

### Potential Vulnerabilities

| Risk | Severity | Mitigation Needed |
|------|----------|-------------------|
| No rate limiting | High | Add rate limiting middleware |
| Token enumeration | Medium | Use secure random tokens (already done) |
| Email enumeration on forgot-password | Low | Already handled (same response) |
| Session fixation | Low | JWT strategy prevents this |
| Open redirect | Low | Review redirect URLs |

---

## Questions for Refinement

### Authentication Questions

1. **Should public signup be enabled?**
   - Current: Disabled (requires admin key that's not sent by the form)
   - **Current Key Status:** Using placeholder `secure-admin-key-123` locally, NOT set in Vercel
   - Options:
     - a) Enable public signup (remove admin key check) ← **Recommended for SaaS**
     - b) Keep admin-only and manually create accounts
     - c) Implement Stripe checkout flow for paid signups
   
   > **❓ DECISION NEEDED:** What is your preferred signup flow?

2. **Is OAuth/Social Login required?**
   - ✅ **DECIDED: NO** - Email-only authentication is sufficient
   - No implementation needed for Google/GitHub providers

3. **Is 2FA/MFA needed?**
   - For which roles? (Owner only? All users?)
   - Method: TOTP, SMS, Email?

4. **What should happen when login fails?**
   - Current: Generic "Invalid credentials" message
   - Should we lock accounts after N failed attempts?

### Multi-Tenancy Questions

5. **Can users belong to multiple tenants?**
   - Current: No (1 user = 1 tenant)
   - Is this intentional? Some staff may work at multiple locations.

6. **Should tenant slug be changeable after creation?**
   - Current: Set once during registration
   - Affects: Digital menu URLs (`/{slug}/menu`)

7. **What happens to tenant data on SUSPENDED status?**
   - Current: Users can't access data
   - Should data be archived/deleted after X days?

8. **Is sub-tenant/branch support needed?**
   - Current: Flat structure (1 tenant = 1 business)
   - Some businesses have multiple branches

### Email Questions

9. **Is the current email provider (Resend) permanent?**
   - Current: Resend API
   - Should we abstract the email service for future changes?

10. **What emails are needed beyond current implementation?**
    - ❌ Staff invitation (needs implementation)
    - ❌ Order confirmation (for customers)
    - ❌ Low stock alerts
    - ❌ Daily/weekly reports

11. **Should email templates be customizable per tenant?**
    - Current: Hardcoded "syncPos" branding
    - Tenants may want their own branding

### Staff Management Questions

12. **What roles can invite what roles?**
    - Current: OWNER can invite all, MANAGER can invite CASHIER/KITCHEN
    - Is this correct?

13. **Can staff be deactivated vs deleted?**
    - Current: `User.isActive` field exists but not used in auth
    - Should inactive users be blocked from login?

14. **Is there a maximum staff limit per tenant?**
    - Current: No limit
    - Might be needed for pricing tiers

### Signup Flow Questions

15. **What's the intended signup flow?**
    - Option A: Public signup → email verification → ready
    - Option B: Stripe payment → account created → set password
    - Option C: Admin creates account → user receives invite

16. **The current signup form is non-functional. What's the fix?**
    - Remove the admin key requirement?
    - Add the key to the form (defeats purpose)?
    - Remove the public signup form entirely?

---

## Recommendations

### Immediate Fixes (High Priority)

1. **Fix Signup Flow** - Decide on public vs admin-only signup and fix accordingly
2. **Implement Staff Invitation Email** - Actually send the email using Resend
3. **Add Rate Limiting** - Use `@upstash/ratelimit` or similar
4. **Use Environment URL for Invite Links** - Replace hardcoded localhost

### Short-Term Improvements

5. **Add Email Template for Staff Invitation**
6. **Enforce Username Uniqueness** in Prisma schema
7. **Add Token Type Distinction** - Separate tables or type field
8. **Implement Account Lockout** after failed login attempts

### Long-Term Considerations

9. **Abstract Email Service** for provider flexibility
10. **Consider Multi-Tenant User Support** if needed
11. **Implement Audit Logging** for security events
12. **Add OAuth Providers** if social login is desired

---

## Appendix: Environment Variables Required

```bash
# Authentication
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secret-key
ADMIN_SIGNUP_KEY=your-admin-key  # Only if keeping admin-only signup

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxx
RESEND_FROM_EMAIL=noreply@your-domain.com

# Database
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...

# Stripe (if implementing paid signup)
STRIPE_SECRET_KEY=sk_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx
```

---

## Sign-Off

- [ ] Reviewed by: _______________
- [ ] Questions answered: _______________
- [ ] Implementation priority agreed: _______________
