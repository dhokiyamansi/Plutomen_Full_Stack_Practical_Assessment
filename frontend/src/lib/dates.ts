const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

/** For example 16 Nov 2026 */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** For example 16 Nov 2026, 09:30 */
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))

/** The moment a day starts here, `days` after the given YYYY-MM-DD. */
export function startOfDay(date: string, days = 0): string {
  const start = new Date(`${date}T00:00:00`)
  start.setDate(start.getDate() + days)
  return start.toISOString()
}
