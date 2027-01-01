const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

/** For example 16 Nov 2026 */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

/** For a date without a time, YYYY-MM-DD, which belongs to no time zone. */
export const formatPlainDate = (date: string) => formatDate(`${date}T00:00:00`)
