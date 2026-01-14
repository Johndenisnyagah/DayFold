import { ChevronLeft, ChevronRight, MoreHorizontal, Moon, Sun } from 'lucide-react'

interface MainNavProps {
  weekRange: string
  isCurrentWeek: boolean
  onPrevWeek: () => void
  onNextWeek: () => void
  onJumpToday: () => void
  onOpenSettings: () => void
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void
  isDark: boolean
}

/**
 * MainNav Component
 * 
 * The primary navigation header for the application.
 * - Displays the current week range.
 * - Provides navigation between weeks (Prev/Next).
 * - Includes a "Today" jump button (only when looking at a different week).
 * - Houses quick-access controls for theme toggling and settings.
 */
export function MainNav({
  weekRange,
  isCurrentWeek,
  onPrevWeek,
  onNextWeek,
  onJumpToday,
  onOpenSettings,
  onThemeChange,
  isDark
}: MainNavProps) {
  return (
    <header className="py-4 bg-stone-50/90 dark:bg-stone-950/90">
      <div className="flex items-center justify-between">
        {/* PREVIOUS WEEK NAVIGATION */}
        <button
          onClick={onPrevWeek}
          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
          aria-label="Previous week"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2} />
        </button>

        {/* CENTER COLUMN: Date Range & "Today" Shortcut */}
        <div className="flex flex-col items-center gap-0.5">
          <h1 className="text-sm font-medium text-stone-600 dark:text-stone-300">
            {weekRange}
          </h1>
          {!isCurrentWeek && (
            <button
              onClick={onJumpToday}
              className="text-[10px] font-bold uppercase tracking-[0.1em] text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 active:opacity-50 transition-all duration-150"
            >
              Today
            </button>
          )}
        </div>

        {/* ACTION CONTROLS */}
        <div className="flex items-center gap-0.5">
          {/* Next Week Navigation */}
          <button
            onClick={onNextWeek}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
            aria-label="Next week"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} />
          </button>

          {/* Quick-toggle Theme */}
          <button
            onClick={() => onThemeChange(isDark ? 'light' : 'dark')}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun className="w-5 h-5" strokeWidth={2} />
            ) : (
              <Moon className="w-5 h-5" strokeWidth={2} />
            )}
          </button>

          {/* Open Settings Modal */}
          <button
            onClick={onOpenSettings}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
            aria-label="Settings"
          >
            <MoreHorizontal className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      </div>
    </header>
  )
}
