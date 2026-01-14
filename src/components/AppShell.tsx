import type { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
}

/**
 * AppShell Component
 * 
 * The main layout wrapper for the application.
 * Defines the global background, typography, and maximum content width.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div
      className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-50 selection:bg-orange-100 dark:selection:bg-orange-900/30 selection:text-orange-900 dark:selection:text-orange-100"
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}
    >
      <div className="max-w-2xl mx-auto px-4">
        {children}
      </div>
    </div>
  )
}
