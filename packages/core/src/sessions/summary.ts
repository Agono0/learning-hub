/**
 * Session summary (spec 18.43 FCL-003 and FCL-008 case 8). Pages, time and notes, in one screen, no streak.
 */

export interface SessionRecord {
  docId: string
  startedAt: number
  activeMs: number
  pagesRead: number
  notesMade: number
}

export interface SummaryTotals {
  sessions: number
  activeMs: number
  pagesRead: number
  notesMade: number
  /** Rule 5: no sharing, no streak, no comparison: exactly these four numbers and no more. */
  minutes: number
}

export function summarise(records: readonly SessionRecord[]): SummaryTotals {
  const activeMs = records.reduce((n, r) => n + r.activeMs, 0)
  return {
    sessions: records.length,
    activeMs,
    pagesRead: records.reduce((n, r) => n + r.pagesRead, 0),
    notesMade: records.reduce((n, r) => n + r.notesMade, 0),
    minutes: Math.floor(activeMs / 60_000),
  }
}

/** Rule 6: Arabic-Indic digits when the reader asked for them, applied to the numbers only. */
export function localiseDigits(value: string, arabicNumerals: boolean): string {
  if (!arabicNumerals) return value
  return value.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!)
}

/** Rule 4: the summary exports as text, with no recipient and no link. */
export function summaryText(records: readonly SessionRecord[], arabicNumerals = false): string {
  const totals = summarise(records)
  const line = (label: string, value: string) =>
    `${label}: ${localiseDigits(value, arabicNumerals)}`
  return [
    line('sessions', String(totals.sessions)),
    line('minutes', String(totals.minutes)),
    line('pages', String(totals.pagesRead)),
    line('notes', String(totals.notesMade)),
  ].join('\n')
}
