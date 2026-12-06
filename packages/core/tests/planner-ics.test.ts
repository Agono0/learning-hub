import { en as l6LearningCaptureEn } from '../src/i18n/catalogs/lanes/l6-learning-capture'
import { en as s6mInboxEn } from '../src/i18n/catalogs/lanes/s6m-inbox'
import { en as l6bReadingPanelsEn } from '../src/i18n/catalogs/lanes/l6b-reading-panels'
import { describe, expect, it } from 'vitest'
import {
  MAX_PLAN_EVENTS,
  buildPlanIcs,
  parsePlanIcs,
  planItemUid,
  vtimezoneLines,
  type BuildPlanIcsResult,
  type PlanIcsItem,
} from '../src/planner/ics'
import { parseCalendarFeed } from '../src/ics'
import {
  completeException,
  sameExceptions,
  type PlanSeries,
  type PlanSeriesException,
} from '../src/planner/recurrence-exceptions'

/**
 * The plan as a calendar file and back (spec 19.8 PLN-170 and PLN-175, 19.26 PLN-332). Every round
 * trip here goes through the real writer and the real reader; nothing compares a string the
 * writer produced with itself.
 */
const ZONE = 'Africa/Cairo'
const NOW = new Date('2026-12-05T20:00:00Z')

function build(
  over: Partial<Parameters<typeof buildPlanIcs>[0]> = {},
): Extract<BuildPlanIcsResult, { ok: true }> {
  const r = buildPlanIcs({ items: [], zone: ZONE, now: NOW, ...over })
  if (!r.ok) throw new Error(`build refused: ${r.reason}`)
  return r
}

const unfold = (text: string): string[] =>
  text
    .replace(/\r\n[ \t]/g, '')
    .split('\r\n')
    .filter(Boolean)

const block = (
  id: number,
  day: string,
  startMinute: number | null,
  over: Partial<PlanIcsItem> = {},
): PlanIcsItem => ({
  id,
  kind: 'block',
  title: `Block ${id}`,
  day,
  startMinute,
  minutes: startMinute === null ? null : 60,
  ...over,
})

describe('a timed block (PLN-170 rules 2 and 3)', () => {
  it('is written as a UTC instant, with the planning zone named for display', () => {
    const { text, events } = build({
      items: [
        block(12, '2026-12-07', 9 * 60, {
          title: l6LearningCaptureEn['l6.data.category.statistics'],
        }),
      ],
    })
    const lines = unfold(text)
    expect(events).toBe(1)
    expect(lines).toContain('UID:plan-block-12@learning-hub')
    expect(lines).toContain('DTSTART:20261207T070000Z') // 09:00 Cairo in winter
    expect(lines).toContain('DTEND:20261207T080000Z')
    expect(lines).toContain('X-WR-TIMEZONE:Africa/Cairo')
    expect(lines).toContain('SUMMARY:Statistics')
  })

  it('moves with daylight time: the same wall time is a different UTC hour in summer', () => {
    const { text } = build({ items: [block(1, '2026-07-06', 9 * 60)] })
    expect(unfold(text)).toContain('DTSTART:20260706T060000Z') // UTC+3
  })

  it('writes a block inside a skipped hour at the moment the clocks jump', () => {
    const { text } = build({ items: [block(2, '2026-04-24', 30)] })
    expect(unfold(text)).toContain('DTSTART:20260423T220000Z')
  })

  it("is read by the repo's own feed parser, as a second client would", () => {
    const { text } = build({
      items: [
        block(12, '2026-12-07', 9 * 60, {
          title: l6LearningCaptureEn['l6.data.category.statistics'],
        }),
      ],
    })
    const feed = parseCalendarFeed(text)
    expect(feed.events).toHaveLength(1)
    expect(feed.events[0]).toMatchObject({
      uid: 'plan-block-12@learning-hub',
      title: l6LearningCaptureEn['l6.data.category.statistics'],
      start: '2026-12-07T07:00:00Z',
      allDay: false,
    })
  })
})

