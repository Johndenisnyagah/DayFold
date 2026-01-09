/**
 * Database Layer - DayFold Local-First Task Manager
 * 
 * This module handles all data persistence using IndexedDB via Dexie.js.
 * All data is stored locally in the browser with no external dependencies.
 */

import Dexie, { type EntityTable } from 'dexie'

/**
 * Task Interface
 * Represents a single task with metadata for ordering and tracking
 */
export interface Task {
  id?: number                    // Auto-generated primary key
  dateKey: string                // Format: YYYY-MM-DD - which day this task belongs to
  text: string                   // Task description
  completed: boolean             // Completion status
  order: number                  // Position in the list (0-based)
  createdAt: number              // Unix timestamp when created
  updatedAt: number              // Unix timestamp when last modified
  carriedFrom?: string           // Original dateKey if task was imported from another day
}

/**
 * User Preferences Interface
 * Stores app-wide settings (singleton record)
 */
export interface UserPreferences {
  id?: number                              // Auto-generated primary key
  theme: 'light' | 'dark' | 'system'      // Visual theme preference
  weekStartsOn: 'monday' | 'sunday'       // First day of week for navigation
}

/**
 * Dexie Database Class
 * Defines the IndexedDB schema and table structure
 */
class DayFoldDatabase extends Dexie {
  tasks!: EntityTable<Task, 'id'>
  preferences!: EntityTable<UserPreferences, 'id'>

  constructor() {
    super('DayFoldDB')  // Database name in IndexedDB
    
    // Schema version 1: Initial structure
    this.version(1).stores({
      tasks: '++id, dateKey, completed, order, createdAt',  // Indexed fields for efficient queries
      preferences: '++id'
    })
  }
}

// Singleton database instance
export const db = new DayFoldDatabase()

/**
 * Initialize default preferences on first app launch
 * Creates a preferences record if none exists
 */
export async function initializePreferences() {
  const count = await db.preferences.count()
  if (count === 0) {
    await db.preferences.add({
      theme: 'system',
      weekStartsOn: 'monday'
    })
  }
}

// ============================================================================
// TASK CRUD OPERATIONS
// ============================================================================

/**
 * Get all tasks for a specific date, sorted by order
 * @param dateKey - Date in YYYY-MM-DD format
 * @returns Array of tasks for that day
 */
export async function getTasksForDate(dateKey: string): Promise<Task[]> {
  return db.tasks
    .where('dateKey')
    .equals(dateKey)
    .sortBy('order')
}

/**
 * Get all tasks within a date range (for week view)
 * @param startDate - Start of the date range
 * @param endDate - End of the date range
 * @returns Array of all tasks in that range
 */
export async function getTasksForWeek(startDate: Date, endDate: Date): Promise<Task[]> {
  const startKey = formatDateKey(startDate)
  const endKey = formatDateKey(endDate)
  
  return db.tasks
    .where('dateKey')
    .between(startKey, endKey, true, true)
    .sortBy('order')
}

/**
 * Add a new task to a specific day
 * @param dateKey - Date in YYYY-MM-DD format
 * @param text - Task description
 * @returns ID of the newly created task
 */
export async function addTask(dateKey: string, text: string): Promise<number> {
  // Get the highest order for this date
  const tasks = await getTasksForDate(dateKey)
  const maxOrder = tasks.length > 0 ? Math.max(...tasks.map(t => t.order)) : -1
  
  const now = Date.now()
  const id = await db.tasks.add({
    dateKey,
    text,
    completed: false,
    order: maxOrder + 1,
    createdAt: now,
    updatedAt: now
  })
  return id as number
}

/**
 * Update task properties (text, completion status, etc.)
 * @param id - Task ID
 * @param updates - Partial task object with fields to update
 */
export async function updateTask(id: number, updates: Partial<Task>): Promise<void> {
  await db.tasks.update(id, {
    ...updates,
    updatedAt: Date.now()
  })
}

/**
 * Delete a task permanently
 * @param id - Task ID to delete
 */
export async function deleteTask(id: number): Promise<void> {
  await db.tasks.delete(id)
}

/**
 * Toggle task completion status
 * @param id - Task ID to toggle
 */
