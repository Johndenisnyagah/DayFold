import { useState, useRef, useEffect, type KeyboardEvent, memo, useCallback } from 'react'
import { X, Plus, Forward, Repeat2 } from 'lucide-react'
import type { Task } from '@/types'
import { RecurrencePicker } from './RecurrencePicker'

interface TaskListProps {
  tasks: Task[]                              // Tasks to display
  onAddTask: (text: string) => void          // Create new task
  onToggleTask: (id: number) => void         // Toggle completion status
  onUpdateTask: (id: number, text: string) => void  // Update task text
  onDeleteTask: (id: number) => void         // Delete task
  isToday?: boolean                          // Is this today's task list?
  yesterdayIncompleteCount?: number          // Count of importable tasks
  onCarryOverTasks?: () => void              // Import yesterday's tasks
  onAddTemplate: (text: string, daysOfWeek: number[], sourceTaskId?: number) => void
}

/**
 * TaskList Component
 * 
 * Orchestrates the list of task items for a single day. 
 * Manages the "Add Task" input and the "Carry Over" banner.
 */
export function TaskList({
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  isToday = false,
  yesterdayIncompleteCount = 0,
  onCarryOverTasks,
  onAddTemplate
}: TaskListProps) {
  const [newTaskText, setNewTaskText] = useState('')
  const [showRecurrence, setShowRecurrence] = useState(false)
  const [recurrenceDays, setRecurrenceDays] = useState<number[]>([])

  /**
   * Stable reference for making an existing task recurring.
   */
  const handleMakeRecurring = useCallback((id: number, text: string, days: number[]) => {
    onAddTemplate(text, days, id)
  }, [onAddTemplate])

  /**
   * Dispatches the add task action and resets local input state.
   */
  const handleAddTask = async () => {
    if (!newTaskText.trim()) {
      setShowRecurrence(false)
      return
    }

    const text = newTaskText.trim()
    const days = [...recurrenceDays]

    // Reset state immediately for better UX
    setNewTaskText('')
    setRecurrenceDays([])
    setShowRecurrence(false)

    if (days.length > 0) {
      await onAddTemplate(text, days)
    } else {
      await onAddTask(text)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddTask()
    }
  }

  return (
    <div className="space-y-2">
      {/* CARRY OVER BANNER: Only shown if yesterday has incomplete tasks and we haven't imported yet. */}
      {isToday && yesterdayIncompleteCount > 0 && onCarryOverTasks && (
        <div className="flex items-center justify-between py-2">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {yesterdayIncompleteCount} task{yesterdayIncompleteCount !== 1 ? 's' : ''} not completed yesterday
          </p>
          <button
            onClick={onCarryOverTasks}
            className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 active:opacity-60 transition-all duration-150"
          >
            <Forward className="w-3.5 h-3.5" strokeWidth={2} />
            Import
          </button>
        </div>
      )}

      {/* TASK LIST: Renders individual task items or a empty state message. */}
      {tasks.length > 0 ? (
        <ul className="space-y-1">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggleTask}
              onUpdate={onUpdateTask}
              onDelete={onDeleteTask}
              onMakeRecurring={handleMakeRecurring}
            />
          ))}
        </ul>
      ) : (
        <div className="py-8 text-center">
          <p className="text-sm text-stone-400 dark:text-stone-500">
            No tasks for this day
          </p>
        </div>
      )}

      {/* ADD TASK INPUT: Features an organic expanding border-bottom on focus. */}
      <div className="pt-2 relative">
        {showRecurrence && (
          <RecurrencePicker
            selectedDays={recurrenceDays}
            onChange={setRecurrenceDays}
            onClose={() => setShowRecurrence(false)}
            onConfirm={handleAddTask}
          />
        )}

        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value.substring(0, 200))}
          onKeyDown={handleKeyDown}
          placeholder={recurrenceDays.length > 0 ? "Repeat this task..." : "Add a task..."}
          className="w-full px-3 py-2 pr-20 text-sm bg-transparent text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none border-b border-transparent"
          maxLength={200}
        />
        {/* Animated underline indicator */}
        <span
          className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-orange-500 dark:bg-orange-400 origin-left transition-transform duration-500 ease-out"
          style={{
            transform: newTaskText ? 'scaleX(1)' : 'scaleX(0)'
          }}
        />

        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
          <button
            onClick={() => setShowRecurrence(!showRecurrence)}
            disabled={!newTaskText.trim()}
            className={`p-2 transition-all duration-300 ${!newTaskText.trim() ? 'opacity-30 cursor-not-allowed' : 'hover:opacity-70 active:opacity-50'} ${recurrenceDays.length > 0 ? 'text-orange-500' : 'text-stone-400'}`}
            aria-label="Set recurrence"
          >
            <Repeat2 className="w-4 h-4" strokeWidth={2} />
          </button>

          <button
            onClick={handleAddTask}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-opacity duration-300 hover:opacity-70 active:opacity-50 z-10"
            aria-label="Add task"
          >
            <Plus
              className={`w-5 h-5 transition-colors duration-300 ${newTaskText
                ? 'text-orange-500 dark:text-orange-400'
                : 'text-stone-400 dark:text-stone-500'
                }`}
              strokeWidth={2}
            />
          </button>
        </div>
      </div>
    </div>
  )
}

