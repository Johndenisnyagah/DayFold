## 2025-05-22 - Decryption Cache Implementation
**Learning:** AES-GCM decryption of many items (e.g., in a weekly view) is expensive and blocks the main thread. Caching plaintext results in a synchronous Map significantly improves perceived performance. populating the cache during encryption saves a subsequent decryption round-trip.
**Action:** Always implement a size-limited cache for expensive cryptographic operations on frequently accessed data. Ensure cache is cleared when security context (keys) change.
