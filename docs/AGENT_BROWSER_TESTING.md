# Agent browser testing without Turnstile

Real browsers driven by agents cannot pass the Turnstile tick (Cloudflare returns error 600010 or asks for a human). The E2E Access service token skips Turnstile and the lease, so give the browser that identity instead. Never use it for human visitors. Every use is logged (`edge.e2e.bypass`); send `X-CI-Run-Id` (digits, 5 to 20) with test traffic or the Security dashboard reads it as an incident.

The secret comes from the cloud environment variables `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`. Never paste it into chat, a repo or a screenshot.

## 1. Playwright (headless or headed)

```js
const headers = { 'CF-Access-Client-Id': process.env.CF_ACCESS_CLIENT_ID, 'CF-Access-Client-Secret': process.env.CF_ACCESS_CLIENT_SECRET, 'X-CI-Run-Id': String(Date.now()) };
const context = await browser.newContext({ extraHTTPHeaders: headers });   // every request carries the token
// Or open a bridge session once and drop the headers from page traffic:
await context.request.post('https://lab.0trust.dev/api/auth/e2e-session', { headers });   // Set-Cookie lands in the context
```

## 2. Real Chrome / Remote Control pane (no header control)

Use a profile with no human Access session. Install a header-modifier extension, scope it to `lab.0trust.dev` and set the two headers. Load any `https://lab.0trust.dev/...` page once, then `fetch('/api/auth/e2e-session', { method: 'POST' })` from the page. After that the `CF_Authorization` cookie carries the identity, so the extension can be switched off. `DELETE /api/auth/e2e-session` clears it. Do this in a throwaway or test profile, not in KB's signed-in Chrome, because the cookie replaces the human session in that browser.

Verify after deploy: `GET /api/auth/me` returns `authenticated: true`, and `GET /api/lease/<slug>/status` returns `enabled: false` with the cookie only.
