## 2026-03-01 - [Security Headers & Type Safety]
**Vulnerability:** Lack of security headers (CSP, HSTS, etc.) and use of `any` types in error handling.
**Learning:** Even local-first SPAs require robust security headers to prevent clickjacking and XSS. Proper type checking in catch blocks prevents runtime errors and information leakage.
**Prevention:** Always include a comprehensive `vercel.json` with CSP and avoid `any` in catch blocks by using `instanceof Error`.
