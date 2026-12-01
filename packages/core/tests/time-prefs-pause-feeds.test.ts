import { describe, expect, it } from 'vitest'
import {
  FEED_ATTENTION_FAILS,
  FEED_MAX_BACKOFF_MINUTES,
  MAX_FEED_BYTES,
  MAX_PAUSES,
  MAX_PAUSE_DAYS,
  buildFeedImportReport,
  checkFeedUrl,
  checkNewPause,
  feedHealth,
  isFeedDue,
  isPausedOn,
  layerItemDays,
  layerItemsInRange,
  nextRefreshAt,
  pauseOn,
  redactFeedUrl,
  refreshDelayMinutes,
  scanUnsupportedFeatures,
  streakSaverAllowed,
  streakWithPauses,
  toLayerItem,
  type StreakPause,
} from '../src/time-prefs'
import { parseCalendarFeed } from '../src/ics'

const pause = (startDate: string, endDate: string): StreakPause => ({
  startDate,
  endDate,
  createdDate: '2026-03-01',
})

describe('declaring a pause (CAL-005)', () => {
  it('accepts a future range and stamps the creation day', () => {
    const r = checkNewPause({ startDate: '2026-03-10', endDate: '2026-03-12' }, '2026-03-01', [])
    expect(r).toEqual({
      ok: true,
      pause: { startDate: '2026-03-10', endDate: '2026-03-12', createdDate: '2026-03-01' },
    })
  })
  it('allows a pause that starts today', () => {
    expect(
      checkNewPause({ startDate: '2026-03-01', endDate: '2026-03-01' }, '2026-03-01', []).ok,
    ).toBe(true)
  })
  it('refuses a retroactive pause so a break cannot be covered afterwards', () => {
    expect(
      checkNewPause({ startDate: '2026-02-27', endDate: '2026-03-02' }, '2026-03-01', []),
    ).toEqual({
      ok: false,
      problem: 'starts-in-past',
    })
  })
  it('refuses reversed, malformed, overlong and overlapping ranges', () => {
    const today = '2026-03-01'
    expect(
      checkNewPause({ startDate: '2026-03-05', endDate: '2026-03-04' }, today, []),
    ).toMatchObject({
      problem: 'ends-before-start',
    })
    expect(
      checkNewPause({ startDate: '2026-03-xx', endDate: '2026-03-04' }, today, []),
    ).toMatchObject({
      problem: 'bad-date',
    })
    expect(
      checkNewPause({ startDate: '2026-03-02', endDate: '2026-06-30' }, today, []),
    ).toMatchObject({
      problem: 'too-long',
    })
    expect(
      checkNewPause({ startDate: '2026-03-03', endDate: '2026-03-06' }, today, [
        pause('2026-03-05', '2026-03-08'),
      ]),
    ).toMatchObject({ problem: 'overlaps' })
  })
  it('allows exactly the longest pause and refuses one day more', () => {
    const start = '2026-03-02'
    const lastOk = new Date(Date.UTC(2026, 2, 2 + MAX_PAUSE_DAYS - 1)).toISOString().slice(0, 10)
    const tooLong = new Date(Date.UTC(2026, 2, 2 + MAX_PAUSE_DAYS)).toISOString().slice(0, 10)
    expect(checkNewPause({ startDate: start, endDate: lastOk }, '2026-03-01', []).ok).toBe(true)
    expect(checkNewPause({ startDate: start, endDate: tooLong }, '2026-03-01', [])).toMatchObject({
      problem: 'too-long',
    })
  })
  it('caps how many pauses can be held at once', () => {
    const many = Array.from({ length: MAX_PAUSES }, (_, i) =>
      pause(
        `2027-01-${String(i + 1).padStart(2, '0')}`,
        `2027-01-${String(i + 1).padStart(2, '0')}`,
      ),
    )
    expect(
      checkNewPause({ startDate: '2026-03-10', endDate: '2026-03-10' }, '2026-03-01', many),
    ).toMatchObject({ problem: 'too-many' })
  })
})

