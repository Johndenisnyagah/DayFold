/**
 * Database Layer - DayFold Local-First Task Manager
 * 
 * This module handles all data persistence using IndexedDB via Dexie.js.
 * All data is stored locally in the browser with no external dependencies.
 */

import Dexie, { type EntityTable } from 'dexie'
import { generateKey, exportKey, importKey, encrypt, decrypt, toBase64, fromBase64 } from './crypto'

/**
 * Task Interface
 * Represents a single task with metadata for ordering and tracking
 */
export interface Task {
  id?: number                    // Auto-generated primary key
  dateKey: string                // Format: YYYY-MM-DD - which day this task belongs to
  text: string                   // Task description (plain or encrypted)
  completed: boolean             // Completion status
  order: number                  // Position in the list (0-based)
  createdAt: number              // Unix timestamp when created
  updatedAt: number              // Unix timestamp when last modified
  carriedFrom?: string           // Original dateKey if task was imported from another day
  templateId?: number            // ID of the template this task was generated from
  iv?: string                    // Initialization vector for encryption (Base64)
}

/**
 * Recurrence Template Interface
 * Used to automatically generate tasks for specific days
 */
export interface RecurrenceTemplate {
  id?: number
  text: string                   // Task description (plain or encrypted)
  daysOfWeek: number[]           // Array of 0-6 (0=Sunday)
  active: boolean                // Whether the template is currently active
  createdAt: number
  updatedAt: number
  iv?: string                    // Initialization vector for encryption
}

/**
 * User Preferences Interface
 * Stores app-wide settings (singleton record)
 */
export interface UserPreferences {
  id?: number                              // Auto-generated primary key
  theme: 'light' | 'dark' | 'system'      // Visual theme preference
  weekStartsOn: 'monday' | 'sunday'       // First day of week for navigation
  encryptionKey?: Uint8Array              // Master key for data protection
  notificationsEnabled: boolean           // Whether browser notifications are active
  notificationTimes: string[]             // Array of "HH:mm" strings for scheduled alerts
  lastNotificationSent?: string          // Tracked as "YYYY-MM-DD HH:mm" to prevent duplicates
}

/**
 * Dexie Database Class
 * Defines the IndexedDB schema and table structure
 */
class DayFoldDatabase extends Dexie {
  tasks!: EntityTable<Task, 'id'>
  preferences!: EntityTable<UserPreferences, 'id'>
  templates!: EntityTable<RecurrenceTemplate, 'id'>

  constructor() {
    super('DayFoldDB')  // Database name in IndexedDB

    // Schema version 1: Initial structure
    this.version(1).stores({
      tasks: '++id, dateKey, order, createdAt',
      preferences: '++id'
    })

    // Schema version 2: Adding templates support (deprecated indices)
    this.version(2).stores({
      tasks: '++id, dateKey, order, createdAt, templateId, [templateId+dateKey]',
      preferences: '++id',
      templates: '++id'
    })

    // Schema version 3: Final refinement for stability
    this.version(3).stores({
      tasks: '++id, dateKey, order, templateId, [templateId+dateKey]',
      preferences: '++id',
      templates: '++id'
    })
  }
}

// Singleton database instance
export const db = new DayFoldDatabase()

/**
 * Initialize default preferences on first app launch
 * Creates a preferences record if none exists.
 * Also generates a secure encryption key for this install.
 */
export async function initializePreferences() {
  const count = await db.preferences.count()
  if (count === 0) {
    const key = await generateKey()
    const rawKey = await exportKey(key)

    await db.preferences.add({
      theme: 'system',
      weekStartsOn: 'monday',
      encryptionKey: rawKey,
      notificationsEnabled: false,
      notificationTimes: ['09:00', '18:00']
    })
  } else {
    // Legacy support: Ensure new notification fields exist in existing records
    const prefs = await db.preferences.toCollection().first()
    if (prefs) {
      const updates: Partial<UserPreferences> = {}

      if (!prefs.encryptionKey) {
        const key = await generateKey()
        updates.encryptionKey = await exportKey(key)
      }

      if (prefs.notificationsEnabled === undefined) {
        updates.notificationsEnabled = false
      }

      if (!prefs.notificationTimes) {
        updates.notificationTimes = ['09:00', '18:00']
      }

      if (Object.keys(updates).length > 0) {
        await db.preferences.update(prefs.id!, updates)
      }
    }
  }
}

/**
 * Decryption cache to avoid expensive cryptographic operations on every fetch.
 * Uses a simple LRU-style eviction policy with a fixed limit.
 */
