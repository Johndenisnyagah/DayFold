## 2025-05-22 - Decryption Cache Implementation
**Learning:** AES-GCM decryption of many items (e.g., in a weekly view) is expensive and blocks the main thread. Caching plaintext results in a synchronous Map significantly improves perceived performance. populating the cache during encryption saves a subsequent decryption round-trip.
**Action:** Always implement a size-limited cache for expensive cryptographic operations on frequently accessed data. Ensure cache is cleared when security context (keys) change.

## 2026-05-21 - Task List Memoization & Stable Callbacks
**Learning:** React list rendering performance is heavily impacted by anonymous function closures in prop handlers (e.g., `onToggle={() => handler(id)}`). This forces re-renders even when using `React.memo`.
**Action:** Always refactor child components to accept raw IDs and invoke stable parent handlers directly. This ensures prop stability and enables effective use of `React.memo` to skip unnecessary reconciliation for list items.
