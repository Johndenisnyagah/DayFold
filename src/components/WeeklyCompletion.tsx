import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, formatDateKey } from '@/lib/db'

interface WeeklyCompletionProps {
    weekStartsOn?: 'monday' | 'sunday'
}

/**
 * WeeklyCompletion Component
 * 
 * Displays a cinematic, ultra-slow line chart visualizing task completion 
 * vs total tasks over the current week. Optimized for brand aesthetics
 * and meditative user experience.
 */
export function WeeklyCompletion({ weekStartsOn = 'monday' }: WeeklyCompletionProps) {
    // 1. CALENDAR LOGIC
    // Calculates the 7 Date objects for the current week based on the start-of-week preference.
    const weekDates = useMemo(() => {
        const now = new Date()
        const day = now.getDay() // 0 is Sunday, 1 is Monday

        let diff: number
        if (weekStartsOn === 'monday') {
            diff = now.getDate() - day + (day === 0 ? -6 : 1)
        } else {
            // Sunday
            diff = now.getDate() - day
        }

        const startDay = new Date(now)
        startDay.setDate(diff)

        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(startDay)
            d.setDate(startDay.getDate() + i)
            return d
        })
    }, [weekStartsOn])

    const startKey = useMemo(() => formatDateKey(weekDates[0]), [weekDates])
    const endKey = useMemo(() => formatDateKey(weekDates[6]), [weekDates])

    // 2. DATA ORCHESTRATION
    // Aggregates task stats (total vs completed) for the current week range.
    const weekData = useLiveQuery(async () => {
        const tasks = await db.tasks
            .where('dateKey')
            .between(startKey, endKey, true, true)
            .toArray()

        const stats: Record<string, { total: number; completed: number }> = {}

        weekDates.forEach(date => {
            stats[formatDateKey(date)] = { total: 0, completed: 0 }
        })

        tasks.forEach(task => {
            if (stats[task.dateKey]) {
                stats[task.dateKey].total++
                if (task.completed) {
                    stats[task.dateKey].completed++
                }
            }
        })

        return stats
    }, [startKey, endKey, weekDates])

    const todayKey = formatDateKey(new Date())

    // 3. CHART GEOMETRY
    const dayLabels = useMemo(() => weekStartsOn === 'monday'
        ? ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
        : ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], [weekStartsOn])

    // Scale Y-axis based on the maximum number of tasks (min scale of 5 for aesthetics)
    const maxTasks = useMemo(() => {
        if (!weekData) return 5
        const totals = Object.values(weekData).map(d => d.total)
        return Math.max(...totals, 5)
    }, [weekData])

    /**
     * Map data to SVG coordinate space.
     * Includes "phantom" points at the beginning and end to allow the lines to 
     * bleed off the edges gracefully.
     */
    const points = useMemo(() => {
        if (!weekData) return []

        const basePoints = weekDates.map((date, i) => {
            const key = formatDateKey(date)
            const data = weekData[key] || { total: 0, completed: 0 }
            return {
                x: (i / 6) * 100,
                yTotal: 50 - (data.total / maxTasks) * 40,
                yCompleted: 50 - (data.completed / maxTasks) * 40,
                isToday: key === todayKey,
                label: dayLabels[i]
            }
        })

        // Extrapolate phantom points for the fade-out effect
        const first = basePoints[0]
        const last = basePoints[6]
        const second = basePoints[1]
        const secondLast = basePoints[5]

        const phantomStart = {
            ...first,
            x: -20,
            yTotal: first.yTotal + (first.yTotal - second.yTotal) * 0.5,
            yCompleted: first.yCompleted + (first.yCompleted - secondLast.yCompleted) * 0.1
        }

        const phantomEnd = {
            ...last,
            x: 120,
            yTotal: last.yTotal + (last.yTotal - secondLast.yTotal) * 0.5,
            yCompleted: last.yCompleted + (last.yCompleted - second.yCompleted) * 0.1
        }

        return [phantomStart, ...basePoints, phantomEnd]
    }, [weekData, weekDates, maxTasks, todayKey, dayLabels])

    /**
     * Generates an SVG path string from points using Cubic Bezier interpolation.
     * Calculated using a tension factor (t) to ensure organic, sweeping curves.
     */
    const getSmoothPath = (pts: { x: number; y: number }[]) => {
        if (pts.length < 2) return ''
        let d = `M ${pts[0].x},${pts[0].y}`
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(i - 1, 0)]
            const p1 = pts[i]
            const p2 = pts[i + 1]
            const p3 = pts[Math.min(i + 2, pts.length - 1)]

            const t = 0.15 // Smoothing tension
            const cp1x = p1.x + (p2.x - p0.x) * t
            const cp1y = p1.y + (p2.y - p0.y) * t
            const cp2x = p2.x - (p3.x - p1.x) * t
            const cp2y = p2.y - (p3.y - p1.y) * t

            d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`
        }
        return d
    }

    const totalPath = useMemo(() => getSmoothPath(points.map(p => ({ x: p.x, y: p.yTotal }))), [points])
    const completedPath = useMemo(() => getSmoothPath(points.map(p => ({ x: p.x, y: p.yCompleted }))), [points])

    // The 7 visible points used for grid lines and day labels
    const corePoints = points.slice(1, 8)

    return (
        <div className="flex flex-col items-center py-8 w-full">
            <style>
                {`
          @keyframes draw {
            from { stroke-dashoffset: 1000; }
            to { stroke-dashoffset: 0; }
          }
          /* Ultra-premium 30s draw animation for a meditative reveal */
          .animate-draw {
            stroke-dasharray: 1000;
            stroke-dashoffset: 1000;
            animation: draw 30s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
        `}
            </style>
            <div className="relative w-full max-w-md aspect-[16/10] px-4">
                <svg viewBox="-5 0 110 65" className="w-full h-full overflow-visible">
                    <defs>
                        <linearGradient id="gradTotal" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#d6d3d1" />
                            <stop offset="100%" stopColor="#a8a29e" />
                        </linearGradient>
                        <linearGradient id="gradCompleted" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#FF4F00" />
                            <stop offset="100%" stopColor="#FF7A00" />
                        </linearGradient>
                        {/* Glow filter for the 'Completed' line */}
                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="0.3" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>

                        {/* Edge masking to allow lines to fade smoothly into the bleed-off area */}
                        <linearGradient id="fadeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="black" />
                            <stop offset="15%" stopColor="white" />
                            <stop offset="85%" stopColor="white" />
                            <stop offset="100%" stopColor="black" />
                        </linearGradient>
                        <mask id="fadeEdges">
                            <rect x="-10" y="0" width="130" height="65" fill="url(#fadeGradient)" />
                        </mask>
                    </defs>

                    {/* Vertical Grid Indicators */}
                    {corePoints.map((p, i) => (
                        <line
                            key={i}
                            x1={p.x} y1="5" x2={p.x} y2="55"
                            className="stroke-stone-100 dark:stroke-stone-800/50"
                            strokeWidth="0.5"
                        />
                    ))}

                    {/* Background: 'Total' Tasks Trend */}
                    <path
                        d={totalPath}
                        fill="none"
                        stroke="url(#gradTotal)"
                        strokeWidth="0.8"
                        strokeLinecap="round"
                        mask="url(#fadeEdges)"
                        className="opacity-20 animate-draw"
                        style={{ animationDelay: '0.4s' }}
                    />

                    {/* Foreground: 'Completed' Tasks Trend (Cinematic Glow) */}
                    <path
                        d={completedPath}
                        fill="none"
                        stroke="url(#gradCompleted)"
                        strokeWidth="1.0"
                        strokeLinecap="round"
                        filter="url(#glow)"
                        mask="url(#fadeEdges)"
                        className="animate-draw"
                        style={{ animationDelay: '0.8s' }}
                    />

                    {/* Interactive Highlights & Day Labels */}
                    {corePoints.map((p, i) => {
                        const isHighlighted = p.isToday
                        return (
                            <g key={i}>
                                {isHighlighted && (
                                    <g className="animate-in fade-in zoom-in duration-[4000ms] delay-[18000ms] fill-mode-both">
                                        <circle
                                            cx={p.x} cy={p.yCompleted} r="4"
                                            className="fill-[#FF4F00]/20 animate-pulse"
                                        />
                                        <circle
                                            cx={p.x} cy={p.yCompleted} r="1.5"
                                            className="fill-[#FF4F00]"
                                        />
                                    </g>
                                )}
                                <text
                                    x={p.x} y="62"
                                    textAnchor="middle"
                                    className={`text-[3.5px] font-bold tracking-tight transition-colors duration-300 ${isHighlighted ? 'fill-[#FF4F00]' : 'fill-stone-300 dark:fill-stone-600'}`}
                                >
                                    {p.label}
                                </text>
                            </g>
                        )
                    })}
                </svg>
            </div>

            {/* Legend - Orchestrated to fade in long after the lines start drawing */}
            <div className="mt-6 text-center animate-in fade-in slide-in-from-bottom-2 duration-[4000ms] delay-[12000ms] fill-mode-both">
                <div className="inline-flex items-center gap-4 mb-3">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#FF4F00]" />
                        <span className="text-[10px] font-bold uppercase text-stone-500">Done</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
                        <span className="text-[10px] font-bold uppercase text-stone-500">Total</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
