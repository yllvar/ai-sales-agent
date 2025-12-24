# Production Deployment Guide
## NextAuth.js + Neon PostgreSQL

This guide will walk you through preparing your POS application for production deployment with NextAuth.js authentication and Neon PostgreSQL database.

---

## ⚠️ IMPORTANT: Read This First

**Before following this deployment guide, you MUST review and fix the critical issues identified in:**

📋 **[PRODUCTION_READINESS_GAPS.md](./PRODUCTION_READINESS_GAPS.md)**

This document identifies **15 critical production readiness gaps** including:
- 🔴 Multiple Prisma Client instances causing connection pool exhaustion
- 🔴 Unprotected API routes allowing unauthorized access
- 🔴 Client-side environment variable exposure
- 🟡 Missing input validation and rate limiting
- 🟡 Inconsistent error handling

**Estimated time to fix critical issues:** 2-3 days

---

## Table of Contents
1. [Environment Configuration](#1-environment-configuration)
2. [Database Setup](#2-database-setup)
3. [Authentication Security](#3-authentication-security)
4. [Email Service Integration](#4-email-service-integration)
5. [Deployment Checklist](#5-deployment-checklist)
6. [Monitoring & Maintenance](#6-monitoring--maintenance)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Environment Configuration

### 1.1 Generate Secure Secrets

**NEXTAUTH_SECRET** - Generate a cryptographically secure secret:

```bash
# Option 1: Using OpenSSL
openssl rand -base64 32

# Option 2: Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 1.2 Production Environment Variables

Create a `.env.production` file (DO NOT commit this to Git):

```env
# ============================================
# DATABASE (Neon PostgreSQL)
# ============================================

# Production Database URL (Transaction Pooler)
DATABASE_URL="postgresql://[user]:[password]@[host]-pooler.neon.tech/[database]?sslmode=require"

# Direct Connection URL (for migrations)
DIRECT_URL="postgresql://[user]:[password]@[host].neon.tech/[database]?sslmode=require"

# ============================================
# AUTHENTICATION (NextAuth.js)
# ============================================

# NextAuth Secret (CRITICAL - Generate new for production!)
NEXTAUTH_SECRET="your-production-secret-here-use-openssl-rand-base64-32"

# Production URL (Update with your actual domain)
NEXTAUTH_URL="https://yourdomain.com"

# ============================================
# EMAIL SERVICE (Choose one)
# ============================================

# Option 1: Resend (Recommended)
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxx"
RESEND_FROM_EMAIL="noreply@yourdomain.com"

# Option 2: SendGrid
# SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxx"
# SENDGRID_FROM_EMAIL="noreply@yourdomain.com"

# Option 3: AWS SES
# AWS_REGION="us-east-1"
# AWS_ACCESS_KEY_ID="xxxxxxxxxxxxxxxxxxxx"
# AWS_SECRET_ACCESS_KEY="xxxxxxxxxxxxxxxxxxxx"
# AWS_SES_FROM_EMAIL="noreply@yourdomain.com"

# ============================================
# EXTERNAL APIS
# ============================================

# Weather API
WEATHER_API="your-openweathermap-api-key"

# ============================================
# OPTIONAL: MONITORING & ANALYTICS
# ============================================

# Sentry (Error Tracking)
# SENTRY_DSN="https://xxxxxxxxxxxxxxxxxxxx@sentry.io/xxxxxxxxxxxxxxxxxxxx"

# Vercel Analytics (if deploying to Vercel)
# Already configured via Vercel dashboard
```

### 1.3 Environment Variable Security

**Critical Rules:**
- ✅ Never commit `.env`, `.env.production`, or `.env.local` to Git
- ✅ Use different secrets for development and production
- ✅ Rotate secrets regularly (every 90 days minimum)
- ✅ Use your hosting platform's secret management (Vercel Secrets, Railway Variables, etc.)

---

## 2. Database Setup

### 2.1 Neon Production Database

#### Create Production Database

1. **Log in to Neon Console**: https://console.neon.tech
2. **Create New Project** (or use existing)
3. **Create Production Branch**:
   ```
   Branch Name: production
   Compute Size: Choose based on traffic (0.25 - 7 CU)
   ```

#### Get Connection Strings

From your Neon dashboard, copy:
- **Pooled Connection** → `DATABASE_URL`
- **Direct Connection** → `DIRECT_URL`

### 2.2 Run Production Migrations

```bash
# Set production environment
export NODE_ENV=production

# Run migrations against production database
npx prisma migrate deploy

# Generate Prisma Client
npx prisma generate

# Verify migration status
npx prisma migrate status
```

### 2.3 Database Optimization

#### Enable Connection Pooling

Neon automatically provides connection pooling via the pooled connection string. Ensure you're using it for `DATABASE_URL`.

#### Configure Prisma for Production

Update `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
  
  // Production optimizations
  relationMode = "prisma"
}

generator client {
  provider = "prisma-client-js"
  
  // Production optimizations
  binaryTargets = ["native", "linux-musl-openssl-3.0.x"]
  previewFeatures = ["fullTextSearch", "fullTextIndex"]
}
```

#### Database Indexes

Ensure critical indexes exist for performance:

```sql
-- Add indexes for frequently queried fields
CREATE INDEX IF NOT EXISTS idx_user_email ON "User"(email);
CREATE INDEX IF NOT EXISTS idx_session_token ON "Session"("sessionToken");
CREATE INDEX IF NOT EXISTS idx_verification_token ON "VerificationToken"(token);
CREATE INDEX IF NOT EXISTS idx_account_user ON "Account"("userId");
CREATE INDEX IF NOT EXISTS idx_transaction_date ON "Transaction"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_product_stock ON "ProductStock"(name);
```

Run via Neon SQL Editor or:

```bash
npx prisma db execute --file ./prisma/indexes.sql
```

### 2.4 Database Backups

Neon provides automatic backups, but also:

1. **Enable Point-in-Time Recovery** (PITR) in Neon dashboard
2. **Set up automated exports** (optional):
   ```bash
   # Weekly backup script
   pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql
   ```

---

## 3. Authentication Security

### 3.1 Update NextAuth Configuration

Edit `lib/auth.ts`:

```typescript
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { compare } from "bcryptjs";
import prisma from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        // PRODUCTION: Check if email is verified
        if (!user.emailVerified) {
          throw new Error("Please verify your email before signing in");
        }

        const isCorrectPassword = await compare(
          credentials.password,
          user.password
        );

        if (!isCorrectPassword) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  // PRODUCTION: Enable debug only in development
  debug: process.env.NODE_ENV === "development",
  
  // PRODUCTION: Security settings
  useSecureCookies: process.env.NODE_ENV === "production",
  cookies: {
    sessionToken: {
      name: `${process.env.NODE_ENV === "production" ? "__Secure-" : ""}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
};
```

### 3.2 Rate Limiting

Install rate limiting package:

```bash
npm install @upstash/ratelimit @upstash/redis
```

Create rate limiter utility `lib/rate-limit.ts`:

```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Create a new ratelimiter that allows 5 requests per 10 seconds
export const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "10 s"),
  analytics: true,
});
```

Apply to auth routes:

```typescript
// app/api/auth/signin/route.ts
import { ratelimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { success } = await ratelimit.limit(ip);
  
  if (!success) {
    return new Response("Too many requests", { status: 429 });
  }
  
  // ... rest of signin logic
}
```

### 3.3 CSRF Protection

NextAuth.js includes CSRF protection by default. Ensure it's enabled:

```typescript
// middleware.ts
export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/home/:path*",
    "/product/:path*",
    "/transaction/:path*",
    "/setting/:path*",
  ],
};
```

### 3.4 Password Policy

Update signup validation:

```typescript
// app/api/auth/signup/route.ts
function validatePassword(password: string): boolean {
  // Minimum 8 characters, at least one uppercase, one lowercase, one number
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return regex.test(password);
}

export async function POST(req: Request) {
  const { password, ...rest } = await req.json();
  
  if (!validatePassword(password)) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters with uppercase, lowercase, and number" },
      { status: 400 }
    );
  }
  
  // ... rest of signup logic
}
```

---

## 4. Email Service Integration

### 4.1 Install Resend (Recommended)

```bash
npm install resend
```

### 4.2 Create Email Templates

Create `lib/email/templates.ts`:

```typescript
export const emailTemplates = {
  verification: (name: string, verificationUrl: string) => ({
    subject: "Verify your email address",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Verify Email</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #4F46E5;">Welcome to POS System!</h1>
            <p>Hi ${name},</p>
            <p>Thank you for signing up. Please verify your email address by clicking the button below:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" 
                 style="background-color: #4F46E5; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Verify Email Address
              </a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #666; font-size: 12px;">
              If you didn't create an account, you can safely ignore this email.
            </p>
          </div>
        </body>
      </html>
    `,
  }),

  passwordReset: (name: string, resetUrl: string) => ({
    subject: "Reset your password",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Reset Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #4F46E5;">Password Reset Request</h1>
            <p>Hi ${name},</p>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #4F46E5; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666;">${resetUrl}</p>
            <p>This link will expire in 1 hour.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #666; font-size: 12px;">
              If you didn't request a password reset, you can safely ignore this email.
            </p>
          </div>
        </body>
      </html>
    `,
  }),
};
```

### 4.3 Create Email Service

Create `lib/email/send.ts`:

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  try {
    const data = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "noreply@yourdomain.com",
      to,
      subject,
      html,
    });

    console.log("Email sent successfully:", data);
    return { success: true, data };
  } catch (error) {
    console.error("Email sending failed:", error);
    return { success: false, error };
  }
}
```

### 4.4 Update API Routes to Send Emails

Update `app/api/auth/signup/route.ts`:

```typescript
import { sendEmail } from "@/lib/email/send";
import { emailTemplates } from "@/lib/email/templates";

export async function POST(req: Request) {
  // ... existing user creation code ...

  // Generate verification token
  const verificationToken = randomBytes(32).toString("hex");
  const tokenExpiry = new Date(Date.now() + 24 * 3600000);

  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token: verificationToken,
      expires: tokenExpiry,
    },
  });

  // Send verification email
  const verificationUrl = `${process.env.NEXTAUTH_URL}/auth/verify-email?token=${verificationToken}`;
  
  const emailContent = emailTemplates.verification(name, verificationUrl);
  await sendEmail({
    to: email,
    subject: emailContent.subject,
    html: emailContent.html,
  });

  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      message: "Account created! Please check your email to verify your account.",
    },
    { status: 201 }
  );
}
```

Update `app/api/auth/forgot-password/route.ts`:

```typescript
import { sendEmail } from "@/lib/email/send";
import { emailTemplates } from "@/lib/email/templates";

