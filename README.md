# DayFold

A calm, minimal weekly task manager with iOS-inspired aesthetics. Local-first, privacy-first, no accounts or tracking.

**[🔗 Live Demo](https://day-fold.vercel.app)**

![DayFold Dark Mode](./public/screenshots/Screenshot%202026-01-10%20164944.png)
![DayFold Light Mode](./public/screenshots/Screenshot%20light%20mode.png)

## Features

- **Week View** with clean accordion interface
- **Task Management** - Add, edit, complete, and delete with inline editing
- **Swipe-to-Delete** - Mobile-friendly gestures
- **Recurring Tasks** - Daily, weekdays, weekends, or custom schedules
- **Browser Notifications** (PWA-ready)
- **Activity Calendar** - iOS-style minimal tracking
- **Weekly Progress** - Line chart visualization in Settings
- **Dark Mode** - System-aware theme switching
- **Customization** - Monday/Sunday week start, theme management
- **Export & Import** - JSON backup with auto-deduplication
- **Local-First** - All data in IndexedDB, works offline
- **Encrypted** - AES-GCM 256-bit encryption at rest
- **Zero Tracking** - No analytics or external dependencies

## Quick Start

**Prerequisites:** Node.js 18+, npm or yarn

**Setup:**
```bash
git clone <repository-url>
cd dayfold
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

**Production Build:**
```bash
npm run build
```

## Usage

- **Add task**: Type and press Enter or click +
- **Complete**: Click checkbox
- **Edit**: Click task text
- **Delete**: Swipe left or fully delete with gesture
- **Expand/Collapse**: Click day name
- **Recurring**: Click repeat icon next to Add button

---

Local-first. Privacy-focused. Calming design. That's DayFold.