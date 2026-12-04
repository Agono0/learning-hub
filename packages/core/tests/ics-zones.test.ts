import { describe, expect, it } from 'vitest'
import { parseCalendarFeed } from '../src/ics'
import {
  buildFeedImportReport,
  describeImportReport,
  scanUnsupportedFeatures,
} from '../src/time-prefs/feeds'

function feed(dtstart: string, extra = ''): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'UID:a1',
    'SUMMARY:Standup',
    dtstart,
    ...(extra ? [extra] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

/** The hour a UTC instant shows in a zone, as a person there would read it. */
function hourIn(instantIso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(instantIso))
}

describe('ICL-001 zone keeping', () => {
  it('keeps a Cairo 09:00 at 09:00 Cairo', () => {
    const parsed = parseCalendarFeed(feed('DTSTART;TZID=Africa/Cairo:20261201T090000'))
    const event = parsed.events[0]
    expect(event.tzid).toBe('Africa/Cairo')
    expect(event.start).toBe('2026-12-01T09:00:00')
    expect(event.startUtc).toBe('2026-12-01T07:00:00.000Z')
    expect(hourIn(event.startUtc as string, 'Africa/Cairo')).toBe('09:00')
  })

  it('turns a New York 09:00 into the Cairo hour a reader there would see', () => {
    const parsed = parseCalendarFeed(feed('DTSTART;TZID=America/New_York:20261201T090000'))
    const event = parsed.events[0]
    expect(event.startUtc).toBe('2026-12-01T14:00:00.000Z')
    expect(hourIn(event.startUtc as string, 'Africa/Cairo')).toBe('16:00')
  })

  it('follows the zone through a daylight saving change', () => {
    // Same wall time, two sides of the change: the instant moves with the zone, not with a fixed
    // offset. The solve belongs to `time-prefs/zone.ts`; the feed parser only hands it the stamp.
    const summer = parseCalendarFeed(feed('DTSTART;TZID=Europe/London:20260701T090000')).events[0]
    const winter = parseCalendarFeed(feed('DTSTART;TZID=Europe/London:20261201T090000')).events[0]
    expect(summer.startUtc).toBe('2026-07-01T08:00:00.000Z')
    expect(winter.startUtc).toBe('2026-12-01T09:00:00.000Z')
    expect(hourIn(summer.startUtc as string, 'Europe/London')).toBe('09:00')
    expect(hourIn(winter.startUtc as string, 'Europe/London')).toBe('09:00')
  })

  it('keeps an unknown zone on the event instead of guessing an offset', () => {
    const parsed = parseCalendarFeed(feed('DTSTART;TZID=Mars/Olympus:20261201T090000'))
    const event = parsed.events[0]
    expect(event.tzid).toBe('Mars/Olympus')
    expect(event.startUtc ?? null).toBeNull()
    // The parser stays total: an unknown zone costs the instant, never the event.
    expect(
      parseCalendarFeed(feed('DTSTART;TZID=Mars/Olympus:20261201T090000')).events,
    ).toHaveLength(1)
  })

  it('leaves a floating time floating and an all-day event zoneless', () => {
    const floating = parseCalendarFeed(feed('DTSTART:20261201T090000')).events[0]
    expect(floating.tzid ?? null).toBeNull()
    expect(floating.startUtc ?? null).toBeNull()
    const allDay = parseCalendarFeed(feed('DTSTART;VALUE=DATE:20261201')).events[0]
    expect(allDay.allDay).toBe(true)
    expect(allDay.tzid ?? null).toBeNull()
  })

  it('keeps the RRULE text and lists repeats as unsupported', () => {
    const text = feed('DTSTART;TZID=Africa/Cairo:20261201T090000', 'RRULE:FREQ=WEEKLY;COUNT=4')
    const event = parseCalendarFeed(text).events[0]
    expect(event.rrule).toBe('FREQ=WEEKLY;COUNT=4')
    expect(parseCalendarFeed(text).events).toHaveLength(1) // listed, never expanded
    expect(scanUnsupportedFeatures(text)).toContainEqual({ feature: 'recurrence', count: 1 })
  })

  it('counts a cancelled event and keeps it out of the live import', () => {
    const text = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:a1',
      'SUMMARY:Kept',
      'DTSTART:20261201T090000',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:a2',
      'SUMMARY:Dropped',
      'DTSTART:20261202T090000',
      'STATUS:CANCELLED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const parsed = parseCalendarFeed(text)
    const report = buildFeedImportReport(text, parsed)
    expect(parsed.events).toHaveLength(2)
    expect(report.cancelled).toBe(1)
    expect(report.events).toBe(2)
  })

  it('names every unsupported feature with its count', () => {
    const text = feed(
      'DTSTART:20261201T090000',
      'ATTENDEE:mailto:a@example.com\r\nATTENDEE:mailto:b@example.com',
    )
    expect(scanUnsupportedFeatures(text)).toContainEqual({ feature: 'attendee', count: 2 })
    expect(
      buildFeedImportReport(text, parseCalendarFeed(text)).unsupported.map((u) => u.feature),
    ).toContain('attendee')
  })

  it('states the import in one sentence, naming repeats and attendees', () => {
    const text = feed(
      'DTSTART:20261201T090000',
      'RRULE:FREQ=WEEKLY\r\nATTENDEE:mailto:a@example.com\r\nATTENDEE:mailto:b@example.com',
    )
    const report = buildFeedImportReport(text, parseCalendarFeed(text))
    expect(describeImportReport(report)).toBe(
      'Imported 1 event, 0 todos. Not supported: attendees (2), repeats (1).',
    )
    expect(
      describeImportReport({
        events: 14,
        todos: 2,
        cancelled: 1,
        unsupported: [],
        truncated: false,
      }),
    ).toBe('Imported 14 events, 2 todos. Skipped 1 cancelled.')
  })
})
