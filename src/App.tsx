/**
 * DayFold - Main Application Component
 * 
 * A calm, local-first weekly task manager with iOS-inspired aesthetics.
 * All data is stored locally in IndexedDB with no external dependencies.
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Analytics } from '@vercel/analytics/react'
import { AppShell } from '@/components/AppShell'
import { MainNav } from '@/components/MainNav'
import { WeekView } from '@/components/WeekView'
import { SettingsModal } from '@/components/SettingsModal'
import { ErrorBanner } from '@/components/ErrorBanner'
import { useTheme } from '@/hooks/useTheme'
import { useNotifications } from '@/hooks/useNotifications'
import {
  initializePreferences,
  getPreferences,
  updatePreferences,
  addTask,
  updateTask,
  deleteTask,
  toggleTaskComplete,
  formatDateKey,
  getTasksForWeek,
  getWeekDates,
  getTodayDateKey,
  carryOverIncompleteTasks,
  getYesterdayIncompleteCount,
  syncRecurringTasks,
  addTemplate,
  updateTemplate,
  deleteTemplate,
  type UserPreferences,
  type RecurrenceTemplate
} from '@/lib/db'
import type { DayData, Task } from '@/types'

/**
 * Utility to calculate the start date of the week based on preference.
 */
function getInitialWeekStart(weekStartsOn: 'monday' | 'sunday') {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const daysToSubtract = weekStartsOn === 'monday'
    ? (dayOfWeek === 0 ? 6 : dayOfWeek - 1)
    : dayOfWeek

  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - daysToSubtract)
  weekStart.setHours(0, 0, 0, 0)
  return weekStart
}

