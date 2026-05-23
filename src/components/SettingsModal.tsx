import { useState } from 'react'
import { X, Trash2, Repeat2, Bell, Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type UserPreferences, type RecurrenceTemplate, decryptTemplate, exportData, importData } from '@/lib/db'
import { ActivityCalendar } from './ActivityCalendar'
import { ThemeToggle } from './ThemeToggle'
import { WeeklyCompletion } from './WeeklyCompletion'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: UserPreferences
  onUpdatePreferences: (updates: Partial<UserPreferences>) => void
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void
  onUpdateTemplate: (id: number, updates: Partial<RecurrenceTemplate>) => void
  onDeleteTemplate: (id: number) => void
}

export function SettingsModal({
  isOpen,
  onClose,
  preferences,
  onUpdatePreferences,
  onThemeChange,
  onUpdateTemplate,
  onDeleteTemplate
}: SettingsModalProps) {
  const templates = useLiveQuery(async () => {
    const all = await db.templates.toArray()
    return Promise.all(all.map(decryptTemplate))
  }) || []
  const [notificationError, setNotificationError] = useState<'DENIED' | 'IOS_LIMITATION' | null>(null)
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const handleExport = async () => {
    try {
      setIsExporting(true)
      const data = await exportData()
      const blob = new Blob([data], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const date = new Date().toISOString().split('T')[0]
      a.href = url
      a.download = `dayfold-backup-${date}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setIsImporting(true)
      setImportStatus(null)
      const text = await file.text()
      const result = await importData(text)
      setImportStatus({
        type: 'success',
        message: `Imported ${result.tasksImported} tasks and ${result.templatesImported} templates.`
      })
    } catch (err) {
      console.error('Import failed:', err)
      setImportStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to import data.'
      })
    } finally {
      setIsImporting(false)
      // Reset input
      e.target.value = ''
    }
  }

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
              aria-label="Close settings"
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
                <div className="space-y-4">
                  {templates.map((template) => (
                    <TemplateItem
                      key={template.id}
                      template={template}
                      onUpdate={(updates: Partial<RecurrenceTemplate>) => template.id && onUpdateTemplate(template.id, updates)}
                      onDelete={() => template.id && onDeleteTemplate(template.id)}
                      dayLabels={dayLabels}
                    />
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
                <div className="flex items-center gap-3">
                  {notificationError && (
                    <span className="text-[10px] text-red-500 font-medium animate-in fade-in slide-in-from-right-2">
                      {notificationError === 'IOS_LIMITATION' ? 'iOS Settings Required' : 'Permission Denied'}
                    </span>
                  )}
                  <button
                    onClick={async () => {
                      setNotificationError(null)
                      if (!preferences.notificationsEnabled) {
                        try {
                          const { requestNotificationPermission } = await import('@/lib/notifications')
                          const permission = await requestNotificationPermission()
                          if (permission === 'granted') {
                            onUpdatePreferences({ notificationsEnabled: true })
                          } else {
                            setNotificationError('DENIED')
                          }
                        } catch (err) {
                          if (err instanceof Error && err.message === 'IOS_LIMITATION') {
                            setNotificationError('IOS_LIMITATION')
                          } else {
                            setNotificationError('DENIED')
                          }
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
              </div>

              {notificationError === 'IOS_LIMITATION' && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl animate-in zoom-in-95 duration-200">
                  <p className="text-xs text-blue-700 dark:text-blue-400 font-medium leading-relaxed">
                    <strong>To enable notifications on iPhone:</strong><br />
                    1. Tap the Share icon (↑) in Safari<br />
                    2. Select <strong>"Add to Home Screen"</strong><br />
                    3. Open the app from your home screen and try again.
                  </p>
                </div>
              )}

              {notificationError === 'DENIED' && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl animate-in zoom-in-95 duration-200">
                  <p className="text-xs text-red-700 dark:text-red-400 font-medium leading-relaxed">
                    Notifications are disabled in your browser settings. Please reset permissions for this site to enable them.
                  </p>
                </div>
              )}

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

            {/* Data Management */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-6 pb-8">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-4 px-1">
                Data Management
              </label>

              {importStatus && (
                <div className={`mb-4 p-3 rounded-xl flex items-start gap-3 animate-in zoom-in-95 duration-200 ${importStatus.type === 'success' ? 'bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20' : 'bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20'}`}>
                  {importStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                  )}
                  <p className={`text-xs font-medium leading-relaxed ${importStatus.type === 'success' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                    {importStatus.message}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleExport}
                  disabled={isExporting}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl font-medium hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>Export JSON</span>
                </button>

                <div className="relative">
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    disabled={isImporting}
                    className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    id="import-upload"
                  />
                  <label
                    htmlFor="import-upload"
                    className="flex items-center justify-center gap-2 py-3 px-4 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl font-medium hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import JSON</span>
                  </label>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-center px-1">
                <p className="text-[11px] text-stone-400 dark:text-stone-500 leading-relaxed">
                  Export your tasks and recurring templates to a JSON file for backup.
                </p>
                <p className="text-[11px] text-stone-400 dark:text-stone-500 leading-relaxed">
                  Importing will add data without overwriting existing entries.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}

interface TemplateItemProps {
  template: RecurrenceTemplate
  onUpdate: (updates: Partial<RecurrenceTemplate>) => void
  onDelete: () => void
  dayLabels: string[]
}

function TemplateItem({ template, onUpdate, onDelete, dayLabels }: TemplateItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(template.text)
  const [editDays, setEditDays] = useState(template.daysOfWeek)

  const handleSave = () => {
    if (editText.trim() && (editText !== template.text || JSON.stringify(editDays) !== JSON.stringify(template.daysOfWeek))) {
      onUpdate({ text: editText.trim(), daysOfWeek: editDays })
    }
    setIsEditing(false)
  }

  const toggleDay = (dayIndex: number) => {
    setEditDays(prev =>
      prev.includes(dayIndex)
        ? prev.filter(d => d !== dayIndex)
        : [...prev, dayIndex].sort()
    )
  }

  if (isEditing) {
    return (
      <div className="p-3 bg-stone-50 dark:bg-stone-800/80 rounded-xl border border-orange-500/30 dark:border-orange-500/20 space-y-3 animate-in zoom-in-95 duration-200">
        <div className="relative">
          <input
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value.substring(0, 200))}
            maxLength={200}
            className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg px-3 py-1.5 pr-16 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-orange-500 transition-colors"
            autoFocus
          />
          {editText.length > 150 && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 tabular-nums pointer-events-none">
              {editText.length}/200
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {dayLabels.map((label, i) => (
              <button
                key={i}
                onClick={() => toggleDay(i)}
                className={`text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded-full transition-all ${editDays.includes(i)
                  ? 'bg-orange-500 text-white'
                  : 'bg-stone-200 dark:bg-stone-700 text-stone-400 dark:text-stone-500 hover:bg-stone-300 dark:hover:bg-stone-600'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setEditText(template.text)
                setEditDays(template.daysOfWeek)
                setIsEditing(false)
              }}
              className="px-3 py-1 text-xs font-medium text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!editText.trim() || editDays.length === 0}
              className="px-3 py-1 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600 disabled:opacity-50 transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl group hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
      <div className="flex-1 min-w-0 pr-4" onClick={() => setIsEditing(true)}>
        <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
          {template.text}
        </p>
        <div className="flex gap-1 mt-1">
          {dayLabels.map((label, i) => (
            <span
              key={i}
              className={`text-[9px] font-bold w-4 h-4 flex items-center justify-center rounded-full ${template.daysOfWeek.includes(i)
                ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400'
                : 'text-stone-200 dark:text-stone-600'
                }`}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setIsEditing(true)}
          className="p-2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors"
          aria-label="Edit template"
        >
          <Repeat2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            if (window.confirm('Delete this recurring task template?')) {
              onDelete()
            }
          }}
          className="p-2 text-stone-400 hover:text-red-500 transition-colors"
          aria-label="Delete template"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
