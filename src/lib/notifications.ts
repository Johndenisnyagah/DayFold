/**
 * Notification Service
 * 
 * Handles browser-level notification permissions and triggers.
 */

/**
 * Request permission from the user to show notifications
 * @returns Promise resolving to the permission state ('granted', 'denied', or 'default')
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
        console.warn('DayFold: Browser does not support notifications.')
        return 'denied'
    }

    return await Notification.requestPermission()
}

/**
 * Send a notification showing the count of incomplete tasks
 * @param count Number of incomplete tasks for today
 */
export function sendTaskReminder(count: number) {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
        return
    }

    const title = 'DayFold Reminder'
    const options: NotificationOptions = {
        body: count > 0
            ? `You have ${count} task${count === 1 ? '' : 's'} remaining for today.`
            : 'All caught up for today!',
        icon: '/logo_v2.png',
        badge: '/logo_v2.png',
        tag: 'dayfold-reminder'
    }

    new Notification(title, options)
}