interface TaskItemProps {
  task: Task
  onToggle: (id: number) => void
  onUpdate: (id: number, text: string) => void
  onDelete: (id: number) => void
  onMakeRecurring: (id: number, text: string, days: number[]) => void
}

/**
 * TaskItem Component
 * 
 * Individual task row with support for completion toggling, 
 * inline editing, and deletion. Uses optimistic local state for editing.
 */
const TaskItem = memo(({ task, onToggle, onUpdate, onDelete, onMakeRecurring }: TaskItemProps) => {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(task.text)
  const [showRecurrence, setShowRecurrence] = useState(false)
  const [taskRecurrenceDays, setTaskRecurrenceDays] = useState<number[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Swipe-to-delete state
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [startX, setStartX] = useState(0)
  const [isSwiping, setIsSwiping] = useState(false)
  const DELETE_THRESHOLD = -70 // Distance to reveal delete button
  const TRIGGER_THRESHOLD = -150 // Distance to trigger instant delete

  // Focus and select text automatically when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  /**
   * Validates and persists text updates.
   */
  const handleSave = () => {
    if (task.id && editText.trim() && editText !== task.text) {
      onUpdate(task.id, editText.trim())
    } else {
      setEditText(task.text)
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      setEditText(task.text)
      setIsEditing(false)
    }
  }

  const handleConfirmRecurrence = () => {
    if (task.id && taskRecurrenceDays.length > 0) {
      onMakeRecurring(task.id, task.text, taskRecurrenceDays)
    }
    setShowRecurrence(false)
  }

  // Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isEditing) return
    setStartX(e.touches[0].clientX)
    setIsSwiping(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping || isEditing) return
    const currentX = e.touches[0].clientX
    const diff = currentX - startX
    // Only allow left swipe
    if (diff < 0) {
      setSwipeOffset(diff)
    } else {
      setSwipeOffset(0)
    }
  }

  const handleTouchEnd = () => {
    if (!isSwiping) return
    setIsSwiping(false)

    if (swipeOffset < TRIGGER_THRESHOLD) {
      if (task.id) onDelete(task.id)
      setSwipeOffset(0)
    } else if (swipeOffset < DELETE_THRESHOLD) {
      setSwipeOffset(DELETE_THRESHOLD)
    } else {
      setSwipeOffset(0)
    }
  }

  return (
    <li className="relative group overflow-hidden touch-pan-y">
      {/* Background Action: Delete Button */}
      <div
        className="absolute inset-0 flex justify-end items-center bg-orange-500/80 dark:bg-orange-600/80 transition-opacity duration-200"
        style={{ opacity: swipeOffset < 0 ? Math.min(Math.abs(swipeOffset) / 70, 1) : 0 }}
      >
        <button
          onClick={() => task.id && onDelete(task.id)}
          className="h-full px-6 text-white font-medium text-sm flex items-center gap-2 active:bg-orange-700 transition-colors"
          style={{ transform: `translateX(${Math.max(0, 70 + swipeOffset)}px)` }}
        >
          <X className="w-4 h-4" strokeWidth={2.5} />
          Delete
        </button>
      </div>

      {/* Foreground Content */}
      <div
        className="flex items-center gap-2 px-2 bg-stone-50 dark:bg-stone-950 relative z-10 transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: `translateX(${swipeOffset}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {showRecurrence && (
          <RecurrencePicker
            selectedDays={taskRecurrenceDays}
            onChange={setTaskRecurrenceDays}
            onClose={() => setShowRecurrence(false)}
            onConfirm={handleConfirmRecurrence}
          />
        )}

        {/* SEMANTIC CHECKBOX */}
        <button
          onClick={() => task.id && onToggle(task.id)}
          role="checkbox"
          aria-checked={task.completed}
          className="shrink-0 w-[18px] h-[18px] flex items-center justify-center transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          style={{
            backgroundColor: task.completed ? '#e56f28' : 'transparent',
            border: task.completed ? 'none' : '1.5px solid #d6d3d1'
          }}
        >
          {task.completed && (
            <svg
              className="w-3 h-3 text-white"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M2 6l3 3 5-6" strokeLinecap="square" strokeLinejoin="miter" />
            </svg>
          )}
        </button>

        {/* Task Text */}
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value.substring(0, 200))}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            maxLength={200}
            className="flex-1 px-3 py-1 text-sm bg-transparent border-b border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-orange-500 dark:focus:border-orange-400 transition-colors duration-500"
          />
        ) : (
          <button
            onClick={() => setIsEditing(true)}
            className={`flex-1 text-left text-sm py-1 relative transition-colors duration-500 ${task.completed
              ? 'text-stone-400 dark:text-stone-500'
              : 'text-stone-700 dark:text-stone-300'
              }`}
          >
            <span className="relative inline-block">
              {task.text}
              {task.templateId && (
                <span className="inline-flex items-center justify-center ml-2 w-5 h-5 rounded-full bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-500/20">
                  <Repeat2 className="w-3 h-3" strokeWidth={3.5} />
                </span>
              )}
              <span
                className="absolute left-0 right-0 top-1/2 h-[1.5px] -translate-y-1/2 origin-left transition-transform duration-500 ease-out"
                style={{
                  backgroundColor: '#d97706',
                  transform: task.completed ? 'scaleX(1)' : 'scaleX(0)'
                }}
              />
            </span>
          </button>
        )}

        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
          {!task.templateId && !isEditing && (
            <button
              onClick={() => {
                setTaskRecurrenceDays([])
                setShowRecurrence(true)
              }}
              className="shrink-0 p-1 text-stone-400 dark:text-stone-500 hover:text-orange-500 transition-all"
              aria-label="Make recurring"
            >
              <Repeat2 className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </li>
  )
}, (prevProps, nextProps) => {
  // Custom comparator for React.memo to prevent unnecessary re-renders
  return (
    prevProps.task.id === nextProps.task.id &&
    prevProps.task.text === nextProps.task.text &&
    prevProps.task.completed === nextProps.task.completed &&
    prevProps.task.order === nextProps.task.order &&
    prevProps.task.templateId === nextProps.task.templateId &&
    prevProps.task.updatedAt === nextProps.task.updatedAt &&
    prevProps.onToggle === nextProps.onToggle &&
    prevProps.onUpdate === nextProps.onUpdate &&
    prevProps.onDelete === nextProps.onDelete &&
    prevProps.onMakeRecurring === nextProps.onMakeRecurring
  )
})