const decryptionCache = new Map<string, string>()
const CACHE_LIMIT = 1000

function addToCache(iv: string, ciphertext: string, plaintext: string) {
  const cacheKey = `${iv}:${ciphertext}`
  if (decryptionCache.has(cacheKey)) {
    // Refresh position to maintain LRU order
    decryptionCache.delete(cacheKey)
  } else if (decryptionCache.size >= CACHE_LIMIT) {
    // Simple eviction: remove the first (oldest) entry
    const oldestKey = decryptionCache.keys().next().value
    if (oldestKey !== undefined) decryptionCache.delete(oldestKey)
  }
  decryptionCache.set(cacheKey, plaintext)
}

/**
 * Clear the decryption cache.
 * Should be called if the encryption context changes.
 */
export function clearDecryptionCache() {
  decryptionCache.clear()
  memoizedKey = null
}

/**
 * Get the master encryption key from preferences
 */
let memoizedKey: CryptoKey | null = null
export async function getMasterKey(): Promise<CryptoKey | null> {
  if (memoizedKey) return memoizedKey

  const prefs = await getPreferences()
  if (prefs?.encryptionKey) {
    memoizedKey = await importKey(prefs.encryptionKey)
    return memoizedKey
  }
  return null
}

// ============================================================================
// TASK CRUD OPERATIONS
// ============================================================================

export async function getTasksForDate(dateKey: string): Promise<Task[]> {
  const tasks = await db.tasks
    .where('dateKey')
    .equals(dateKey)
    .sortBy('order')

  return Promise.all(tasks.map(decryptTask))
}

/**
 * Internal helper to decrypt a task's text if iv is present.
 * Uses window.crypto AES-GCM decryption with the master key.
 */
async function decryptTask(task: Task): Promise<Task> {
  if (!task.iv) return task

  const key = await getMasterKey()
  if (!key) return task

  const cacheKey = `${task.iv}:${task.text}`
  const cached = decryptionCache.get(cacheKey)
  if (cached) {
    // Refresh cache position for LRU
    decryptionCache.delete(cacheKey)
    decryptionCache.set(cacheKey, cached)
    // BOLT OPTIMIZATION: Mutate object text to avoid unnecessary allocations during bulk decryption
    task.text = cached
    return task
  }

  const decrypted = await Dexie.waitFor(decrypt(fromBase64(task.text), fromBase64(task.iv), key))
  addToCache(task.iv, task.text, decrypted)
  task.text = decrypted
  return task
}

/**
 * Internal helper to encrypt a task's text.
 * Generates a unique IV for each encryption and returns Base64 data.
 */
async function encryptTask(text: string): Promise<{ text: string; iv: string }> {
  const key = await getMasterKey()
  if (!key) return { text, iv: '' }

  const { iv, data } = await Dexie.waitFor(encrypt(text, key))
  const encryptedText = toBase64(data)
  const ivText = toBase64(iv)

  addToCache(ivText, encryptedText, text)

  return {
    text: encryptedText,
    iv: ivText
  }
}

export async function getTasksForWeek(startDate: Date, endDate: Date): Promise<Task[]> {
  const startKey = formatDateKey(startDate)
  const endKey = formatDateKey(endDate)

  const tasks = await db.tasks
    .where('dateKey')
    .between(startKey, endKey, true, true)
    .sortBy('order')

  return Promise.all(tasks.map(decryptTask))
}

export async function addTask(dateKey: string, text: string): Promise<number> {
  try {
    const trimmedText = text.trim().substring(0, 200)

    // Get the highest order for this date
    const tasks = await getTasksForDate(dateKey)
    const maxOrder = tasks.length > 0 ? Math.max(...tasks.map(t => t.order)) : -1

    const { text: encryptedText, iv } = await encryptTask(trimmedText)
    const now = Date.now()

    const id = await db.tasks.add({
      dateKey,
      text: encryptedText,
      iv,
      completed: false,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now
    })
    return id as number
  } catch (error) {
    console.error('DayFold: Error adding task', error)
    throw new Error('Failed to save task. Please check storage.')
  }
}

export async function updateTask(id: number, updates: Partial<Task>): Promise<void> {
  try {
    const finalUpdates: Partial<Task> = { ...updates }

    if (updates.text !== undefined) {
      const trimmedText = updates.text.trim().substring(0, 200)
      const { text: encryptedText, iv } = await encryptTask(trimmedText)
      finalUpdates.text = encryptedText
      finalUpdates.iv = iv
    }

    await db.tasks.update(id, {
      ...finalUpdates,
      updatedAt: Date.now()
    })
  } catch (error) {
    console.error('DayFold: Error updating task', error)
    throw new Error('Failed to update task.')
  }
}

