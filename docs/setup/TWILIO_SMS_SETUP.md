# Twilio SMS Setup for syncPOS Multi-Tenant Architecture

This document explains how to set up Twilio SMS notifications for the Fraud & Anomaly Guard agent across all tenants.

## Overview

The syncPOS system uses a **single Twilio account** (owned by the platform) to send SMS alerts to all tenant owners. This is a centralized approach where:

- **Platform Admin**: Owns the Twilio account and pays for SMS credits
- **Tenant Owners**: Receive SMS alerts to their registered phone numbers
- **Cost Model**: SMS costs can be included in subscription pricing or billed separately

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     syncPOS Platform                         │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Twilio Account (Platform)               │    │
│  │         TWILIO_ACCOUNT_SID + AUTH_TOKEN              │    │
│  │              TWILIO_PHONE_NUMBER                     │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
│  ┌──────────────────────┴──────────────────────────────┐    │
│  │              Anomaly Detection Engine                │    │
│  │         (Scans all tenants for fraud)                │    │
│  └──────────────────────┬──────────────────────────────┘    │
│                         │                                    │
│         ┌───────────────┼───────────────┐                   │
│         ▼               ▼               ▼                   │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │ Tenant A │    │ Tenant B │    │ Tenant C │              │
│  │ Owner    │    │ Owner    │    │ Owner    │              │
│  │ +6012... │    │ +6019... │    │ +6017... │              │
│  └──────────┘    └──────────┘    └──────────┘              │
└─────────────────────────────────────────────────────────────┘
```

## Setup Instructions

### 1. Create Twilio Account

1. Go to [Twilio Console](https://www.twilio.com/console)
2. Sign up or log in
3. Get your credentials from the dashboard:
   - **Account SID**: Found on the main dashboard
   - **Auth Token**: Click to reveal on the dashboard

### 2. Get a Phone Number

1. In Twilio Console, go to **Phone Numbers** → **Buy a Number**
2. For Malaysian recipients, you can use:
   - A Malaysian number (+60...) for local sending
   - A US/UK number (cheaper, but shows international number to recipients)
3. Ensure the number has **SMS capabilities**

**Recommended for Malaysia:**
- Start with a US/UK Twilio number (cheaper)
- Upgrade to Malaysian number if local presence is needed

### 3. Set Environment Variables

Add these to your Vercel environment variables and `.env.local`:

```bash
# Twilio SMS Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1234567890  # Your Twilio phone number with country code
```

### 4. Configure in Vercel

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add each variable for **Production**, **Preview**, and **Development**

## Multi-Tenant Considerations

### Phone Number Storage

Each tenant owner's phone number is stored in the `User` model:

```prisma
model User {
  // ... other fields
  phone String?  // Phone number for SMS notifications (+60123456789)
}
```

### How SMS Routing Works

1. **Anomaly Detected** → Alert created in database
2. **Notification Service** → Looks up tenant owner's phone
3. **Format Check** → Ensures phone has country code (defaults to +60 for Malaysia)
4. **Send via Twilio** → Uses platform's Twilio credentials
5. **Delivery** → Owner receives SMS on their personal phone

### Per-Tenant Phone Format

The system automatically formats Malaysian numbers:

```typescript
// Input: 0123456789 → Output: +60123456789
// Input: +60123456789 → Output: +60123456789 (unchanged)
// Input: 123456789 → Output: +60123456789
```

## SMS Message Format

```
🚨 syncPOS Security Alert

Unusual Void Activity Detected

Staff Ahmad has 15 voids in 2 hours. This is significantly above...

Potential Loss: RM 450.00

View: https://syncpos.xyz/home

- Restoran ABC
```

**Character Limit:** Messages are truncated to ~160 chars for SMS (descriptions limited to 100 chars).

## Cost Considerations

### Twilio Pricing (as of Dec 2024)

| Route | Cost per SMS |
|-------|--------------|
| US Number → Malaysia | ~$0.08 |
| Malaysian Number → Malaysia | ~$0.05 |
| US Number → US | ~$0.01 |

### Monthly Estimates

| Tenants | Alerts/Month | Est. Cost |
|---------|--------------|-----------|
| 10 | ~50 | ~$4/month |
| 50 | ~250 | ~$20/month |
| 100 | ~500 | ~$40/month |

**Note:** Only MEDIUM, HIGH, and CRITICAL alerts trigger SMS. LOW alerts are dashboard-only.

## Alternative Approaches

### Option A: Per-Tenant Twilio (Not Implemented)
Each tenant brings their own Twilio credentials. More complex but no SMS costs for platform.

### Option B: WhatsApp Business API (Future)
Requires Meta Business verification. More familiar to Malaysian users but more complex setup.

### Option C: Telegram Bot (Future)
Free, but requires users to opt-in via Telegram.

## Troubleshooting

### SMS Not Sending

1. Check environment variables are set correctly
2. Verify phone number format includes country code
3. Check Twilio Console for error logs
4. Ensure Twilio account has sufficient balance

### Wrong Country Code

Edit the default country code in `lib/notifications/anomaly-alerts.ts`:

```typescript
// Change +60 to your default country code
formattedPhone = formattedPhone.startsWith('0') 
  ? '+60' + formattedPhone.substring(1)  // Malaysia
  : '+60' + formattedPhone;
```

### Rate Limiting

Twilio has no hard rate limits for verified accounts, but:
- New accounts: 1 SMS/second
- Verified accounts: 100+ SMS/second
- Consider batching for high-volume scenarios

## Security Notes

1. **Never expose Twilio credentials** in client-side code
2. **Validate phone numbers** before storing in database
3. **Log SMS activity** for audit purposes
4. **Monitor Twilio dashboard** for unusual activity

## Database Migration

After adding the `phone` field to the User model, run:

```bash
npx prisma migrate dev --name add_user_phone_field
```

For production:
```bash
npx prisma migrate deploy
```

## Testing

Test SMS notifications locally:

```bash
# Set environment variables
export TWILIO_ACCOUNT_SID=ACxxxxxxxxx
export TWILIO_AUTH_TOKEN=xxxxxxxxx
export TWILIO_PHONE_NUMBER=+1234567890

# Run anomaly test
npx tsx scripts/seed-anomaly-data.ts
npx tsx scripts/test-anomaly-tools.ts
```

Or use Twilio's test credentials for sandbox testing without real SMS delivery.