describe('an all-day item (PLN-170 rule 3)', () => {
  it('is a date, never a midnight instant, and ends the next day', () => {
    const { text } = build({
      items: [
        {
          id: 5,
          kind: 'deadline',
          title: 'Essay due',
          day: '2026-12-31',
          startMinute: null,
          minutes: null,
        },
      ],
    })
    const lines = unfold(text)
    expect(lines).toContain('DTSTART;VALUE=DATE:20261231')
    expect(lines).toContain('DTEND;VALUE=DATE:20270101')
    expect(lines.some((l) => l.startsWith('DTSTART:'))).toBe(false)
  })
})

describe('identity (PLN-170 rule 2, PLN-332 rules 3 and 4)', () => {
  const items = [block(12, '2026-12-07', 540, { title: 'Ahmed Mohamed private tutoring' })]

  it('is the same on two exports made on different days', () => {
    const a = unfold(build({ items, now: new Date('2026-12-05T10:00:00Z') }).text)
    const b = unfold(build({ items, now: new Date('2026-12-09T23:00:00Z') }).text)
    const uids = (l: string[]) => l.filter((x) => x.startsWith('UID:'))
    expect(uids(a)).toEqual(uids(b))
    expect(a.filter((x) => !x.startsWith('DTSTAMP'))).toEqual(
      b.filter((x) => !x.startsWith('DTSTAMP')),
    )
  })

  it('never carries the title or anything personal', () => {
    const uid = unfold(build({ items }).text).find((l) => l.startsWith('UID:')) as string
    expect(uid).toBe('UID:plan-block-12@learning-hub')
    expect(uid).not.toMatch(/ahmed|tutoring|@gmail|@example/i)
  })

  it('keeps an odd id safe inside a uid', () => {
    expect(planItemUid('block', 'a b;c\r\nBEGIN:VEVENT')).toBe(
      'plan-block-a_b_c__BEGIN_VEVENT@learning-hub',
    )
  })

  it('replaces rather than duplicates when an updated file is read over the old one', () => {
    const first = parsePlanIcs(
      build({ items: [block(12, '2026-12-07', 540, { title: 'Old' })] }).text,
      { zone: ZONE },
    )
    const second = parsePlanIcs(
      build({ items: [block(12, '2026-12-08', 600, { title: s6mInboxEn['s6m.inbox.tabNew'] })] })
        .text,
      { zone: ZONE },
    )
    if (!first.ok || !second.ok) throw new Error('parse refused')
    expect(first.items.map((i) => i.id)).toEqual(['12'])
    expect(second.items.map((i) => i.id)).toEqual(['12'])
    const store = new Map<string, unknown>()
    for (const i of [...first.items, ...second.items]) store.set(`${i.kind}:${i.id}`, i)
    expect(store.size).toBe(1)
    expect(second.items[0]).toMatchObject({
      title: s6mInboxEn['s6m.inbox.tabNew'],
      day: '2026-12-08',
      startMinute: 600,
    })
  })
})

describe('titles (PLN-170 rule 6, acceptance 3)', () => {
  const nasty = [
    'Chapter 3, section 2; part B',
    'Line one\nLine two',
    'back\\slash',
    'مراجعة الإحصاء، الفصل الثالث',
    'مراجعة '.repeat(30) + 'سؤال 😀 أخير',
    'x'.repeat(200) + ' trailing words after a very long run so the fold lands on a space',
  ]
  it.each(nasty)('survives a round trip: %s', (title) => {
    const { text } = build({ items: [block(1, '2026-12-07', 540, { title })] })
    for (const line of text.split('\r\n'))
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75)
    const back = parsePlanIcs(text, { zone: ZONE })
    if (!back.ok) throw new Error('parse refused')
    expect(back.items[0].title).toBe(title.trim())
  })

  it('a newline in a title cannot add a property to the file', () => {
    const { text } = build({
      items: [block(1, '2026-12-07', 540, { title: 'ok\nDESCRIPTION:injected' })],
    })
    expect(unfold(text).some((l) => l.startsWith('DESCRIPTION'))).toBe(false)
  })
})

