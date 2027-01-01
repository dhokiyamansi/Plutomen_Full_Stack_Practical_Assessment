const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

/** For example 16 Nov 2026 */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))
