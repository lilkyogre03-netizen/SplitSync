const JAKARTA_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/**
 * Returns today's date string (`YYYY-MM-DD`) in the `Asia/Jakarta` timezone
 * without using `toISOString()` (which converts to UTC).
 */
export function todayJakarta(now = new Date()) {
  const dateObj = now instanceof Date ? now : new Date(now)
  const parts = JAKARTA_DATE_FORMATTER.formatToParts(dateObj)

  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value

  return `${year}-${month}-${day}`
}