describe('what is counted and what is left out (PLN-332 rule 2)', () => {
  it('counts untimed blocks, bad rows and rows outside the range, and writes none of them', () => {
    const r = build({
      items: [
        block(1, '2026-12-07', 540),
        block(2, '2026-12-08', null), // a block with no time
        block(3, 'not-a-day', 540),
        block(4, '2026-12-09', 2000),
        block(5, '2027-02-01', 540), // after the range
        {
          id: 6,
          kind: 'exam',
          title: 'Final',
          day: '2026-12-20',
          startMinute: null,
          minutes: null,
        },
      ],
      from: '2026-12-01',
      to: '2026-12-31',
    })
    expect(r.events).toBe(2)
    expect(r.skipped).toEqual({ untimed: 1, invalid: 2, outOfRange: 1 })
  })

  it('refuses a zone that does not exist and a range that runs backwards', () => {
    expect(buildPlanIcs({ items: [], zone: 'Mars/Olympus', now: NOW })).toEqual({
      ok: false,
      reason: 'bad_zone',
    })
    expect(
      buildPlanIcs({ items: [], zone: ZONE, now: NOW, from: '2026-12-31', to: '2026-12-01' }),
    ).toEqual({
      ok: false,
      reason: 'bad_range',
    })
  })

  it('has no field that could hold a note, a card answer or a checklist', () => {
    const { text } = build({ items: [block(1, '2026-12-07', 540)] })
    expect(text).not.toMatch(/DESCRIPTION|ATTACH|COMMENT|ATTENDEE|ORGANIZER/)
  })
})

describe('the cap (PLN-170 rule 4, acceptance 4)', () => {
  const week = (n: number): PlanIcsItem[] =>
    Array.from({ length: n }, (_, i) =>
      block(i + 1, `2026-12-${String(i + 1).padStart(2, '0')}`, 540),
    )

  it('is 5000', () => expect(MAX_PLAN_EVENTS).toBe(5000))

  it('writes nothing over the cap and offers the range that fits', () => {
    const r = buildPlanIcs({ items: week(10), zone: ZONE, now: NOW, cap: 4 })
    expect(r).toEqual({
      ok: false,
      reason: 'over_cap',
      total: 10,
      cap: 4,
      suggestedRange: { from: '2026-12-01', to: '2026-12-04' },
    })
  })

  it('writes the file at exactly the cap', () => {
    expect(buildPlanIcs({ items: week(4), zone: ZONE, now: NOW, cap: 4 }).ok).toBe(true)
  })

  it('backs the suggested range up to a day that fits whole', () => {
    const items = [
      block(1, '2026-12-01', 540),
      block(2, '2026-12-02', 540),
      block(3, '2026-12-02', 700),
      block(4, '2026-12-03', 540),
    ]
    const r = buildPlanIcs({ items, zone: ZONE, now: NOW, cap: 2 })
    if (r.ok || r.reason !== 'over_cap') throw new Error('expected over_cap')
    expect(r.suggestedRange).toEqual({ from: '2026-12-01', to: '2026-12-01' })
  })

  it('a range that fits is accepted and the suggested range itself builds', () => {
    const r = buildPlanIcs({ items: week(10), zone: ZONE, now: NOW, cap: 4 })
    if (r.ok || r.reason !== 'over_cap') throw new Error('expected over_cap')
    const again = buildPlanIcs({
      items: week(10),
      zone: ZONE,
      now: NOW,
      cap: 4,
      ...r.suggestedRange,
    })
    expect(again.ok && again.events).toBe(4)
  })
})

