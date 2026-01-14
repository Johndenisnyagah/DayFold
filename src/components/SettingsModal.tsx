import { X } from 'lucide-react'
import { type UserPreferences } from '@/lib/db'
import { ActivityCalendar } from './ActivityCalendar'
import { ThemeToggle } from './ThemeToggle'
import { WeeklyCompletion } from './WeeklyCompletion'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: UserPreferences
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void
}

export function SettingsModal({
  isOpen,
  onClose,
  preferences,
  onUpdatePreferences,
  onThemeChange
}: SettingsModalProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-x-0 top-12 bottom-12 z-50 flex justify-center px-4 pointer-events-none">
        <div className="w-full max-w-lg bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-700 overflow-hidden flex flex-col pointer-events-auto">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-700">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50">
              Settings
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-6 space-y-8 overflow-y-auto flex-1">
            {/* Appearance Setting */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
                Appearance
              </label>
              <ThemeToggle theme={preferences.theme} onThemeChange={onThemeChange} />
            </div>

            {/* Theme Setting */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
                Week starts on
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdatePreferences({ weekStartsOn: 'monday' })}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${preferences.weekStartsOn === 'monday'
                    ? 'bg-[#1A1A1A] text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                    }`}
                >
                  Monday
                </button>
                <button
                  onClick={() => onUpdatePreferences({ weekStartsOn: 'sunday' })}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${preferences.weekStartsOn === 'sunday'
                    ? 'bg-[#1A1A1A] text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                    }`}
                >
                  Sunday
                </button>
              </div>
            </div>

            {/* Weekly Completion */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-6">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-4 px-1">
                Weekly Progress
              </label>
              <WeeklyCompletion weekStartsOn={preferences.weekStartsOn} />
            </div>

            {/* Activity Calendar */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-2">
              <ActivityCalendar />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