export async function deleteTask(id: number): Promise<void> {
  try {
    await db.tasks.delete(id)
  } catch (error) {
    console.error('DayFold: Error deleting task', error)
    throw new Error('Failed to delete task.')
  }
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
  const promises = incompleteTasks.map(async (task, index) => {
    const { text: encryptedText, iv } = await encryptTask(task.text)
    return db.tasks.add({
      dateKey: today,
      text: encryptedText,
      iv: iv,
      completed: false,
      order: maxOrder + 1 + index,
      createdAt: now,
      updatedAt: now,
      carriedFrom: yesterdayKey  // Mark as imported
    })
  })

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

// ============================================================================
// RECURRING TASKS (TEMPLATES)
// ============================================================================

/**
 * Create a new recurrence template
 */
export async function addTemplate(text: string, daysOfWeek: number[]): Promise<number> {
  const trimmedText = text.trim().substring(0, 200)
  const { text: encryptedText, iv } = await encryptTask(trimmedText)

  const now = Date.now()
  const id = await db.templates.add({
    text: encryptedText,
    daysOfWeek,
    active: true,
    createdAt: now,
    updatedAt: now,
    iv
  })
  return id as number
}

export async function decryptTemplate(template: RecurrenceTemplate): Promise<RecurrenceTemplate> {
  if (!template.iv) return template

  const key = await getMasterKey()
  if (!key) return template

  const cacheKey = `${template.iv}:${template.text}`
  const cached = decryptionCache.get(cacheKey)
  if (cached) {
    // Refresh cache position for LRU
    decryptionCache.delete(cacheKey)
    decryptionCache.set(cacheKey, cached)
    // BOLT OPTIMIZATION: Mutate object text to avoid unnecessary allocations during bulk decryption
    template.text = cached
    return template
  }

  const decrypted = await Dexie.waitFor(decrypt(fromBase64(template.text), fromBase64(template.iv), key))
  addToCache(template.iv, template.text, decrypted)
  template.text = decrypted
  return template
}

export async function getActiveTemplates(): Promise<RecurrenceTemplate[]> {
  const templates = await db.templates.toCollection().filter(t => t.active === true).toArray()
  return Promise.all(templates.map(decryptTemplate))
}

export async function updateTemplate(id: number, updates: Partial<RecurrenceTemplate>): Promise<void> {
  const finalUpdates: Partial<RecurrenceTemplate> = { ...updates }

  if (updates.text !== undefined) {
    const trimmedText = updates.text.trim().substring(0, 200)
    const { text: encryptedText, iv } = await encryptTask(trimmedText)
    finalUpdates.text = encryptedText
    finalUpdates.iv = iv
  }

  await db.templates.update(id, {
    ...finalUpdates,
    updatedAt: Date.now()
  })
}

export async function deleteTemplate(id: number): Promise<void> {
  await db.transaction('rw', db.tasks, db.templates, async () => {
    // Delete all task instances generated from this template
    await db.tasks.where('templateId').equals(id).delete()
    // Delete the template itself
    await db.templates.delete(id)
  })
}

/**
 * Sync recurring tasks for a specific date range.
 * This should be called whenever the week view changes.
 * It ensures that all templates have a corresponding task for the dates in range.
 */
export async function syncRecurringTasks(dates: Date[]): Promise<void> {
  if (!dates || dates.length === 0) return

  try {
    // Get all templates to handle cleanup of deactivated/deleted ones
    const allTemplatesRaw = await db.templates.toArray()
    const allTemplates = await Promise.all(allTemplatesRaw.map(decryptTemplate))
    const activeTemplates = allTemplates.filter(t => t.active === true)

    for (const date of dates) {
      const dayOfWeek = date.getDay()
      const dateKey = formatDateKey(date)
      const dayTasks = await getTasksForDate(dateKey)

      // 1. Cleanup & Update existing recurring tasks
      for (const task of dayTasks) {
        if (!task.templateId) continue

        const template = allTemplates.find(t => t.id === task.templateId)
        const shouldBeHere = template && template.active && template.daysOfWeek.includes(dayOfWeek)

        if (!shouldBeHere) {
          // If template was deleted, deactivated, or schedule changed:
          // Remove the task if it hasn't been completed yet.
          if (!task.completed) {
            await db.tasks.delete(task.id!)
          }
          continue
        }

        // If it should be here, check if text needs updating (only if uncompleted)
        if (!task.completed && task.text !== template.text) {
          const { text: encryptedText, iv } = await encryptTask(template.text)
          await db.tasks.update(task.id!, { text: encryptedText, iv, updatedAt: Date.now() })
        }
      }

      // 2. Create missing recurring tasks
      const schedulesToday = activeTemplates.filter(t => t.daysOfWeek.includes(dayOfWeek))
      for (const template of schedulesToday) {
        if (!template.id) continue

        // Check if task already exists for this template/date
        const exists = dayTasks.some(t => t.templateId === template.id)
        if (exists) continue

        // Double check for text-match tasks not yet linked (legacy support)
        const legacyTask = dayTasks.find(t =>
          !t.templateId && t.text.trim().toLowerCase() === template.text.trim().toLowerCase()
        )

        if (legacyTask) {
          await db.tasks.update(legacyTask.id!, { templateId: template.id })
          continue
        }

        // Create new task
        const maxOrder = dayTasks.length > 0 ? Math.max(...dayTasks.map(t => t.order)) : -1
        const now = Date.now()

        const { text: encryptedText, iv } = await encryptTask(template.text)
        const newTask: Task = {
          dateKey,
          text: encryptedText,
          iv,
          completed: false,
          order: maxOrder + 1,
          createdAt: now,
          updatedAt: now,
          templateId: template.id
        }

        await db.tasks.add(newTask)
        dayTasks.push({ ...newTask, text: template.text })
      }
    }
  } catch (error) {
    console.error('DayFold: Recurring sync failed', error)
  }
}

// ============================================================================
// EXPORT AND IMPORT
// ============================================================================

export interface ExportData {
  version: number
  exportDate: number
  tasks: Task[]
  templates: RecurrenceTemplate[]
}

/**
 * Export all tasks and templates as a JSON string.
 * All encrypted fields are decrypted before export for portability.
 */
export async function exportData(): Promise<string> {
  const allTasksRaw = await db.tasks.toArray()
  const allTemplatesRaw = await db.templates.toArray()

  const tasks = await Promise.all(allTasksRaw.map(decryptTask))
  const templates = await Promise.all(allTemplatesRaw.map(decryptTemplate))

  const exportData: ExportData = {
    version: 1,
    exportDate: Date.now(),
    tasks,
    templates
  }

  return JSON.stringify(exportData, null, 2)
}

/**
 * Import tasks and templates from a JSON string.
 * Re-encrypts all text content.
 */
export async function importData(jsonData: string): Promise<{ tasksImported: number; templatesImported: number }> {
  const data: ExportData = JSON.parse(jsonData)

  if (!data.tasks || !data.templates) {
    throw new Error('Invalid export file format.')
  }

  let tasksImported = 0
  let templatesImported = 0

  // Pre-fetch key and clear cache to ensure we're using fresh encryption context
  clearDecryptionCache()
  await getMasterKey()

  await db.transaction('rw', [db.tasks, db.templates, db.preferences], async () => {
    // Import Templates
    for (const template of data.templates) {
      // Check if a similar template already exists (same text and days)
      const existing = await db.templates.filter(t => t.daysOfWeek.join(',') === template.daysOfWeek.join(',')).toArray()
      const decryptedExisting = await Dexie.waitFor(Promise.all(existing.map(decryptTemplate)))

      if (decryptedExisting.some(t => t.text === template.text)) {
        continue
      }

      const { text: encryptedText, iv } = await encryptTask(template.text)
      await db.templates.add({
        ...template,
        id: undefined, // Let Dexie generate new ID
        text: encryptedText,
        iv,
        createdAt: template.createdAt || Date.now(),
        updatedAt: template.updatedAt || Date.now()
      })
      templatesImported++
    }

    // Import Tasks
    for (const task of data.tasks) {
      // Check if task already exists on this date with the same text
      const existingOnDate = await db.tasks.where('dateKey').equals(task.dateKey).toArray()
      const decryptedExisting = await Dexie.waitFor(Promise.all(existingOnDate.map(decryptTask)))

      if (decryptedExisting.some(t => t.text === task.text)) {
        continue
      }

      const { text: encryptedText, iv } = await encryptTask(task.text)
      await db.tasks.add({
        ...task,
        id: undefined, // Let Dexie generate new ID
        text: encryptedText,
        iv,
        createdAt: task.createdAt || Date.now(),
        updatedAt: task.updatedAt || Date.now()
      })
      tasksImported++
    }
  })

  return { tasksImported, templatesImported }
}
