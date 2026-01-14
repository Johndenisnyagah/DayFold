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
import { useTheme } from '@/components/ThemeToggle'
import {
  db,
  initializePreferences,
  getPreferences,
  updatePreferences,
  addTask,
  updateTask,
  deleteTask,
  toggleTaskComplete,
  formatDateKey,
  getWeekDates,
  getTodayDateKey,
  carryOverIncompleteTasks,
  getYesterdayIncompleteCount,
  type UserPreferences
} from '@/lib/db'
import type { DayData, Task } from '@/types'

function App() {
  // ========================================================================
  // STATE MANAGEMENT
  // ========================================================================

  const { theme, setTheme, isDark } = useTheme()

  // Current week being displayed
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(new Date())

  // Which day is expanded in the accordion view
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(getTodayDateKey())

  // Settings modal visibility
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // User preferences (theme, week start day)
  const [preferences, setPreferences] = useState<UserPreferences>({
    theme: 'system',
    weekStartsOn: 'monday'
  })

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

  // Calculate week start based on user preference (Monday or Sunday)
  useEffect(() => {
    const today = new Date()
    const dayOfWeek = today.getDay()  // 0 = Sunday, 1 = Monday, etc.

    // Calculate how many days to subtract to get to start of week
    let daysToSubtract = preferences.weekStartsOn === 'monday'
      ? (dayOfWeek === 0 ? 6 : dayOfWeek - 1)  // If Sunday, go back 6 days
      : dayOfWeek                                // If Sunday already, go back 0

    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - daysToSubtract)
    weekStart.setHours(0, 0, 0, 0)

    setCurrentWeekStart(weekStart)
  }, [preferences.weekStartsOn])

  // ========================================================================
  // DATA LOADING & PROCESSING
  // ========================================================================

  // Generate array of 7 dates for the current week
  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart])

  // Reactively load all tasks for the current week from IndexedDB
  // useLiveQuery auto-updates when database changes
  const allTasks = useLiveQuery(async () => {
    const startKey = formatDateKey(weekDates[0])
    const endKey = formatDateKey(weekDates[6])
    return db.tasks
      .where('dateKey')
      .between(startKey, endKey, true, true)
      .toArray()
  }, [weekDates])

  // Group tasks by date for easier lookup
  const tasksByDate = useMemo(() => {
    const grouped: Record<string, Task[]> = {}
    if (allTasks) {
      for (const task of allTasks) {
        if (!grouped[task.dateKey]) {
          grouped[task.dateKey] = []
        }
        grouped[task.dateKey].push(task)
      }
      // Sort tasks by order only - no reordering by completion status
      for (const dateKey in grouped) {
        grouped[dateKey].sort((a, b) => a.order - b.order)
      }
    }
    return grouped
  }, [allTasks])

  // Generate day data for each day of the week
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
        isPast: date < new Date(new Date().setHours(0, 0, 0, 0)),
        taskCount: tasksByDate[dateKey]?.length || 0,
        date
      }
    })
  }, [weekDates, tasksByDate])

  // ========================================================================
  // UI STATE & NAVIGATION
  // ========================================================================

  // Toggle day expansion (clicking same day collapses it)
  const handleDayToggle = useCallback((dateKey: string) => {
    setExpandedDateKey(prev => prev === dateKey ? null : dateKey)
  }, [])

  // Format week range for header display
  const weekRange = useMemo(() => {
    const start = weekDates[0]
    const end = weekDates[6]
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    const startStr = `${monthNames[start.getMonth()]} ${start.getDate()}`
    const endStr = `${monthNames[end.getMonth()]} ${end.getDate()}`

    return `${startStr} – ${endStr}`
  }, [weekDates])

  // Check if viewing current week (for "Today" button visibility)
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

  const handleJumpToday = useCallback(() => {
    const today = new Date()
    const dayOfWeek = today.getDay()

    let daysToSubtract = preferences.weekStartsOn === 'monday'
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
    await addTask(dateKey, text)
  }, [])

  const handleToggleTask = useCallback(async (id: number) => {
    await toggleTaskComplete(id)
  }, [])

  const handleUpdateTask = useCallback(async (id: number, text: string) => {
    await updateTask(id, { text })
  }, [])

  const handleDeleteTask = useCallback(async (id: number) => {
    await deleteTask(id)
  }, [])

  // Settings handlers
  const handleUpdatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    await updatePreferences(updates)
    const prefs = await getPreferences()
    if (prefs) {
      setPreferences(prefs)
    }
  }, [])

  const handleThemeChange = useCallback((newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme)
    handleUpdatePreferences({ theme: newTheme })
  }, [setTheme, handleUpdatePreferences])

  // Get yesterday's incomplete count
  const yesterdayIncompleteCount = useLiveQuery(async () => {
    return await getYesterdayIncompleteCount()
  }, [])

  // Handle carry over tasks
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
          theme={theme}
          onThemeChange={handleThemeChange}
          isDark={isDark}
        />
        <main className="pb-12">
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
          />
        </main>
      </AppShell>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
        onThemeChange={handleThemeChange}
      />

      <Analytics />
    </>
  )
}

export default App
