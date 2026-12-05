/** Local calendar-month navigation, deliberately independent of UTC instant parsing. */
export interface HistoryEntry {
  id: number
  date: string
  mood: number | null
  smallWins: string | null
  gratitude: string | null
  worryDump: string | null
}
export function localMonth(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
export function validMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) >= 1
}
export function monthBounds(month: string): { from: string; to: string } {
  if (!validMonth(month)) throw new Error('Invalid calendar month')
  const year = Number(month.slice(0, 4)),
    m = Number(month.slice(5))
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!
  return { from: `${month}-01`, to: `${month}-${days}` }
}
export function clampMonth(value: string, current: string): string {
  return !validMonth(value) || value > current ? current : value
}
export function stepMonth(month: string, delta: -1 | 1, current: string): string {
  const safe = clampMonth(month, current)
  let year = Number(safe.slice(0, 4)),
    m = Number(safe.slice(5)) + delta
  if (m === 0) {
    year--
    m = 12
  }
  if (m === 13) {
    year++
    m = 1
  }
  if (year < 1) return safe
  return clampMonth(`${String(year).padStart(4, '0')}-${String(m).padStart(2, '0')}`, current)
}
export function monthEntries(
  entries: HistoryEntry[],
  month: string,
  query: string,
): HistoryEntry[] {
  const { from, to } = monthBounds(month)
  const text = query.trim().toLocaleLowerCase()
  return entries
    .filter(
      (entry) =>
        entry.date >= from &&
        entry.date <= to &&
        (!text ||
          [entry.smallWins, entry.gratitude, entry.worryDump].some((field) =>
            field?.toLocaleLowerCase().includes(text),
          )),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}
export function selectHistoryDay(
  entries: HistoryEntry[],
  selectedDate: string | null,
): HistoryEntry | null {
  return entries.find((entry) => entry.date === selectedDate) ?? null
}
