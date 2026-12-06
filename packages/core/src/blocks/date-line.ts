/**
 * The date block as a line of the live-preview Markdown (BLK-378, BLK-385, DSG-14300).
 *
 *   <!--lh:block {"type":"date","props":{"day":"2026-03-09"}}-->2026-03-09
 *
 * `props.day` is the day, stored as text with no time and no zone. An empty block has
 * `"day":null`. The text after the carrier repeats the day so a tool that ignores comments
 * still reads it. A day the app cannot read is shown as no day, never as a repaired guess.
 */
import { dayText, parseDay } from './date'

const LINE_RE = /^<!--lh:block (\{.*?\})-->(.*)$/

/** True for a date carrier line. */
export function isDateLine(line: string): boolean {
  const m = LINE_RE.exec(line)
  if (!m) return false
  try {
    return (JSON.parse(m[1]!) as { type?: unknown }).type === 'date'
  } catch {
    return false
  }
}

/** The stored day of a date line: a readable `YYYY-MM-DD`, or null. Null input also means not a date line. */
export function parseDateLine(source: string): { day: string | null } | null {
  const m = LINE_RE.exec(source.split('\n')[0] ?? '')
  if (!m) return null
  try {
    const o = JSON.parse(m[1]!) as { type?: unknown; props?: { day?: unknown } }
    if (o.type !== 'date') return null
    const parts = parseDay(typeof o.props?.day === 'string' ? o.props.day : null)
    return { day: parts ? dayText(parts) : null }
  } catch {
    return null
  }
}

/** Markdown for a date line holding `day` (null or an unreadable day writes an empty block). */
export function dateMarkdown(day: string | null | undefined): string {
  const parts = parseDay(day)
  const text = parts ? dayText(parts) : null
  return `<!--lh:block ${JSON.stringify({ type: 'date', props: { day: text } })}-->${text ?? ''}`
}

/** Replace the day of a date line; any other line comes back unchanged. */
export function setDateLineDay(source: string, day: string | null): string {
  return parseDateLine(source) ? dateMarkdown(day) : source
}
