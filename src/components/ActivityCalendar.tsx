import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, formatDateKey } from '@/lib/db'

interface ActivityCalendarProps {
    currentDate?: Date
}

/**
 * ActivityCalendar Component
 * 
 * Displays a Github-style monthly contribution grid representing 
 * task completion status for each day of the month.
 * Days are color-coded: Dark/Zinc (Incomplete), Deep Orange (Completed).
 */
export function ActivityCalendar({ currentDate = new Date() }: ActivityCalendarProps) {
    const month = currentDate.getMonth()
    const year = currentDate.getFullYear()
    const monthName = currentDate.toLocaleString('default', { month: 'long' })

    // 1. DATA PREPARATION: Calculate and group days into the appropriate number of weeks.
    const daysInMonth = useMemo(() => {
        const lastDay = new Date(year, month + 1, 0).getDate()
        const days = []
        for (let i = 1; i <= lastDay; i++) {
            days.push(new Date(year, month, i))
        }
        return days
    }, [year, month])

    const weeks = useMemo(() => {
        const result: Date[][] = []
        let currentWeek: Date[] = []

        daysInMonth.forEach((date: Date) => {
            currentWeek.push(date)
            // Break lines on Saturdays to align with standard calendar view
            if (date.getDay() === 6 || date.getDate() === daysInMonth[daysInMonth.length - 1].getDate()) {
                result.push(currentWeek)
                currentWeek = []
            }
        })
        return result
    }, [daysInMonth])

    /**
     * 2. REACTIVE DATA FETCHING:
     * Calculates the "completion state" for every day in the month.
     * All tasks must be completed for a day to be marked 'Completed' (Deep Orange).
     */
    const monthActivity = useLiveQuery(async () => {
        const startKey = formatDateKey(new Date(year, month, 1))
        const endKey = formatDateKey(new Date(year, month + 1, 0))

        const tasks = await db.tasks
            .where('dateKey')
            .between(startKey, endKey, true, true)
            .toArray()

        const activity: Record<string, { completed: boolean; hasTasks: boolean }> = {}

        const groupedTasks: Record<string, typeof tasks> = {}
        tasks.forEach(task => {
            if (!groupedTasks[task.dateKey]) groupedTasks[task.dateKey] = []
            groupedTasks[task.dateKey].push(task)
        })

        Object.keys(groupedTasks).forEach(dateKey => {
            const dayTasks = groupedTasks[dateKey]
            const allCompleted = dayTasks.length > 0 && dayTasks.every(t => t.completed)
            activity[dateKey] = {
                completed: allCompleted,
                hasTasks: dayTasks.length > 0
            }
        })

        return activity
    }, [year, month])

    return (
        <div className="mt-8 select-none">
            <h3 className="text-xl font-medium mb-6 px-1 dark:text-white">{monthName} {year}</h3>

            <div className="space-y-1.5">
                {weeks.map((week, weekIndex) => (
                    <div key={weekIndex} className="flex">
                        {week.map((date, dayIndex) => {
                            const dateKey = formatDateKey(date)
                            const dayActivity = monthActivity?.[dateKey] || { completed: false, hasTasks: false }
                            const isToday = dateKey === formatDateKey(new Date())

                            // 3. SEAMLESS CONNECTORS:
                            // Logic to determine if adjacent boxes should have rounded or square corners
                            // to create a "connected" visual block for continuous status.
                            const prevDay = week[dayIndex - 1]
                            const nextDay = week[dayIndex + 1]

                            const prevActivity = prevDay ? monthActivity?.[formatDateKey(prevDay)] : null
                            const nextActivity = nextDay ? monthActivity?.[formatDateKey(nextDay)] : null

                            const status = !dayActivity.hasTasks ? 'none' : dayActivity.completed ? 'completed' : 'incomplete'
                            const prevStatus = !prevActivity?.hasTasks ? 'none' : prevActivity?.completed ? 'completed' : 'incomplete'
                            const nextStatus = !nextActivity?.hasTasks ? 'none' : nextActivity?.completed ? 'completed' : 'incomplete'

                            const joinLeft = status !== 'none' && status === prevStatus
                            const joinRight = status !== 'none' && status === nextStatus

                            let bgColor = 'bg-white dark:bg-transparent'
                            let textColor = 'text-black dark:text-white'
                            let dotColor = 'transparent'

                            if (status === 'completed') {
                                bgColor = 'bg-[#1A1A1A] dark:bg-zinc-700'
                                textColor = 'text-white'
                                dotColor = 'bg-[#FF4F00]'
                            } else if (status === 'incomplete') {
                                bgColor = 'bg-[#E5E1DD] dark:bg-zinc-800'
                                textColor = 'text-black dark:text-zinc-200'
                                dotColor = 'bg-black dark:bg-zinc-400'
                            }

                            const fullDate = date.toLocaleDateString(undefined, {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric'
                            })
                            const accessibilityLabel = `${fullDate}: ${status === 'completed' ? 'All tasks completed' : status === 'incomplete' ? 'Tasks remaining' : 'No tasks'}`

                            return (
                                <div
                                    key={dateKey}
                                    role="img"
                                    aria-label={accessibilityLabel}
                                    style={{ width: `${100 / 7}%` }}
                                    className={`
                                        aspect-square flex flex-col items-center justify-between py-1.5 px-0.5 transition-all duration-300
                                        ${bgColor} ${textColor}
                                        /* Edge rounding logic for "pill-like" connected blocks */
                                        ${status !== 'none' && !joinLeft && !joinRight ? 'rounded-lg' : ''}
                                        ${!joinLeft && joinRight ? 'rounded-l-lg' : ''}
                                        ${joinLeft && !joinRight ? 'rounded-r-lg' : ''}
                                        ${joinLeft && joinRight ? 'rounded-none' : ''}
                                        ${isToday && status === 'none' ? 'ring-2 ring-gray-100' : ''}
                                        ${!joinRight && dayIndex < 6 ? 'mr-0.5' : ''}
                                        ${status !== 'none' ? 'z-10' : 'z-0'}
                                    `}
                                >
                                    <span className="text-xs font-medium">{date.getDate()}</span>
                                    {/* Indicator dot showing task existence vs completion */}
                                    <div className={`w-1 h-1 rounded-full ${dotColor}`} aria-hidden="true" />
                                </div>
                            )
                        })}
                        {/* Fill empty space for short weeks to maintain grid alignment */}
                        {week.length < 7 && Array.from({ length: 7 - week.length }).map((_, i) => (
                            <div key={`empty-${i}`} style={{ width: `${100 / 7}%` }} className="aspect-square" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    )
}