function App() {
  // ========================================================================
  // STATE MANAGEMENT
  // ========================================================================

  const { setTheme, isDark } = useTheme()

  // Tracks the start date (usually Monday or Sunday) of the week currently in view
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => getInitialWeekStart('monday'))

  // Controls which day accordion is open; null means all are collapsed
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(getTodayDateKey())

  // Settings modal visibility state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Persistent user preferences synced with IndexedDB
  const [preferences, setPreferences] = useState<UserPreferences>({
    theme: 'system',
    weekStartsOn: 'monday',
    notificationsEnabled: false,
    notificationTimes: ['09:00', '18:00']
  })

  // Global error state for database operations
  const [dbError, setDbError] = useState<string | null>(null)

  // Synchronization: When the 'weekStartsOn' preference changes, re-calculate the 
  // current week's start date immediately during rendering to avoid layout shifts.
  const [prevWeekStartsOn, setPrevWeekStartsOn] = useState(preferences.weekStartsOn)
  if (preferences.weekStartsOn !== prevWeekStartsOn) {
    setPrevWeekStartsOn(preferences.weekStartsOn)
    setCurrentWeekStart(getInitialWeekStart(preferences.weekStartsOn))
  }

  // Handle browser notifications
  useNotifications(preferences)

  // ========================================================================
  // INITIALIZATION
  // ========================================================================

  // Initialize database and load preferences on mount
  useEffect(() => {
    initializePreferences().then(async () => {
      const prefs = await getPreferences()
      if (prefs) {
        setPreferences(prefs)
        setTheme(prefs.theme)
      }
    })
  }, [setTheme])

  // ========================================================================
  // DATA LOADING & PROCESSING
  // ========================================================================

  // Derived array of 7 Date objects representing the currently viewed week
  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart])

  // Separate effect to handle recurring task synchronization when the week changes
  useEffect(() => {
    syncRecurringTasks(weekDates)
  }, [weekDates])

  /**
   * Reactive query that fetches all tasks for the current week range.
   * Documentation: useLiveQuery automatically re-runs when IndexedDB 'tasks' changes.
   */
  const allTasks = useLiveQuery(async () => {
    return await getTasksForWeek(weekDates[0], weekDates[6])
  }, [weekDates])

  /**
   * Transforms the flat task array into a grouped map for efficient rendering.
   */
  const tasksByDate = useMemo(() => {
    const grouped: Record<string, Task[]> = {}
    if (allTasks) {
      for (const task of allTasks) {
        if (!grouped[task.dateKey]) {
          grouped[task.dateKey] = []
        }
        grouped[task.dateKey].push(task)
      }
      // Sort tasks by internal order property
      for (const dateKey in grouped) {
        grouped[dateKey].sort((a, b) => a.order - b.order)
      }
    }
    return grouped
  }, [allTasks])

  /**
   * Prepares high-level metadata and labels for each day in the week view.
   */
  const days: DayData[] = useMemo(() => {
    const today = getTodayDateKey()
    return weekDates.map((date) => {
      const dateKey = formatDateKey(date)
      const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

      return {
        dateKey,
        dayLabel: dayNames[date.getDay()],
        dateLabel: `${monthNames[date.getMonth()]} ${date.getDate()}`,
        isToday: dateKey === today,
        // Mark past days for reduced opacity styling
        isPast: date < new Date(new Date().setHours(0, 0, 0, 0)),
        taskCount: tasksByDate[dateKey]?.length || 0,
        date
      }
    })
  }, [weekDates, tasksByDate])

  // ========================================================================
  // UI STATE & NAVIGATION
  // ========================================================================

  /**
   * Handles opening/closing of day accordions in the main week view.
   */
  const handleDayToggle = useCallback((dateKey: string) => {
    setExpandedDateKey(prev => prev === dateKey ? null : dateKey)
  }, [])

  // Formats the current week range for header display (e.g., "Jan 12 – Jan 18")
  const weekRange = useMemo(() => {
    const start = weekDates[0]
    const end = weekDates[6]
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    const startStr = `${monthNames[start.getMonth()]} ${start.getDate()}`
    const endStr = `${monthNames[end.getMonth()]} ${end.getDate()}`

    return `${startStr} – ${endStr}`
  }, [weekDates])

  // Helper flag to show/hide the "TODAY" jump button in the navigation bar
  const isCurrentWeek = useMemo(() => {
    const today = getTodayDateKey()
    return days.some(day => day.dateKey === today)
  }, [days])

  // ========================================================================
  // EVENT HANDLERS
  // ========================================================================

  // Week navigation handlers
  const handlePrevWeek = useCallback(() => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(newStart.getDate() - 7)
    setCurrentWeekStart(newStart)
  }, [currentWeekStart])

  const handleNextWeek = useCallback(() => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(newStart.getDate() + 7)
    setCurrentWeekStart(newStart)
  }, [currentWeekStart])

  /**
   * Resets the view to the current calendar week.
   */
  const handleJumpToday = useCallback(() => {
    const today = new Date()
    const dayOfWeek = today.getDay()

    const daysToSubtract = preferences.weekStartsOn === 'monday'
      ? (dayOfWeek === 0 ? 6 : dayOfWeek - 1)
      : dayOfWeek

    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)

    setCurrentWeekStart(weekStart)
    setExpandedDateKey(getTodayDateKey())
  }, [preferences.weekStartsOn])

  // Task handlers
  const handleAddTask = useCallback(async (dateKey: string, text: string) => {
    try {
      await addTask(dateKey, text)
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : 'Failed to add task')
    }
  }, [])

  const handleToggleTask = useCallback(async (id: number) => {
    try {
      await toggleTaskComplete(id)
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : 'Failed to toggle task')
    }
  }, [])

  const handleUpdateTask = useCallback(async (id: number, text: string) => {
    try {
      await updateTask(id, { text })
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : 'Failed to update task')
    }
  }, [])

  const handleDeleteTask = useCallback(async (id: number) => {
    try {
      await deleteTask(id)
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : 'Failed to delete task')
    }
  }, [])

  /**
   * Saves updated settings to the local database and refreshes application state.
   */
  const handleUpdatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    await updatePreferences(updates)
    const prefs = await getPreferences()
    if (prefs) {
      setPreferences(prefs)
    }
  }, [])

  // Template handlers
  const handleAddTemplate = useCallback(async (text: string, daysOfWeek: number[], sourceTaskId?: number) => {
    const templateId = await addTemplate(text, daysOfWeek)

    // Link existing task if it was used to create this template
    if (sourceTaskId) {
      await updateTask(sourceTaskId, { templateId })
    }

    // Sync for the current week to show new recurring tasks immediately
    await syncRecurringTasks(weekDates)
  }, [weekDates])

  const handleUpdateTemplate = useCallback(async (id: number, updates: Partial<RecurrenceTemplate>) => {
    await updateTemplate(id, updates)
    await syncRecurringTasks(weekDates)
  }, [weekDates])

  const handleDeleteTemplate = useCallback(async (id: number) => {
    await deleteTemplate(id)
    await syncRecurringTasks(weekDates)
  }, [weekDates])

  const handleThemeChange = useCallback((newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme)
    handleUpdatePreferences({ theme: newTheme })
  }, [setTheme, handleUpdatePreferences])

  // Reactive query of how many incomplete tasks from yesterday are available to be imported
  const yesterdayIncompleteCount = useLiveQuery(async () => {
    return await getYesterdayIncompleteCount()
  }, [])

  /**
   * Imports incomplete tasks from the previous day into today's list.
   */
  const handleCarryOverTasks = useCallback(async () => {
    await carryOverIncompleteTasks()
  }, [])

  return (
    <>
      <AppShell>
        <MainNav
          weekRange={weekRange}
          isCurrentWeek={isCurrentWeek}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onJumpToday={handleJumpToday}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onThemeChange={handleThemeChange}
          isDark={isDark}
        />
        <main className="pb-12">
          <ErrorBanner message={dbError} onClear={() => setDbError(null)} />
          <WeekView
            days={days}
            expandedDateKey={expandedDateKey}
            onDayExpand={handleDayToggle}
            tasks={tasksByDate}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            yesterdayIncompleteCount={yesterdayIncompleteCount}
            onCarryOverTasks={handleCarryOverTasks}
            onAddTemplate={handleAddTemplate}
          />
        </main>
      </AppShell>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
        onThemeChange={handleThemeChange}
        onUpdateTemplate={handleUpdateTemplate}
        onDeleteTemplate={handleDeleteTemplate}
      />

      <Analytics />
    </>
  )
}

export default App
