import { ChevronLeft, ChevronRight, MoreHorizontal, Moon, Sun } from 'lucide-react'

interface MainNavProps {
  weekRange: string
  isCurrentWeek: boolean
  onPrevWeek: () => void
  onNextWeek: () => void
  onJumpToday: () => void
  onOpenSettings: () => void
  theme: 'light' | 'dark' | 'system'
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void
}

export function MainNav({
  weekRange,
  isCurrentWeek,
  onPrevWeek,
  onNextWeek,
  onJumpToday,
  onOpenSettings,
  theme,
  onThemeChange
}: MainNavProps) {
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  return (
    <header className="py-4 bg-stone-50/90 dark:bg-stone-950/90">
      <div className="flex items-center justify-between">
        {/* Previous Week */}
        <button
          onClick={onPrevWeek}
          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
          aria-label="Previous week"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2} />
        </button>

        {/* Center: Week Range */}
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

        {/* Next Week / Theme Toggle / Settings */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={onNextWeek}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 active:opacity-50 transition-all duration-150"
            aria-label="Next week"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} />
          </button>
          
          {/* Theme Toggle */}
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