export async function toggleTaskComplete(id: number): Promise<void> {
  const task = await db.tasks.get(id)
  if (task) {
    await updateTask(id, { completed: !task.completed })
  }
}

/**
 * Reorder tasks by updating their order field
 * @param taskIds - Array of task IDs in desired order
 */
export async function reorderTasks(taskIds: number[]): Promise<void> {
  // Update order for all tasks in the list
  await Promise.all(
    taskIds.map((id, index) => updateTask(id, { order: index }))
  )
}

// ============================================================================
// PREFERENCES MANAGEMENT
// ============================================================================

/**
 * Get user preferences (singleton record)
 * @returns User preferences or undefined if not initialized
 */
export async function getPreferences(): Promise<UserPreferences | undefined> {
  return db.preferences.toCollection().first()
}

/**
 * Update user preferences
 * @param updates - Partial preferences object with fields to update
 */
export async function updatePreferences(updates: Partial<UserPreferences>): Promise<void> {
  const prefs = await getPreferences()
  if (prefs?.id) {
    await db.preferences.update(prefs.id, updates)
  }
}

// ============================================================================
// DATE UTILITIES
// ============================================================================

/**
 * Format a Date object as YYYY-MM-DD
 * @param date - Date to format
 * @returns Date string in YYYY-MM-DD format
 */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Get today's date as YYYY-MM-DD
 * @returns Today's date string
 */
export function getTodayDateKey(): string {
  return formatDateKey(new Date())
}

/**
 * Generate an array of 7 consecutive dates starting from a given date
 * @param startDate - First day of the week
 * @returns Array of 7 Date objects
 */
export function getWeekDates(startDate: Date): Date[] {
  const dates: Date[] = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + i)
    dates.push(date)
  }
  return dates
}

// ============================================================================
// TASK CARRY-OVER FEATURE
// ============================================================================

/**
 * Copy uncompleted tasks from yesterday to today
 * Prevents duplicates by checking if tasks have already been imported
 * @returns Number of tasks that were carried over
 */
export async function carryOverIncompleteTasks(): Promise<number> {
  const today = getTodayDateKey()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = formatDateKey(yesterday)
  
  // Get today's tasks to check if we've already carried over
  const todayTasks = await getTasksForDate(today)
  const alreadyCarriedOver = todayTasks.some(t => t.carriedFrom === yesterdayKey)
  
  if (alreadyCarriedOver) {
    return 0 // Already carried over today
  }
  
  // Get incomplete tasks from yesterday
  const yesterdayTasks = await getTasksForDate(yesterdayKey)
  const incompleteTasks = yesterdayTasks.filter(t => !t.completed)
  
  if (incompleteTasks.length === 0) {
    return 0
  }
  
  // Get max order for today - only count incomplete tasks
  // This ensures imported tasks appear at the bottom
  const incompleteTodayTasks = todayTasks.filter(t => !t.completed)
  const maxOrder = incompleteTodayTasks.length > 0 
    ? Math.max(...incompleteTodayTasks.map(t => t.order)) 
    : -1
  
  // Copy incomplete tasks to today with carriedFrom tracking
  const now = Date.now()
  const promises = incompleteTasks.map((task, index) => 
    db.tasks.add({
      dateKey: today,
      text: task.text,
      completed: false,
      order: maxOrder + 1 + index,
      createdAt: now,
      updatedAt: now,
      carriedFrom: yesterdayKey  // Mark as imported
    })
  )
  
  await Promise.all(promises)
  return incompleteTasks.length
}

/**
 * Get count of incomplete tasks from yesterday
 * Returns 0 if tasks have already been imported today (hides import banner)
 * @returns Number of tasks available to import
 */
export async function getYesterdayIncompleteCount(): Promise<number> {
  const today = getTodayDateKey()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = formatDateKey(yesterday)
  
  // Check if already imported today
  const todayTasks = await getTasksForDate(today)
  const alreadyCarriedOver = todayTasks.some(t => t.carriedFrom === yesterdayKey)
  
  if (alreadyCarriedOver) {
    return 0 // Already imported, don't show banner
  }
  
  const yesterdayTasks = await getTasksForDate(yesterdayKey)
  return yesterdayTasks.filter(t => !t.completed).length
}
