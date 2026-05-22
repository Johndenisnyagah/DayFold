import { useRef, useEffect, useState, memo } from 'react'
import type { DayData, Task } from '@/types'
import { TaskList } from './TaskList'

interface WeekViewProps {
  days: DayData[]
  expandedDateKey: string | null
  onDayExpand: (dateKey: string) => void
  tasks: Record<string, Task[]>
  onAddTask: (dateKey: string, text: string) => void
  onToggleTask: (id: number) => void
  onUpdateTask: (id: number, text: string) => void
  onDeleteTask: (id: number) => void
  yesterdayIncompleteCount?: number
  onCarryOverTasks?: () => void
  onAddTemplate: (text: string, daysOfWeek: number[]) => void
}

/**
 * WeekView Component
 * 
 * PERFORMANCE OPTIMIZATION:
 * Wrapped in React.memo and refactored to pass stable handler references to DayItem.
 * This prevents the entire week view from re-rendering when only one day's tasks change
 * or when global app state (like theme) updates.
 */
export const WeekView = memo(({
  days,
  expandedDateKey,
  onDayExpand,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  yesterdayIncompleteCount,
  onCarryOverTasks,
  onAddTemplate
}: WeekViewProps) => {
  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="flex flex-col divide-y divide-stone-200/60 dark:divide-stone-700/60">
        {days.map((day) => (
          <DayItem
            key={day.dateKey}
            day={day}
            isExpanded={expandedDateKey === day.dateKey}
            onExpand={onDayExpand}
            tasks={tasks[day.dateKey] || []}
            onAddTask={onAddTask}
            onToggleTask={onToggleTask}
            onUpdateTask={onUpdateTask}
            onDeleteTask={onDeleteTask}
            yesterdayIncompleteCount={yesterdayIncompleteCount}
            onCarryOverTasks={onCarryOverTasks}
            onAddTemplate={onAddTemplate}
          />
        ))}
      </div>
    </div>
  )
})

interface DayItemProps {
  day: DayData
  isExpanded: boolean
  onExpand: (dateKey: string) => void
  tasks: Task[]
  onAddTask: (dateKey: string, text: string) => void
  onToggleTask: (id: number) => void
  onUpdateTask: (id: number, text: string) => void
  onDeleteTask: (id: number) => void
  yesterdayIncompleteCount?: number
  onCarryOverTasks?: () => void
  onAddTemplate: (text: string, daysOfWeek: number[]) => void
}

/**
 * DayItem Component
 * 
 * PERFORMANCE OPTIMIZATION:
 * Wrapped in React.memo to skip reconciliation if props haven't changed.
 * Handlers are now stable references that accept the day's dateKey as an argument,
 * allowing us to avoid creating new arrow functions on every render of the parent WeekView.
 */
const DayItem = memo(({
  day,
  isExpanded,
  onExpand,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  yesterdayIncompleteCount,
  onCarryOverTasks,
  onAddTemplate
}: DayItemProps) => {
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(0)

  /**
   * ACCORDION ANIMATION:
   * Dynamically measures the scrollHeight of the task list to provide a
   * concrete height value for CSS transitions, enabling smooth slide animations.
   */
  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight)
    }
  }, [tasks.length, isExpanded])

  /**
   * OPTIMAL OPACITY:
   * Today is always 100%. Future days are 82%. Past days are 50%.
   * This creates a natural visual hierarchy of priority.
   */
  const dayOpacity = (() => {
    if (isExpanded) return 'opacity-100'
    if (day.isToday) return 'opacity-100'
    if (day.isPast) return 'opacity-50 dark:opacity-40'
    return 'opacity-[0.82]'
  })()

  // High-contrast coloring for today's label
  const dayColor = day.isToday
    ? 'text-stone-950 dark:text-stone-50'
    : 'text-stone-900 dark:text-stone-100'

  return (
    <div className={`transition-opacity duration-300 ${dayOpacity}`}>
      {/* Day Header Button */}
      <button
        onClick={() => onExpand(day.dateKey)}
        className="flex items-center justify-between w-full text-left group active:opacity-60 transition-all duration-150"
      >
        <div className="flex-1 py-8">
          {/* Day Label - Large ALL CAPS */}
          <h2
            className={`
              text-[2rem] sm:text-[2.5rem] font-black uppercase
              tracking-tight leading-none
              ${dayColor}
              transition-all duration-300
            `}
            style={{
              fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              letterSpacing: '-0.02em'
            }}
          >
            {day.dayLabel}
          </h2>

          {/* Date Label - Only visible when expanded */}
          <div
            className="overflow-hidden transition-all duration-400 ease-out"
            style={{
              maxHeight: isExpanded ? '24px' : '0px',
              opacity: isExpanded ? 1 : 0,
              marginTop: isExpanded ? '4px' : '0px'
            }}
          >
            <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
              {day.dateLabel}
            </p>
          </div>
        </div>

        {/* Task Count - Only visible when collapsed */}
        {!isExpanded && day.taskCount > 0 && (
          <div className="pr-1">
            <span className="text-xl font-semibold text-stone-400 dark:text-stone-500 tabular-nums">
              {day.taskCount}
            </span>
          </div>
        )}
      </button>

      {/* Expanded Content Area - Smooth height animation */}
      <div
        className="overflow-hidden transition-all duration-400 ease-[cubic-bezier(0.4,0.0,0.2,1)]"
        style={{
          maxHeight: isExpanded ? `${contentHeight}px` : '0px',
          opacity: isExpanded ? 1 : 0
        }}
      >
        <div ref={contentRef} className="pb-6 pt-2">
          <TaskList
            tasks={tasks}
            onAddTask={(text) => onAddTask(day.dateKey, text)}
            onToggleTask={onToggleTask}
            onUpdateTask={onUpdateTask}
            onDeleteTask={onDeleteTask}
            isToday={day.isToday}
            yesterdayIncompleteCount={yesterdayIncompleteCount}
            onCarryOverTasks={onCarryOverTasks}
            onAddTemplate={onAddTemplate}
          />
        </div>
      </div>
    </div>
  )
})
