## 2025-05-22 - [Dynamic Character Counters]
**Learning:** For inputs with hard character limits, a character counter that only appears when the user is close to the limit (e.g. >75%) provides essential feedback without cluttering the minimalist UI.
**Action:** Implement conditional visibility for counters (e.g., `text.length > 150` for a 200 char limit) and ensure adequate input padding to prevent overlap with counters and action buttons.
