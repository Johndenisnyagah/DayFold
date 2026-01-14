/**
 * TaskList Component
 * 
 * Displays and manages tasks for a specific day.
 * Features:
 * - Inline task editing (click to edit)
 * - Task completion with animated strikethrough
 * - Import banner for yesterday's incomplete tasks (today only)
 * - Animated input border on focus
 */

import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { X, Plus, Forward } from 'lucide-react'
import type { Task } from '@/types'

interface TaskListProps {
  tasks: Task[]                              // Tasks to display
  onAddTask: (text: string) => void          // Create new task
  onToggleTask: (id: number) => void         // Toggle completion status
  onUpdateTask: (id: number, text: string) => void  // Update task text
  onDeleteTask: (id: number) => void         // Delete task
  isToday?: boolean                          // Is this today's task list?
  yesterdayIncompleteCount?: number          // Count of importable tasks
  onCarryOverTasks?: () => void              // Import yesterday's tasks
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
  onCarryOverTasks
}: TaskListProps) {
  const [newTaskText, setNewTaskText] = useState('')

  /**
   * Dispatches the add task action and resets local input state.
   */
  const handleAddTask = () => {
    if (newTaskText.trim()) {
      onAddTask(newTaskText.trim())
      setNewTaskText('')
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
              onToggle={() => task.id && onToggleTask(task.id)}
              onUpdate={(text) => task.id && onUpdateTask(task.id, text)}
              onDelete={() => task.id && onDeleteTask(task.id)}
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
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a task..."
          className="w-full px-3 py-2 pr-12 text-sm bg-transparent text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none border-b border-transparent"
        />
        {/* Animated underline indicator */}
        <span
          className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-orange-500 dark:bg-orange-400 origin-left transition-transform duration-500 ease-out"
          style={{
            transform: newTaskText ? 'scaleX(1)' : 'scaleX(0)'
          }}
        />
        <button
          onClick={handleAddTask}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-opacity duration-300 hover:opacity-70 active:opacity-50 z-10"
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
  )
}

interface TaskItemProps {
  task: Task
  onToggle: () => void
  onUpdate: (text: string) => void
  onDelete: () => void
}

/**
 * TaskItem Component
 * 
 * Individual task row with support for completion toggling, 
 * inline editing, and deletion. Uses optimistic local state for editing.
 */
function TaskItem({ task, onToggle, onUpdate, onDelete }: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(task.text)
  const inputRef = useRef<HTMLInputElement>(null)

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
    if (editText.trim() && editText !== task.text) {
      onUpdate(editText.trim())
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

  return (
    <li className="flex items-center gap-2 group">
      {/* SEMANTIC CHECKBOX: Custom rendered for brand alignment. */}
      <button
        onClick={onToggle}
        className="shrink-0 w-[18px] h-[18px] flex items-center justify-center transition-all duration-500"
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
          onChange={(e) => setEditText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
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

      {/* Delete Button - always visible */}
      <button
        onClick={onDelete}
        className="shrink-0 p-1 opacity-40 hover:opacity-100 text-stone-400 dark:text-stone-500 hover:text-red-500 dark:hover:text-red-400 transition-all"
        aria-label="Delete task"
      >
        <X className="w-4 h-4" strokeWidth={2} />
      </button>
    </li>
  )
}
