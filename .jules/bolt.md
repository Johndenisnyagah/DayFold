## 2025-05-14 - AES-GCM Decryption Bottleneck
**Learning:** Decrypting task data on every render or data refresh using `window.crypto.subtle.decrypt` (AES-GCM) is computationally expensive and can block the main thread, especially when fetching multiple tasks for a week view.
**Action:** Implement a size-limited `decryptionCache` to memoize results based on the IV and ciphertext. Additionally, optimize database queries to fetch only necessary metadata (like `order` or `completed`) when full text decryption isn't required for the operation.
