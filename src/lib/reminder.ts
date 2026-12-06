const PREF_KEY = 'gaia-daily-notify'
const SENT_KEY = 'gaia-daily-notify-sent'

export function notificationPref(): NotificationPermission | 'unsupported' {
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.permission
}

export async function enableDailyNotification(today: string): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported'
  const permission = await Notification.requestPermission()
  try {
    localStorage.setItem(PREF_KEY, permission)
    if (permission === 'granted') localStorage.setItem(SENT_KEY, today)
  } catch {
    // Ignore storage failures; the permission itself still stands.
  }
  if (permission === 'granted') {
    new Notification('Gaia Daily', {
      body: 'Today’s Gaia DR4 object is ready. Open Gaia Daily to see the sky.',
    })
  }
  return permission
}

/** One nudge per UTC day, only while this page is open and permission was granted. */
export function maybeNotifyToday(today: string, body: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  try {
    if (localStorage.getItem(PREF_KEY) !== 'granted') return
    if (localStorage.getItem(SENT_KEY) === today) return
    localStorage.setItem(SENT_KEY, today)
  } catch {
    return
  }
  new Notification('Gaia Daily', { body })
}

export function downloadCalendarReminder() {
  const stamp = new Date()
  stamp.setDate(stamp.getDate() + 1)
  stamp.setHours(8, 0, 0, 0)
  const local = [
    stamp.getFullYear(),
    String(stamp.getMonth() + 1).padStart(2, '0'),
    String(stamp.getDate()).padStart(2, '0'),
    'T',
    String(stamp.getHours()).padStart(2, '0'),
    String(stamp.getMinutes()).padStart(2, '0'),
    '00',
  ].join('')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tiny Worlds//Gaia Daily//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:gaia-daily-reminder@tinyworlds',
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART:${local}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Gaia Daily — one new star',
    'DESCRIPTION:Open Gaia Daily and see today’s real Gaia DR4 object.',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'gaia-daily.ics'
  link.click()
  URL.revokeObjectURL(url)
}

function toUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}