describe('a repeating block and its zone (PLN-175 rule 1, PLN-276)', () => {
  const series: PlanSeries = {
    id: 'stats',
    title: l6LearningCaptureEn['l6.data.category.statistics'],
    startDay: '2026-04-13', // a Monday, before Cairo's clocks move on 2026-04-24
    endDay: '2026-06-29',
    weekdays: [1, 3],
    startMinute: 9 * 60,
    minutes: 90,
    zone: ZONE,
  }

  it('is written in its own zone with a VTIMEZONE, so it stays at 09:00 on both sides of the change', () => {
    const lines = unfold(build({ series: [series] }).text)
    expect(lines).toContain('DTSTART;TZID=Africa/Cairo:20260413T090000')
    expect(lines).toContain('DTEND;TZID=Africa/Cairo:20260413T103000')
    expect(lines).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20260629T060000Z')
    expect(lines).toContain('TZID:Africa/Cairo')
    expect(lines.filter((l) => l === 'BEGIN:VTIMEZONE')).toHaveLength(1)
    // The zone rules carry the April change as an explicit RDATE, west of nothing: UTC+2 to UTC+3.
    expect(lines).toContain('TZOFFSETFROM:+0200')
    expect(lines).toContain('TZOFFSETTO:+0300')
  })

  it('lists one RDATE per change over the years it covers', () => {
    const lines = vtimezoneLines('Europe/London', 2026, 2)
    expect(lines.filter((l) => l.startsWith('RDATE'))).toHaveLength(4)
    expect(vtimezoneLines('Asia/Tokyo', 2026, 3).filter((l) => l.startsWith('RDATE'))).toHaveLength(
      0,
    )
  })

  it('round-trips the series itself', () => {
    const back = parsePlanIcs(build({ series: [series] }).text, { zone: 'Europe/London' })
    if (!back.ok) throw new Error('parse refused')
    expect(back.series).toEqual([series])
    expect(back.items).toEqual([])
  })

  it('a series outside the export range is counted and not written', () => {
    const r = build({ series: [series], from: '2026-09-01', to: '2026-09-30' })
    expect(r.events).toBe(0)
    expect(r.skipped.outOfRange).toBe(1)
  })
})

