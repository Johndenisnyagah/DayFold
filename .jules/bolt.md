## 2025-05-22 - Decryption Cache Implementation
**Learning:** AES-GCM decryption of many items (e.g., in a weekly view) is expensive and blocks the main thread. Caching plaintext results in a synchronous Map significantly improves perceived performance. populating the cache during encryption saves a subsequent decryption round-trip.
**Action:** Always implement a size-limited cache for expensive cryptographic operations on frequently accessed data. Ensure cache is cleared when security context (keys) change.

## 2025-05-23 - Stabilizing Render Loops for Memoization
**Learning:** `React.memo` is only effective if prop references are stable. Passing anonymous arrow functions in `.map()` (e.g., `onToggle={() => handler(id)}`) is a common anti-pattern that breaks memoization by creating new function instances on every render.
**Action:** Shift ID-specific logic into the child component or use `useCallback` to maintain stable function references in parent components.

## 2025-05-23 - Object Mutation for GC Optimization
**Learning:** While React state is immutable, mutating transient objects freshly fetched from a database (like Dexie/IndexedDB) before they reach application state is a safe and effective way to reduce object allocations and Garbage Collection (GC) pressure during bulk processing.
**Action:** Use direct property assignment for data enrichment (like decryption) on objects that haven't been integrated into the component tree yet.
