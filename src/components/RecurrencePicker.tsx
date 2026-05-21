import { RotateCcw, X } from 'lucide-react'

interface RecurrencePickerProps {
    selectedDays: number[]
    onChange: (days: number[]) => void
    onClose: () => void
    onConfirm?: () => void
}

export function RecurrencePicker({ selectedDays, onChange, onClose, onConfirm }: RecurrencePickerProps) {
    const days = [
        { label: 'S', value: 0, full: 'Sunday' },
        { label: 'M', value: 1, full: 'Monday' },
        { label: 'T', value: 2, full: 'Tuesday' },
        { label: 'W', value: 3, full: 'Wednesday' },
        { label: 'T', value: 4, full: 'Thursday' },
        { label: 'F', value: 5, full: 'Friday' },
        { label: 'S', value: 6, full: 'Saturday' },
    ]

    const toggleDay = (value: number) => {
        if (selectedDays.includes(value)) {
            onChange(selectedDays.filter(d => d !== value))
        } else {
            onChange([...selectedDays, value].sort())
        }
    }

    const setDaily = () => onChange([0, 1, 2, 3, 4, 5, 6])
    const setWeekdays = () => onChange([1, 2, 3, 4, 5])
    const setWeekends = () => onChange([0, 6])

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pointer-events-none">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-300 pointer-events-auto"
                onClick={onClose}
            />

            {/* Card */}
            <div className="relative w-full max-w-[300px] bg-white dark:bg-zinc-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl p-6 animate-in fade-in zoom-in slide-in-from-bottom-8 duration-300 pointer-events-auto">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">Repeat Task</h4>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                        aria-label="Close recurrence picker"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex justify-between gap-1.5 mb-6">
                    {days.map((day) => {
                        const isSelected = selectedDays.includes(day.value)
                        return (
                            <button
                                key={day.value}
                                onClick={() => toggleDay(day.value)}
                                aria-label={day.full}
                                aria-pressed={isSelected}
                                className={`
                  w-8 h-8 rounded-full text-[10px] font-bold transition-all duration-200
                  ${isSelected
                                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 ring-2 ring-orange-500/20'
                                        : 'bg-stone-100 dark:bg-zinc-800 text-stone-500 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-zinc-700'}
                `}
                            >
                                {day.label}
                            </button>
                        )
                    })}
                </div>

                <div className="space-y-2 pt-4 border-t border-stone-100 dark:border-stone-800/60">
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            onClick={setDaily}
                            className="px-2 py-2 text-[10px] font-bold bg-stone-50 dark:bg-zinc-800/50 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-orange-500 hover:text-white transition-all"
                        >
                            Daily
                        </button>
                        <button
                            onClick={setWeekdays}
                            className="px-2 py-2 text-[10px] font-bold bg-stone-50 dark:bg-zinc-800/50 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-orange-500 hover:text-white transition-all"
                        >
                            Weekdays
                        </button>
                        <button
                            onClick={setWeekends}
                            className="px-2 py-2 text-[10px] font-bold bg-stone-50 dark:bg-zinc-800/50 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-orange-500 hover:text-white transition-all"
                        >
                            Weekends
                        </button>
                    </div>

                    <button
                        onClick={() => onChange([])}
                        className="w-full flex items-center justify-center gap-2 px-2 py-2 text-[10px] font-bold text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors"
                    >
                        <RotateCcw className="w-3 h-3" />
                        Clear Schedule
                    </button>
                </div>

                <div className="mt-6">
                    <button
                        onClick={() => {
                            if (onConfirm) onConfirm();
                            else onClose();
                        }}
                        className="w-full py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl text-xs font-bold active:scale-[0.98] transition-all"
                    >
                        {onConfirm ? 'Set Schedule & Add' : 'Done'}
                    </button>
                </div>
            </div>
        </div>
    )
}
