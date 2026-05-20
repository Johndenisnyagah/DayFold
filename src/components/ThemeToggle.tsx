import { Moon, Sun, Monitor } from 'lucide-react'

type Theme = 'light' | 'dark' | 'system'

interface ThemeToggleProps {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export function ThemeToggle({ theme, onThemeChange }: ThemeToggleProps) {
  const themes: { value: Theme; icon: typeof Sun; label: string }[] = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' }
  ]

  return (
    <div className="flex items-center gap-1 p-1 rounded-lg">
      {themes.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => onThemeChange(value)}
          className={`p-2 rounded-lg transition-all duration-200 ${theme === value
            ? 'text-orange-500 dark:text-orange-400 shadow-sm border border-stone-200 dark:border-stone-700'
            : 'text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          title={label}
          aria-label={label}
        >
          <Icon className="w-4 h-4" strokeWidth={2} />
        </button>
      ))}
    </div>
  )
}
