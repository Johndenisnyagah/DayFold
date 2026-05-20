## 2025-05-22 - [Character Limit Feedback & Accessibility]
**Learning:** For apps with hard character limits on tasks, providing a subtle, appearing-on-demand counter is more delightful than a static one. Using dynamic ARIA labels that include the task text provides significantly better context for screen reader users when navigating lists of tasks.
**Action:** Always implement a character counter for limited inputs that appears at ~75% of the limit. Ensure checkbox-style buttons have dynamic ARIA labels reflecting their target state and object.
