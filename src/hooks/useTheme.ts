import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark' | 'system'

/**
 * useTheme Hook
 * 
 * Manages the application's visual theme (light, dark, or system).
 * - Syncs with localStorage for persistence.
 * - Reactive to system preference changes when set to 'system' mode.
 * - Applies 'dark' class to the document root for Tailwind/CSS scoping.
 */
export function useTheme() {
    // Initial state derived from localStorage or defaulting to system
    const [theme, setTheme] = useState<Theme>(() => {
        const stored = localStorage.getItem('theme') as Theme
        return stored || 'system'
    })

    // Tracks whether the effective theme is currently dark
    const [isDark, setIsDark] = useState(() => {
        if (theme === 'system') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches
        }
        return theme === 'dark'
    })

    useEffect(() => {
        const root = document.documentElement

        /**
         * Resolves the current theme setting into a concrete dark/light boolean
         * and applies the corresponding CSS classes to the root element.
         */
        const applyTheme = () => {
            let dark: boolean
            if (theme === 'system') {
                dark = window.matchMedia('(prefers-color-scheme: dark)').matches
            } else {
                dark = theme === 'dark'
            }
            root.classList.toggle('dark', dark)
            setIsDark(dark)
        }

        applyTheme()
        localStorage.setItem('theme', theme)

        // Listen for OS-level theme changes
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        const listener = () => {
            if (theme === 'system') {
                applyTheme()
            }
        }

        mediaQuery.addEventListener('change', listener)
        return () => mediaQuery.removeEventListener('change', listener)
    }, [theme])

    return { theme, setTheme, isDark }
}
