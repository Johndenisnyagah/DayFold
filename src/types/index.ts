import type { Task, RecurrenceTemplate } from '@/lib/db'

export interface DayData {
  dateKey: string
  dayLabel: string
  dateLabel: string
  isToday: boolean
  isPast: boolean
  taskCount: number
  date: Date
}

export interface WeekData {
  weekRange: {
    start: string
    end: string
    year: string
  }
  isCurrentWeek: boolean
  todayDateKey: string
  days: DayData[]
}

export { type Task, type RecurrenceTemplate }
