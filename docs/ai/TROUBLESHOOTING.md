# 🛠️ AI Troubleshooting Guide

## 🔑 API Key Configuration (CRITICAL)

### The "Double Key" Issue
The application uses Google Gemini in two distinct ways:
1.  **Client-Side (Gemini Live):** Connects directly from the user's browser via WebSocket.
    -   Requires `NEXT_PUBLIC_GEMINI_API_KEY`.
    -   **Must** be public.
    -   **Should** be restricted by "HTTP Referrer" (e.g., `your-domain.vercel.app`) in Google Cloud Console to prevent theft.

2.  **Server-Side (AI Agents):** Connects from Vercel's backend functions.
    -   Requires `GOOGLE_GENERATIVE_AI_API_KEY`.
    -   **Must** be private.
    -   **Cannot** work if the key has "HTTP Referrer" restrictions (because backend calls don't match the browser origin).

### 🚨 Common Failure Mode
If you use the **same API key** for both variables (`NEXT_PUBLIC_...` and `GOOGLE_GENERATIVE_AI_...`), and you add domain restrictions to protect the public one, **the backend agents will fail** (403 Forbidden).

### ✅ The Fix: Use Two Separate Keys
1.  **Key 1 (Public):**
    -   Name: `SyncPOS Public`
    -   Restriction: HTTP Referrers -> `https://your-project.vercel.app/*`
    -   Env Var: `NEXT_PUBLIC_GEMINI_API_KEY`
2.  **Key 2 (Private):**
    -   Name: `SyncPOS Backend`
    -   Restriction: None (or IP address if using Vercel Secure Compute)
    -   Env Var: `GOOGLE_GENERATIVE_AI_API_KEY`

### Diagnosing "Agents Not Responding"
If the Gemini Live voice feature works (client-side) but the Inventory/SOP agents stall or fail (server-side):
1.  Check Vercel Logs for "403 Forbidden" or "API key not valid" errors.
2.  Create a fresh, unrestricted API key.
3.  Assign it to `GOOGLE_GENERATIVE_AI_API_KEY` in Vercel.
4.  Redeploy/Restart.

---

## ✅ Verification Steps (After Fix)

After updating the API key in Vercel Production:

1.  **Wait for Redeploy:** Vercel should automatically redeploy when environment variables change. If not, trigger a manual redeploy from the Vercel dashboard.

2.  **Test Chat Agent:**
    - Navigate to: `https://your-app.vercel.app/agents/chat/BI_ANALYTICS`
    - Send a message: "What were the sales yesterday?"
    - Expected: AI responds with data or "No sales data found" (not a 500/403 error).

3.  **Check Vercel Logs (Optional):**
    - Go to Vercel Dashboard -> Project -> Logs.
    - Look for `POST /api/chat` entries.
    - Verify no "403 Forbidden" or "API key" errors.

4.  **Run Local Integration Test:**
    ```bash
    GOOGLE_GENERATIVE_AI_API_KEY=your_new_key npx tsx scripts/test-ai-integration.ts
    ```
    - Expected: "🎉 Comprehensive Test Passed!"

---

## 📋 Changelog

| Date | Issue | Resolution |
|------|-------|------------|
| 2025-12-17 | AI Agents not responding in Production | Separated `NEXT_PUBLIC_GEMINI_API_KEY` (restricted) from `GOOGLE_GENERATIVE_AI_API_KEY` (unrestricted). User created new backend key without HTTP Referrer restrictions. |
