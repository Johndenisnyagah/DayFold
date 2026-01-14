import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark' | 'system'

export function useTheme() {
    const [theme, setTheme] = useState<Theme>(() => {
        const stored = localStorage.getItem('theme') as Theme
        return stored || 'system'
    })

    const [isDark, setIsDark] = useState(() => {
        if (theme === 'system') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches
        }
        return theme === 'dark'
    })

    useEffect(() => {
        const root = document.documentElement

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
