import { X, Trash2, Repeat2, Bell } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type UserPreferences } from '@/lib/db'
import { ActivityCalendar } from './ActivityCalendar'
import { ThemeToggle } from './ThemeToggle'
import { WeeklyCompletion } from './WeeklyCompletion'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: UserPreferences
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void
  onDeleteTemplate: (id: number) => void
}

export function SettingsModal({
  isOpen,
  onClose,
  preferences,
  onUpdatePreferences,
  onThemeChange,
  onDeleteTemplate
}: SettingsModalProps) {
  const templates = useLiveQuery(() => db.templates.toArray()) || []

  if (!isOpen) return null

  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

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
            {/* Theme Setting */}
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
                Theme
              </label>
              <ThemeToggle theme={preferences.theme} onThemeChange={onThemeChange} />
            </div>

            {/* Week Start Setting */}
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

            {/* Recurring Tasks Setting */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
                <Repeat2 className="w-4 h-4 text-orange-500" />
                Recurring Tasks
              </label>
              {templates.length > 0 ? (
                <div className="space-y-2">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl"
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                          {template.text}
                        </p>
                        <div className="flex gap-1 mt-1">
                          {dayLabels.map((label, i) => (
                            <span
                              key={i}
                              className={`text-[9px] font-bold w-4 h-4 flex items-center justify-center rounded-full ${template.daysOfWeek.includes(i)
                                ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400'
                                : 'text-stone-300 dark:text-stone-600'
                                }`}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => template.id && onDeleteTemplate(template.id)}
                        className="p-2 text-stone-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-stone-400 dark:text-stone-500 italic py-2 px-1">
                  none
                </p>
              )}
            </div>

            {/* Notification Settings */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-6">
              <div className="flex items-center justify-between mb-4">
                <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300">
                  <Bell className="w-4 h-4 text-orange-500" />
                  Browser Notifications
                </label>
                <button
                  onClick={async () => {
                    if (!preferences.notificationsEnabled) {
                      const { requestNotificationPermission } = await import('@/lib/notifications')
                      const permission = await requestNotificationPermission()
                      if (permission === 'granted') {
                        onUpdatePreferences({ notificationsEnabled: true })
                      }
                    } else {
                      onUpdatePreferences({ notificationsEnabled: false })
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${preferences.notificationsEnabled ? 'bg-orange-500' : 'bg-stone-200 dark:bg-stone-700'
                    }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>

              {preferences.notificationsEnabled && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="space-y-2">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Notify me of remaining tasks at:
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {preferences.notificationTimes.map((time, index) => (
                        <div key={index} className="flex items-center gap-2 bg-stone-50 dark:bg-stone-800/50 p-2 rounded-lg border border-stone-100 dark:border-stone-800">
                          <input
                            type="time"
                            value={time}
                            onChange={(e) => {
                              const newTimes = [...preferences.notificationTimes]
                              newTimes[index] = e.target.value
                              onUpdatePreferences({ notificationTimes: newTimes })
                            }}
                            className="bg-transparent text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none w-full [color-scheme:light_dark]"
                          />
                          <button
                            onClick={() => {
                              const newTimes = preferences.notificationTimes.filter((_, i) => i !== index)
                              onUpdatePreferences({ notificationTimes: newTimes })
                            }}
                            className="p-1 text-stone-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {preferences.notificationTimes.length < 5 && (
                        <button
                          onClick={() => {
                            onUpdatePreferences({
                              notificationTimes: [...preferences.notificationTimes, '12:00']
                            })
                          }}
                          className="flex items-center justify-center gap-1 p-2 rounded-lg border border-dashed border-stone-200 dark:border-stone-700 text-stone-500 hover:border-orange-500 hover:text-orange-500 transition-colors"
                        >
                          <span className="text-sm font-medium">+ Add Time</span>
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Weekly Completion */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-6">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-4 px-1">
                Weekly Progress
              </label>
              <WeeklyCompletion weekStartsOn={preferences.weekStartsOn} />
            </div>

            {/* Activity Calendar */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-2 pb-4">
              <ActivityCalendar />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