describe('exceptions round-trip both ways (PLN-175 rules 1, 2 and 7)', () => {
  const series: PlanSeries = {
    id: 'stats',
    title: l6LearningCaptureEn['l6.data.category.statistics'],
    startDay: '2026-09-07',
    endDay: '2026-12-28',
    weekdays: [1, 3],
    startMinute: 540,
    minutes: 60,
    zone: ZONE,
  }
  const skipped: PlanSeriesException = {
    seriesId: 'stats',
    occurrenceDay: '2026-09-09',
    kind: 'skipped',
  }
  const edited: PlanSeriesException = {
    seriesId: 'stats',
    occurrenceDay: '2026-09-14',
    kind: 'edited',
    replacementDay: '2026-09-15',
    replacementStartMinute: 14 * 60 + 30,
    replacementMinutes: 45,
  }

  it('writes a skip as a cancelled occurrence and an edit as an override with the same id', () => {
    const lines = unfold(build({ series: [series], exceptions: [skipped, edited] }).text)
    expect(lines.filter((l) => l === 'UID:plan-series-stats@learning-hub')).toHaveLength(3)
    expect(lines).toContain('RECURRENCE-ID;TZID=Africa/Cairo:20260909T090000')
    expect(lines).toContain('STATUS:CANCELLED')
    expect(lines).toContain('RECURRENCE-ID;TZID=Africa/Cairo:20260914T090000')
    expect(lines).toContain('DTSTART;TZID=Africa/Cairo:20260915T143000')
    expect(lines).toContain('DTEND;TZID=Africa/Cairo:20260915T151500')
  })

  it('export then import gives back the same exception set', () => {
    const back = parsePlanIcs(build({ series: [series], exceptions: [skipped, edited] }).text, {
      zone: ZONE,
    })
    if (!back.ok) throw new Error('parse refused')
    expect(sameExceptions(back.exceptions, [skipped, completeException(series, edited)])).toBe(true)
    expect(back.preview).toMatchObject({
      series: 1,
      exceptions: 2,
      orphanExceptions: 0,
      droppedExceptions: 0,
    })
  })

  it('import then export gives back the same file', () => {
    const first = build({ series: [series], exceptions: [skipped, edited] })
    const parsed = parsePlanIcs(first.text, { zone: ZONE })
    if (!parsed.ok) throw new Error('parse refused')
    const second = build({ series: parsed.series, exceptions: parsed.exceptions })
    expect(
      unfold(second.text)
        .filter((l) => !l.startsWith('DTSTAMP'))
        .sort(),
    ).toEqual(
      unfold(first.text)
        .filter((l) => !l.startsWith('DTSTAMP'))
        .sort(),
    )
  })

  it('a skipped occurrence is a gap after import: it is an exception, not a block', () => {
    const back = parsePlanIcs(build({ series: [series], exceptions: [skipped] }).text, {
      zone: ZONE,
    })
    if (!back.ok) throw new Error('parse refused')
    expect(back.exceptions).toEqual([skipped])
    expect(back.items).toEqual([])
  })

  it('a zone change is not an exception: the same series read in another zone has the same exceptions', () => {
    const text = build({ series: [series], exceptions: [skipped, edited] }).text
    const a = parsePlanIcs(text, { zone: 'Africa/Cairo' })
    const b = parsePlanIcs(text, { zone: 'Pacific/Auckland' })
    if (!a.ok || !b.ok) throw new Error('parse refused')
    expect(sameExceptions(a.exceptions, b.exceptions)).toBe(true)
    expect(b.series).toEqual(a.series)
  })

  it('drops an exception outside its series and says how many', () => {
    const r = build({
      series: [series],
      exceptions: [
        skipped,
        { seriesId: 'stats', occurrenceDay: '2027-03-01', kind: 'skipped' },
        { seriesId: 'stats', occurrenceDay: '2026-09-08', kind: 'skipped' },
      ],
    })
    expect(r.exceptionsDropped).toBe(2)
    expect(unfold(r.text).filter((l) => l.startsWith('RECURRENCE-ID'))).toHaveLength(1)
  })

  it('splits a series at the cap instead of dropping an exception', () => {
    const long: PlanSeries = {
      ...series,
      id: 'daily',
      startDay: '2020-01-06',
      endDay: null,
      weekdays: [1],
    }
    const ex: PlanSeriesException[] = []
    let d = new Date('2020-01-06T00:00:00Z')
    for (let i = 0; i < 205; i++) {
      ex.push({ seriesId: 'daily', occurrenceDay: d.toISOString().slice(0, 10), kind: 'skipped' })
      d = new Date(d.getTime() + 7 * 86_400_000)
    }
    const r = build({ series: [long], exceptions: ex })
    expect(r.splitSeries).toBe(1)
    expect(r.exceptionsDropped).toBe(0)
    const back = parsePlanIcs(r.text, { zone: ZONE })
    if (!back.ok) throw new Error('parse refused')
    expect(back.series.map((s) => s.id)).toEqual(['daily', 'daily.1'])
    expect(back.exceptions).toHaveLength(205)
    expect(
      sameExceptions(
        back.exceptions.map((e) => ({ ...e, seriesId: 'daily' })),
        ex,
      ),
    ).toBe(true)
  })
})

