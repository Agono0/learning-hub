/**
 * Repeating series and their exceptions, read from a calendar feed's raw text (PLN-175).
 *
 * `parseCalendarFeed` lists a repeating event and says it did not apply the repeat. What it does not
 * report is which VEVENTs in the same feed are exceptions of a series (RECURRENCE-ID) and whether
 * they still fit it. This file reads just that: a VEVENT with an RRULE is a series, a VEVENT with a
 * RECURRENCE-ID is an exception that attaches to the series with the same UID, and a cancelled
 * one is a cancelled occurrence. `previewImport` then says what would attach, what would become a
 * single block because its series is missing, what falls outside the series span, and which series
 * hold too many exceptions to keep as one.
 *
 * Instants are read as UTC when the value has no `Z` and no offset (a floating or TZID time), so the
 * comparison between an occurrence and its series is consistent even when the absolute time is off
 * by the zone. Nothing here is stored.
 */
import {
  previewImport,
  type ImportPreview,
  type Series,
  type SeriesException,
} from '@learning-hub/core/study-plan-rules/calendar-rules'

interface RawEvent {
  uid: string
  props: Map<string, string>
}

function unfold(text: string): string[] {
  return text
    .replace(/\r\n[ \t]/g, '')
    .replace(/\n[ \t]/g, '')
    .split(/\r?\n/)
}

function eventsOf(text: string): RawEvent[] {
  const events: RawEvent[] = []
  let current: RawEvent | null = null
  for (const line of unfold(text)) {
    if (line === 'BEGIN:VEVENT') current = { uid: '', props: new Map() }
    else if (line === 'END:VEVENT') {
      if (current && current.uid) events.push(current)
      current = null
    } else if (current) {
      const colon = line.indexOf(':')
      if (colon < 1) continue
      const name = line.slice(0, colon).split(';')[0]!.toUpperCase()
      const value = line.slice(colon + 1)
      if (name === 'UID') current.uid = value.trim()
      if (!current.props.has(name)) current.props.set(name, value.trim())
    }
  }
  return events
}

/** `20261205T090000Z`, `20261205T090000` or `20261205`, as epoch ms; null when it is none of those. */
export function icsInstant(value: string | undefined): number | null {
  const m = value?.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?Z?$/)
  if (!m) return null
  const ms = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0))
  return Number.isFinite(ms) ? ms : null
}

function untilOf(rrule: string): number | null {
  const m = rrule.match(/(?:^|;)UNTIL=([0-9TZ]+)/i)
  return m ? icsInstant(m[1]) : null
}

export interface FeedSeriesReport {
  series: number
  exceptions: number
  preview: ImportPreview
}

export function feedSeriesReport(text: string): FeedSeriesReport {
  const series: Series[] = []
  const exceptions: SeriesException[] = []
  for (const event of eventsOf(text)) {
    const start = icsInstant(event.props.get('DTSTART'))
    const rrule = event.props.get('RRULE')
    const recurrenceId = icsInstant(event.props.get('RECURRENCE-ID'))
    if (recurrenceId !== null) {
      exceptions.push({
        seriesId: event.uid,
        occurrence: recurrenceId,
        kind: event.props.get('STATUS')?.toUpperCase() === 'CANCELLED' ? 'cancelled' : 'edited',
      })
    } else if (rrule !== undefined && start !== null) {
      series.push({ id: event.uid, start, end: untilOf(rrule) })
    }
  }
  return {
    series: series.length,
    exceptions: exceptions.length,
    preview: previewImport(series, exceptions),
  }
}
