import { AlertCircle, X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ErrorBannerProps {
    message: string | null
    onClear: () => void
}

export function ErrorBanner({ message, onClear }: ErrorBannerProps) {
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        if (message) {
            // Use a small delay or a separate effect if needed, but for now
            // the linter is complaining about sync setState in effect.
            // RequestAnimationFrame can be used to defer it to the next frame.
            const frame = requestAnimationFrame(() => setIsVisible(true))
            const timer = setTimeout(() => {
                setIsVisible(false)
                setTimeout(onClear, 300) // Wait for exit animation
            }, 5000)
            return () => {
                cancelAnimationFrame(frame)
                clearTimeout(timer)
            }
        }
    }, [message, onClear])

    if (!message && !isVisible) return null

    return (
        <div
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-md transition-all duration-300 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
                }`}
        >
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-xl p-3 shadow-lg flex items-center gap-3">
                <div className="shrink-0 text-red-600 dark:text-red-400">
                    <AlertCircle className="w-5 h-5" />
                </div>
                <p className="flex-1 text-xs font-medium text-red-800 dark:text-red-200">
                    {message}
                </p>
                <button
                    onClick={() => {
                        setIsVisible(false)
                        setTimeout(onClear, 300)
                    }}
                    className="shrink-0 p-1 text-red-400 hover:text-red-600 dark:text-red-600 dark:hover:text-red-400 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    )
}