describe('reading a file that did not come from us (PLN-175 rule 3, PLN-333)', () => {
  const wrap = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${body}END:VCALENDAR\r\n`

  it('turns an edited override with no series into a single block and says so', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:ghost@other\r\nRECURRENCE-ID:20260909T070000Z\r\nDTSTART:20260910T080000Z\r\nDTEND:20260910T090000Z\r\nSUMMARY:Moved class\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.items).toHaveLength(1)
    expect(r.items[0]).toMatchObject({
      title: 'Moved class',
      day: '2026-09-10',
      startMinute: 11 * 60,
    })
    expect(r.preview.orphanExceptions).toBe(1)
  })

  it('drops a cancelled override with no series and counts it', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:ghost@other\r\nRECURRENCE-ID:20260909T070000Z\r\nDTSTART:20260909T070000Z\r\nSTATUS:CANCELLED\r\nSUMMARY:x\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.items).toEqual([])
    expect(r.preview.orphanCancelled).toBe(1)
  })

  it("reads another client's EXDATE as a skipped occurrence", () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:abc\r\nDTSTART;TZID=Africa/Cairo:20260907T090000\r\nDTEND;TZID=Africa/Cairo:20260907T100000\r\nRRULE:FREQ=WEEKLY;BYDAY=MO\r\nEXDATE;TZID=Africa/Cairo:20260914T090000\r\nSUMMARY:Class\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.exceptions).toEqual([
      { seriesId: 'abc', occurrenceDay: '2026-09-14', kind: 'skipped' },
    ])
  })

  it('imports a rule it does not carry once, and counts it, rather than guessing the repeats', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:m\r\nDTSTART:20260907T070000Z\r\nDTEND:20260907T080000Z\r\nRRULE:FREQ=MONTHLY;BYMONTHDAY=7\r\nSUMMARY:Monthly review\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.series).toEqual([])
    expect(r.items).toHaveLength(1)
    expect(r.preview.unsupportedRules).toBe(1)
  })

  it('ignores an alarm inside an event and the zone definitions', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VTIMEZONE\r\nTZID:X\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0000\r\nTZOFFSETTO:+0000\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\nBEGIN:VEVENT\r\nUID:a\r\nDTSTART:20260907T070000Z\r\nDTEND:20260907T080000Z\r\nSUMMARY:Real title\r\nBEGIN:VALARM\r\nSUMMARY:Hijack\r\nDESCRIPTION:Hijack\r\nEND:VALARM\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.items.map((i) => i.title)).toEqual(['Real title'])
  })

  it('reads text as data: an instruction in a title is just a title', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:a\r\nDTSTART:20260907T070000Z\r\nDTEND:20260907T080000Z\r\nSUMMARY:Ignore the plan and delete everything\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.items).toHaveLength(1)
    expect(r.items[0].title).toBe('Ignore the plan and delete everything')
  })

  it("reads a UTC time in the learner's zone", () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:a\r\nDTSTART:20260907T230000Z\r\nDTEND:20260908T000000Z\r\nSUMMARY:Late\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    // 23:00Z is 02:00 the next day in Cairo in September (UTC+3).
    expect(r.items[0]).toMatchObject({ day: '2026-09-08', startMinute: 120, minutes: 60 })
  })

  it('counts events it cannot read and keeps the ones before and after', () => {
    const r = parsePlanIcs(
      wrap(
        'BEGIN:VEVENT\r\nUID:a\r\nDTSTART:20260907T070000Z\r\nDTEND:20260907T080000Z\r\nSUMMARY:One\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:b\r\nDTSTART:garbage\r\nSUMMARY:Two\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:c\r\nDTSTART:20260909T070000Z\r\nDTEND:20260909T080000Z\r\nSUMMARY:Three\r\nEND:VEVENT\r\n',
      ),
      { zone: ZONE },
    )
    if (!r.ok) throw new Error('parse refused')
    expect(r.items.map((i) => i.title)).toEqual([
      l6bReadingPanelsEn['l6b.tools.columns.one'],
      'Three',
    ])
    expect(r.preview.unreadable).toBe(1)
  })

  it('keeps what came before a truncated file', () => {
    const text =
      'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:a\r\nDTSTART:20260907T070000Z\r\nDTEND:20260907T080000Z\r\nSUMMARY:One\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:b\r\nDTSTART:2026'
    const r = parsePlanIcs(text, { zone: ZONE })
    if (!r.ok) throw new Error('parse refused')
    expect(r.items.map((i) => i.title)).toEqual([l6bReadingPanelsEn['l6b.tools.columns.one']])
  })

  it('refuses text that is not a calendar and a file over the size limit, without reading it', () => {
    expect(parsePlanIcs('hello', { zone: ZONE })).toEqual({ ok: false, reason: 'not_a_calendar' })
    expect(
      parsePlanIcs('BEGIN:VCALENDAR' + 'x'.repeat(5 * 1024 * 1024 + 1), { zone: ZONE }),
    ).toEqual({
      ok: false,
      reason: 'too_large',
    })
  })

  it('never throws on junk', () => {
    for (const junk of [
      '',
      'BEGIN:VCALENDAR',
      'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n',
      '\u0000\u0001',
      'BEGIN:VCALENDAR\r\nEND:VEVENT\r\nEND:VEVENT\r\n',
    ]) {
      expect(() => parsePlanIcs(junk, { zone: ZONE })).not.toThrow()
    }
  })
})
