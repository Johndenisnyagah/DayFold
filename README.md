# DayFold

Dayfold is a calm, minimal weekly task manager with iOS-inspired aesthetics. Its built as a local-first web app — all your data stays in your browser, no accounts, no servers, no tracking.

**🔗 Live Demo:** [https://day-fold.vercel.app](https://day-fold.vercel.app)

![DayFold Dark Mode](./public/screenshots/Screenshot%202026-01-10%20164944.png)
![DayFold Light Mode](./public/screenshots/Screenshot%20light%20mode.png)

## Features

### Core Functionality
- **Week View** - Focus on one week at a time with a clean accordion interface
- **Task Management** - Add, edit, complete, and delete tasks with inline editing
- **Swipe-to-Delete** - Mobile-friendly gesture to quickly remove tasks
- **Browser Notifications** - Smart reminders for remaining tasks (PWA-ready)
- **Activity Calendar** - Track your consistency with an iOS-style minimal activity grid
- **Weekly Progress** - A stylistic line chart in Settings to visualize your task completion trends
- **Dark Mode** - Robust, system-aware theme switching with OS-level sync
- **Customization** - Choose Monday or Sunday as your week start, and manage themes in Settings
- **Recurring Tasks** - Set tasks to repeat daily, on weekdays, weekends, or custom days of the week with full editing support
- **Export & Import** - Back up your data to a JSON file or restore from a backup with automatic deduplication

### Design Philosophy
- **Calm Aesthetics** - iOS-inspired design with system fonts and subtle animations
- **Local-First** - All data stored in browser IndexedDB, works completely offline
- **Privacy-First** - No tracking, no analytics, no external dependencies. All task data is **encrypted at rest** using AES-GCM (256-bit).
- **Mobile Optimized** - PWA support with service workers for reliable notifications and "Add to Home Screen" experience
- **Security-Minded** - Personal master key generated per installation; tasks are readable only by your app.

## Getting Started

### Prerequisites
- Node.js 18+ (or any modern Node version)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd dayfold
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173` (or the URL shown in your terminal)

### Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` folder, ready to deploy to any static hosting service.

## Usage Guide

### Managing Tasks
- **Add a task**: Type in the input field and press Enter or click the plus icon
- **Complete a task**: Click the checkbox - task gets a strikethrough
- **Edit a task**: Click on the task text to edit inline
- **Delete a task**: Swipe left on a task to reveal the orange "Delete" button, or swipe fully to the left to delete instantly
- **Expand a day**: Click on any day name to view/manage tasks
- **Collapse a day**: Click the expanded day name again to minimize
- **Make task recurring**: Click the repeat icon next to the "Add" button or hover over an existing task to set a schedule

### Importing Yesterday's Tasks
When viewing today's tasks, you'll see a banner if yesterday has incomplete tasks:
- Shows count of importable tasks
- Click "Import" to copy them to today
- Imported tasks appear at the bottom of your list
- Banner disappears after import

### Week Navigation
- **Previous/Next week**: Click the arrow buttons in the header
- **Jump to today**: When viewing a different week, click "TODAY" to return
- **Current week**: Week range is shown in the center of the header

### Settings & Appearance
Click the three-dot menu icon to:
- **Activity Calendar**: View your task completion consistency over the last month. Completed days are highlighted with joined blocks for consecutive wins.
- **Weekly Progress**: A smooth, stylized line chart visualizes your "Total" vs "Completed" tasks for the current week, helping you see your output at a glance.
- **Appearance**: Switch between Light/Dark/System theme. The app reactively tracks your OS settings in System mode.
- **Week Start**: Choose Monday or Sunday as your week start.
- **Manage Recurring Tasks**: View, edit, and delete your active task templates in the settings menu. Edited changes reflect instantly on your tasks.
- **Notifications**: Enable browser reminders to keep you on track.
- **Export & Import**: Export your entire task list and recurring templates to a JSON file for backup. Import back at any time; the app ensures no duplicates are created.
- **Error Protection**: A global error banner will notify you if storage is full or if a database operation fails.

## Tech Stack

### Core Framework
- **React 19.2.0** - Modern React with hooks and concurrent features
- **TypeScript 5.9.3** - Type-safe development
- **Vite 7.2.4** - Lightning-fast build tool and dev server

### Styling
- **Tailwind CSS v4.1.17** - Utility-first CSS framework
- **System Fonts** - Native iOS/macOS fonts for authentic feel
- **Stone Color Palette** - Calm, neutral colors

### Data Layer
- **Dexie.js 4.0.11** - Modern IndexedDB wrapper
- **dexie-react-hooks 1.1.7** - Reactive database queries
- **Local-First Architecture** - All data stays in browser

### UI Components
- **Radix UI** - Accessible, unstyled components for dialogs and dropdowns
- **Lucide React** - Crisp, consistent icons
- **Custom Animations** - CSS transitions for smooth interactions
- **Service Workers** - Native PWA support for background sync and notifications
- **Web Crypto API** - Industry-standard AES-GCM encryption for data at rest

### Key Dependencies
```json
{
  "react": "^19.2.0",
  "typescript": "^5.9.3",
  "vite": "^7.2.4",
  "tailwindcss": "^4.1.17",
  "dexie": "^4.0.11",
  "dexie-react-hooks": "^1.1.7"
}
```

## Project Structure

```
dayfold/
├── src/
│   ├── components/          # React components
│   │   ├── AppShell.tsx     # Main layout wrapper
│   │   ├── MainNav.tsx      # Week navigation header
│   │   ├── WeekView.tsx     # Week accordion view
│   │   ├── TaskList.tsx     # Task management
│   │   ├── SettingsModal.tsx # User preferences
│   │   ├── ThemeToggle.tsx  # Theme management
│   │   ├── RecurrencePicker.tsx # Selection for recurring days
│   │   ├── WeeklyCompletion.tsx # Line chart visualization
│   │   ├── ActivityCalendar.tsx # Monthly completion tracking
│   │   └── ErrorBanner.tsx      # Global database error notification
│   ├── lib/
│   │   ├── db.ts            # Database layer (Dexie)
│   │   └── crypto.ts        # AES-GCM encryption utilities
│   ├── types/               # TypeScript definitions
│   │   └── index.ts         # Type definitions
│   ├── App.tsx              # Main application
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles
├── public/                  # Static assets
│   ├── sw.js                # Service Worker for PWA/Notifications
│   └── ...
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Data Storage

### IndexedDB Schema

**Tasks Table**
- `id` - Auto-increment primary key
- `dateKey` - Date string (YYYY-MM-DD)
- `text` - Encrypted task description (AES-GCM)
- `completed` - Boolean completion status
- `order` - Position in list (0-based)
- `createdAt` - Unix timestamp
- `updatedAt` - Unix timestamp
- `carriedFrom` - Original date if imported (optional)
- `templateId` - ID of the recurrence template (optional)
- `iv` - Initialization vector for decryption

**Templates Table**
- `id` - Auto-increment primary key
- `text` - Encrypted task description (AES-GCM)
- `daysOfWeek` - Array of numbers (0-6)
- `active` - Boolean status
- `createdAt` - Unix timestamp
- `updatedAt` - Unix timestamp
- `iv` - Initialization vector for decryption

**Preferences Table**
- `id` - Auto-increment primary key
- `theme` - 'light' | 'dark' | 'system'
- `weekStartsOn` - 'monday' | 'sunday'
- `encryptionKey` - Master key for the device (Uint8Array)

### Data Persistence
- All data is stored locally in your browser's IndexedDB
- No cloud sync, no external servers
- Clear browser data to reset everything
- Data survives page refreshes and browser restarts

## Design Decisions

### Typography
- System font stack for native feel: `system-ui, -apple-system, BlinkMacSystemFont`
- Day labels: Bold, uppercase, 2-2.5rem size
- Task text: 14px regular for readability

### Colors
- **Stone palette** - Neutral, calm colors from Tailwind
- **Orange accents** - #f97316 (orange-500) for interactive elements
- **Opacity levels** - 100% today, 82% future, 50% past

### Animations
- **500ms duration** - Consistent timing for all transitions
- **Cubic-bezier easing** - Smooth, natural motion
- **Strikethrough animation** - Scales from left to right on complete
- **Input border** - Orange line grows from left when typing
- **Cinematic Line Charts** - Ultra-thin lines with a meditative 30s draw-in animation and subtle brand-orange glows for a premium feel

### Layout
- **Max-width: 512px** - Optimal reading width
- **Centered content** - Focus on tasks, not chrome
- **Accordion pattern** - One day expanded at a time
- **Minimal header** - 16px height, quiet text

## Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Code Organization

- **Component Structure** - Each component is self-contained with props interface
- **Database Layer** - All DB operations in `src/lib/db.ts`
- **Type Safety** - Full TypeScript coverage with strict mode
- **Code Comments** - Comprehensive JSDoc-style comments

### Key Files to Know

- `src/App.tsx` - Main application logic and state management
- `src/lib/db.ts` - Database schema and CRUD operations
- `src/components/TaskList.tsx` - Task management interface
- `src/components/WeekView.tsx` - Week accordion view
- `src/index.css` - Tailwind configuration and global styles

## Deployment

DayFold is a static web app and can be deployed anywhere:

### Recommended Hosts
- **Vercel** - `vercel --prod`
- **Netlify** - Drag & drop `dist/` folder
- **GitHub Pages** - Push `dist/` to `gh-pages` branch
- **Cloudflare Pages** - Connect repository

### Build Command
```bash
npm run build
```

### Output Directory
```
dist/
```

## Contributing

This is a personal project, but suggestions are welcome! Feel free to:
- Open issues for bugs or feature requests
- Fork and experiment with your own modifications
- Share design feedback

## License

MIT License - See [LICENSE](LICENSE) file for details.

Copyright (c) 2026 John Denis Nyagah

## Acknowledgments

- Design inspiration: iOS Reminders app, Things 3
- Icons: Lucide React
- Color palette: Tailwind CSS Stone
- Database: Dexie.js team

---

**Built with care for people who want to stay organized with total privacy.**

*Last updated: February 12, 2026*