describe('streak with pauses', () => {
  const days = (...k: string[]) => new Set(k)
  it('counts consecutive active days', () => {
    const s = streakWithPauses(days('2026-03-08', '2026-03-09', '2026-03-10'), [], '2026-03-10')
    expect(s).toEqual({ current: 3, paused: false, pausedUntil: null })
  })
  it('does not break on a day with no activity yet today', () => {
    expect(streakWithPauses(days('2026-03-08', '2026-03-09'), [], '2026-03-10').current).toBe(2)
  })
  it('breaks on an uncovered missed day', () => {
    expect(
      streakWithPauses(days('2026-03-07', '2026-03-09', '2026-03-10'), [], '2026-03-10').current,
    ).toBe(2)
  })
  it('survives a covered missed day and does not count it', () => {
    const s = streakWithPauses(
      days('2026-03-07', '2026-03-09', '2026-03-10'),
      [pause('2026-03-08', '2026-03-08')],
      '2026-03-10',
    )
    expect(s.current).toBe(3) // 07, 09, 10 active; 08 paused adds nothing and breaks nothing
  })
  it('shows paused inside the range without growing', () => {
    const p = [pause('2026-03-09', '2026-03-12')]
    const s = streakWithPauses(days('2026-03-07', '2026-03-08'), p, '2026-03-10')
    expect(s).toEqual({ current: 2, paused: true, pausedUntil: '2026-03-12' })
  })
  it('silences the streak saver only inside a pause', () => {
    const p = [pause('2026-03-09', '2026-03-12')]
    expect(streakSaverAllowed('2026-03-10', p)).toBe(false)
    expect(streakSaverAllowed('2026-03-13', p)).toBe(true)
    expect(isPausedOn('2026-03-09', p)).toBe(true)
    expect(pauseOn('2026-03-12', p)).toBe(p[0])
    expect(pauseOn('2026-03-13', p)).toBeNull()
  })
  it('terminates on an empty history', () => {
    expect(streakWithPauses(new Set(), [], '2026-03-10').current).toBe(0)
  })
})

describe('feed URLs (CAL-006)', () => {
  it('accepts https and rewrites webcal', () => {
    expect(checkFeedUrl('https://cal.example.org/a/b.ics?t=1')).toEqual({
      ok: true,
      url: 'https://cal.example.org/a/b.ics?t=1',
    })
    const w = checkFeedUrl('webcal://cal.example.org/a.ics')
    expect(w).toMatchObject({ ok: true })
    expect(w.ok && w.url.startsWith('https://cal.example.org/')).toBe(true)
  })
  it('refuses empty, malformed, wrong-scheme and credentialed URLs', () => {
    expect(checkFeedUrl('  ')).toEqual({ ok: false, problem: 'empty' })
    expect(checkFeedUrl('not a url')).toEqual({ ok: false, problem: 'not-a-url' })
    expect(checkFeedUrl('ftp://example.org/a.ics')).toEqual({ ok: false, problem: 'scheme' })
    expect(checkFeedUrl('http://example.org/a.ics')).toEqual({ ok: false, problem: 'scheme' })
    expect(checkFeedUrl('https://user:pw@example.org/a.ics')).toEqual({
      ok: false,
      problem: 'credentials',
    })
  })
  it('refuses private and loopback hosts', () => {
    for (const host of [
      'localhost',
      'printer.local',
      'db.internal',
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.9',
      '172.31.255.1',
      '192.168.1.5',
      '169.254.169.254',
      '[::1]',
      '[fd00::1]',
    ]) {
      expect(checkFeedUrl(`https://${host}/a.ics`), host).toEqual({
        ok: false,
        problem: 'private-host',
      })
    }
    expect(checkFeedUrl('https://172.32.0.1/a.ics').ok).toBe(true)
    expect(checkFeedUrl('https://8.8.8.8/a.ics').ok).toBe(true)
  })
  it('redacts the secret path for logs', () => {
    const r = redactFeedUrl('https://cal.example.org/private/TOKEN123/basic.ics?key=abc')
    expect(r).toBe('https://cal.example.org/…')
    expect(r).not.toMatch(/TOKEN|abc/)
    expect(redactFeedUrl('garbage')).toBe('(invalid feed url)')
  })
})

describe('refresh schedule and health', () => {
  const now = new Date('2026-03-01T12:00:00Z')
  it('doubles the wait per failure up to a day', () => {
    expect(refreshDelayMinutes(0)).toBe(60)
    expect(refreshDelayMinutes(1)).toBe(120)
    expect(refreshDelayMinutes(3)).toBe(480)
    expect(refreshDelayMinutes(99)).toBe(FEED_MAX_BACKOFF_MINUTES)
    expect(refreshDelayMinutes(-4)).toBe(60)
  })
  it('is due now when never fetched, and after the interval otherwise', () => {
    const ok = { lastOkAt: null, lastError: null, failCount: 0 }
    expect(nextRefreshAt(ok, null, now)).toBe(now.toISOString())
    expect(isFeedDue(ok, null, now)).toBe(true)
    expect(isFeedDue(ok, '2026-03-01T11:30:00Z', now)).toBe(false)
    expect(isFeedDue(ok, '2026-03-01T11:00:00Z', now)).toBe(true)
    expect(isFeedDue({ ...ok, failCount: 1 }, '2026-03-01T11:00:00Z', now)).toBe(false)
  })
  it('names the health state for the list', () => {
    const base = { lastOkAt: '2026-03-01T11:00:00Z', lastError: null, failCount: 0 }
    expect(feedHealth(base, now)).toBe('ok')
    expect(feedHealth({ ...base, lastOkAt: '2026-02-27T11:00:00Z' }, now)).toBe('stale')
    expect(feedHealth({ ...base, failCount: 2, lastError: 'timeout' }, now)).toBe('failing')
    expect(feedHealth({ ...base, failCount: FEED_ATTENTION_FAILS }, now)).toBe('attention')
    expect(feedHealth({ lastOkAt: null, lastError: null, failCount: 0 }, now)).toBe('never')
  })
})

