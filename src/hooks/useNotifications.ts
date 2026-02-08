import { useEffect, useRef } from 'react'
import { type UserPreferences, getTodayDateKey, db, updatePreferences } from '@/lib/db'
import { sendTaskReminder } from '@/lib/notifications'

/**
 * useNotifications Hook
 * 
 * Monitors current time and triggers notifications based on user settings.
 */
export function useNotifications(preferences: UserPreferences) {
    const checkIntervalRef = useRef<number | null>(null)

    useEffect(() => {
        if (!preferences.notificationsEnabled || preferences.notificationTimes.length === 0) {
            if (checkIntervalRef.current) {
                window.clearInterval(checkIntervalRef.current)
                checkIntervalRef.current = null
            }
            return
        }

        const checkNotifications = async () => {
            const now = new Date()
            const currentDay = getTodayDateKey()
            const currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) // HH:mm format

            const timeSlot = `${currentDay} ${currentTime}`

            // If we already sent a notification for this exact minute, skip
            if (preferences.lastNotificationSent === timeSlot) {
                return
            }

            // Check if current time matches any scheduled times
            if (preferences.notificationTimes.includes(currentTime)) {
                // Count today's incomplete tasks
                const todayTasks = await db.tasks.where('dateKey').equals(currentDay).toArray()
                const incompleteCount = todayTasks.filter(t => !t.completed).length

                // Trigger notification
                sendTaskReminder(incompleteCount)

                // Mark as sent
                await updatePreferences({ lastNotificationSent: timeSlot })
            }
        }

        // Run check immediately on mount/update
        checkNotifications()

        // Set up interval to check every minute
        if (!checkIntervalRef.current) {
            checkIntervalRef.current = window.setInterval(checkNotifications, 60000)
        }

        return () => {
            if (checkIntervalRef.current) {
                window.clearInterval(checkIntervalRef.current)
                checkIntervalRef.current = null
            }
        }
    }, [preferences])
}
