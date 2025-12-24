# Sentry Setup Guide

## Installation

```bash
npm install @sentry/nextjs --legacy-peer-deps
```

## Configuration

1. Run the Sentry wizard:
```bash
npx @sentry/wizard@latest -i nextjs
```

2. Add your Sentry DSN to `.env.production`:
```env
SENTRY_DSN=your-sentry-dsn-here
SENTRY_ORG=your-org
SENTRY_PROJECT=your-project
```

3. The wizard will create these files:
- `sentry.client.config.ts`
- `sentry.server.config.ts`
- `sentry.edge.config.ts`

## Manual Setup (if wizard doesn't work)

### 1. Create `sentry.client.config.ts`:
```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  
  // Adjust this value in production
  tracesSampleRate: 1.0,
  
  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
  
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  
  integrations: [
    new Sentry.Replay({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});
```

### 2. Create `sentry.server.config.ts`:
```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  
  tracesSampleRate: 1.0,
  
  debug: false,
});
```

### 3. Create `sentry.edge.config.ts`:
```typescript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  
  tracesSampleRate: 1.0,
  
  debug: false,
});
```

### 4. Update `lib/logger.ts` to use Sentry:
```typescript
import * as Sentry from "@sentry/nextjs";

export const logger = {
  error: (message: string, error: Error, context?: LogContext) => {
    if (process.env.NODE_ENV === 'production') {
      // Send to Sentry
      Sentry.captureException(error, {
        extra: { message, ...context },
      });
      
      console.error(JSON.stringify({
        level: 'error',
        message,
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        ...context,
        timestamp: new Date().toISOString(),
      }));
    } else {
      console.error(`[ERROR] ${message}`, error, context);
    }
  },
  // ... rest of logger
};
```

## Environment Variables

Add to `.env.production`:
```env
SENTRY_DSN=https://your-key@sentry.io/your-project-id
NEXT_PUBLIC_SENTRY_DSN=https://your-key@sentry.io/your-project-id
SENTRY_ORG=your-organization
SENTRY_PROJECT=your-project-name
SENTRY_AUTH_TOKEN=your-auth-token
```

## Testing

Test Sentry integration:
```typescript
// In any API route or page
import * as Sentry from "@sentry/nextjs";

// Trigger a test error
Sentry.captureException(new Error("Test error from POS app"));
```

## Benefits

- **Error Tracking**: Automatic error capture and reporting
- **Performance Monitoring**: Track slow API routes and pages
- **Release Tracking**: Monitor errors by deployment
- **User Context**: See which users are affected
- **Source Maps**: View original code in error stack traces

## Next Steps

1. Install Sentry: `npm install @sentry/nextjs --legacy-peer-deps`
2. Run wizard: `npx @sentry/wizard@latest -i nextjs`
3. Add DSN to environment variables
4. Deploy and test
5. Monitor errors at https://sentry.io