const FIXTURE = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:a1',
  'SUMMARY:Seminar',
  'DESCRIPTION:Room 4\\, bring notes',
  'DTSTART:20260310T090000Z',
  'DTEND:20260310T100000Z',
  'ATTENDEE;CN=Sam:mailto:sam@example.org',
  'ATTENDEE;CN=Lee:mailto:lee@example.org',
  'RRULE:FREQ=WEEKLY',
  'BEGIN:VALARM',
  'ACTION:DISPLAY',
  'END:VALARM',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:a2',
  'SUMMARY:Retreat',
  'DTSTART;VALUE=DATE:20260312',
  'DTEND;VALUE=DATE:20260315',
  'STATUS:CANCELLED',
  'ATTACH:https://example.org/f.pdf',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

describe('import report and layer items', () => {
  it('lists each unsupported feature with a count and never drops them silently', () => {
    const found = scanUnsupportedFeatures(FIXTURE)
    expect(found).toEqual([
      { feature: 'attendee', count: 2 },
      { feature: 'attachment', count: 1 },
      { feature: 'alarm', count: 1 },
      { feature: 'recurrence', count: 1 },
    ])
    expect(scanUnsupportedFeatures('BEGIN:VCALENDAR\r\nEND:VCALENDAR')).toEqual([])
  })
  it('builds a report from a parsed fixture feed', () => {
    const parsed = parseCalendarFeed(FIXTURE)
    const report = buildFeedImportReport(FIXTURE, parsed)
    expect(report.events).toBe(2)
    expect(report.todos).toBe(0)
    expect(report.truncated).toBe(false)
    expect(report.unsupported.map((u) => u.feature)).toContain('alarm')
    expect(buildFeedImportReport(FIXTURE, parsed, MAX_FEED_BYTES + 1).truncated).toBe(true)
  })
  it('turns feed events into read-only layer items without their details', () => {
    const parsed = parseCalendarFeed(FIXTURE)
    const items = parsed.events.map((e) => toLayerItem({ id: 7, color: '#3366ff' }, e))
    expect(items.map((i) => i.id)).toEqual(['feed:7:a1', 'feed:7:a2'])
    expect(items.every((i) => i.readOnly === true)).toBe(true)
    expect(items[1]!.cancelled).toBe(true)
    expect(JSON.stringify(items)).not.toMatch(/bring notes|Room 4/)
  })
  it('spreads an all-day span over its days with an exclusive end', () => {
    const item = toLayerItem(
      { id: 1, color: '#000' },
      {
        uid: 'x',
        title: 'Retreat',
        description: null,
        start: '2026-03-12',
        end: '2026-03-15',
        allDay: true,
        status: null,
      },
    )
    expect(layerItemDays(item, '2026-03-01', '2026-03-31')).toEqual([
      '2026-03-12',
      '2026-03-13',
      '2026-03-14',
    ])
    expect(layerItemDays(item, '2026-03-13', '2026-03-13')).toEqual(['2026-03-13'])
    expect(layerItemDays(item, '2026-04-01', '2026-04-30')).toEqual([])
  })
})

describe('layer items in a range', () => {
  it('keeps the items that touch the window, earliest first, and drops the rest', () => {
    const feed = { id: 7, color: '#3366ff' }
    const items = [
      {
        uid: 'c',
        title: 'Later',
        start: '2026-03-20T09:00:00Z',
        end: null,
        allDay: false,
        status: 'confirmed',
      },
      {
        uid: 'a',
        title: 'Earlier',
        start: '2026-03-02T09:00:00Z',
        end: null,
        allDay: false,
        status: 'confirmed',
      },
      {
        uid: 'b',
        title: 'Outside',
        start: '2026-04-10T09:00:00Z',
        end: null,
        allDay: false,
        status: 'confirmed',
      },
    ].map((e) => toLayerItem(feed, e as never))
    expect(layerItemsInRange(items, '2026-03-01', '2026-03-31').map((i) => i.title)).toEqual([
      'Earlier',
      'Later',
    ])
    expect(layerItemsInRange(items, '2026-04-01', '2026-04-30').map((i) => i.title)).toEqual([
      'Outside',
    ])
    expect(layerItemsInRange(items, '2026-05-01', '2026-05-31')).toEqual([])
  })
})