export async function POST(req: Request) {
  // ... existing code ...

  const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${resetToken}`;
  
  const emailContent = emailTemplates.passwordReset(user.name, resetUrl);
  await sendEmail({
    to: email,
    subject: emailContent.subject,
    html: emailContent.html,
  });

  return NextResponse.json({
    message: "If an account exists, a password reset link has been sent.",
  });
}
```

---

## 5. Deployment Checklist

### 5.1 Pre-Deployment

- [ ] **Environment Variables**
  - [ ] All production env vars set in hosting platform
  - [ ] `NEXTAUTH_SECRET` is unique and secure
  - [ ] `NEXTAUTH_URL` points to production domain
  - [ ] Database URLs are production Neon endpoints
  - [ ] Email service API keys configured

- [ ] **Database**
  - [ ] Production migrations completed
  - [ ] Indexes created
  - [ ] Backups enabled
  - [ ] Connection pooling verified

- [ ] **Code**
  - [ ] Remove all `console.log` statements with sensitive data
  - [ ] Remove development-only URLs from responses
  - [ ] Email verification required for login
  - [ ] Rate limiting implemented
  - [ ] Error messages don't leak sensitive info

- [ ] **Security**
  - [ ] HTTPS enabled (automatic on most platforms)
  - [ ] CORS configured properly
  - [ ] CSP headers set
  - [ ] Security headers configured

### 5.2 Deployment Platforms

#### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables
vercel env add NEXTAUTH_SECRET production
vercel env add DATABASE_URL production
vercel env add DIRECT_URL production
# ... add all other env vars
```

#### Railway

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Link project
railway link

# Deploy
railway up

# Set environment variables via dashboard
```

#### Docker (Self-hosted)

Create `Dockerfile`:

```dockerfile
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build Next.js
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### 5.3 Post-Deployment

- [ ] **Verify Functionality**
  - [ ] Sign up flow works
  - [ ] Email verification emails sent
  - [ ] Sign in works
  - [ ] Password reset works
  - [ ] Protected routes redirect properly
  - [ ] Sign out works

- [ ] **Performance**
  - [ ] Database queries optimized
  - [ ] Page load times acceptable
  - [ ] No memory leaks

- [ ] **Monitoring**
  - [ ] Error tracking configured (Sentry)
  - [ ] Uptime monitoring (UptimeRobot, Pingdom)
  - [ ] Database monitoring (Neon dashboard)

---

## 6. Monitoring & Maintenance

### 6.1 Error Tracking with Sentry

```bash
npm install @sentry/nextjs
```

Initialize Sentry:

```bash
npx @sentry/wizard@latest -i nextjs
```

### 6.2 Database Monitoring

Monitor via Neon Dashboard:
- Query performance
- Connection pool usage
- Storage usage
- Active connections

### 6.3 Regular Maintenance Tasks

**Weekly:**
- [ ] Review error logs
- [ ] Check database performance
- [ ] Monitor disk usage

**Monthly:**
- [ ] Review and rotate API keys
- [ ] Update dependencies
- [ ] Review user feedback

**Quarterly:**
- [ ] Rotate `NEXTAUTH_SECRET`
- [ ] Security audit
- [ ] Performance optimization review

---

## 7. Troubleshooting

### Common Issues

#### 1. "Invalid credentials" on production but works locally

**Solution:** Ensure `NEXTAUTH_URL` is set correctly and uses HTTPS.

#### 2. Database connection errors

**Solution:** 
- Verify `DATABASE_URL` and `DIRECT_URL` are correct
- Check Neon project is active
- Verify IP allowlist if configured

#### 3. Emails not sending

**Solution:**
- Verify email service API key
- Check email service logs
- Ensure `RESEND_FROM_EMAIL` domain is verified

#### 4. Session not persisting

**Solution:**
- Check cookie settings in `lib/auth.ts`
- Ensure `useSecureCookies` is true in production
- Verify domain configuration

#### 5. CORS errors

**Solution:** Configure Next.js headers in `next.config.js`:

```javascript
module.exports = {
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: process.env.NEXTAUTH_URL },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,PUT,DELETE,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version" },
        ],
      },
    ];
  },
};
```

---

## 8. Security Best Practices

### 8.1 Security Headers

Add to `next.config.js`:

```javascript
const securityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on'
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload'
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin'
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()'
  }
];

module.exports = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};
```

### 8.2 Input Validation

Always validate and sanitize user input:

```typescript
import { z } from "zod";

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  name: z.string().min(2).max(50),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
});

export async function POST(req: Request) {
  const body = await req.json();
  const validated = signupSchema.safeParse(body);
  
  if (!validated.success) {
    return NextResponse.json(
      { error: validated.error.errors },
      { status: 400 }
    );
  }
  
  // ... proceed with validated data
}
```

---

## Conclusion

Following this guide ensures your POS application is production-ready with:
- ✅ Secure authentication
- ✅ Reliable database connection
- ✅ Email notifications
- ✅ Proper error handling
- ✅ Performance optimization
- ✅ Security best practices

**Need Help?**
- NextAuth.js Docs: https://next-auth.js.org
- Neon Docs: https://neon.tech/docs
- Prisma Docs: https://www.prisma.io/docs

**Last Updated:** December 2025
