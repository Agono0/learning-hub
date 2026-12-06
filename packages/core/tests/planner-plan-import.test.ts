/**
 * Reading a plan file into plan items (spec 19.8 PLN-171): what lands, what is left alone, and what
 * is refused because the slot is taken. The file is data; nothing here follows anything in it.
 */
import { describe, expect, it } from 'vitest'
import { buildPlanIcs, type PlanIcsItem } from '../src/planner/ics'
import { planImportFromIcs, type PlanImportExisting } from '../src/planner/plan-import'

const NOW = new Date('2026-12-05T10:00:00Z')
const ZONE = 'Africa/Cairo'

const block = (over: Partial<PlanIcsItem> = {}): PlanIcsItem => ({
  id: 'b1',
  kind: 'block',
  title: 'Statistics, chapter 3',
  day: '2026-12-07',
  startMinute: 540,
  minutes: 60,
  ...over,
})

const file = (items: PlanIcsItem[]) => {
  const built = buildPlanIcs({ items, zone: ZONE, now: NOW })
  if (!built.ok) throw new Error(`build failed: ${built.reason}`)
  return built.text
}

const ok = (r: ReturnType<typeof planImportFromIcs>) => {
  if (!r.ok) throw new Error(`expected ok, got ${r.reason}`)
  return r
}

describe('planImportFromIcs', () => {
  it('adds every timed block in a file, with its day, start and length', () => {
    const r = ok(
      planImportFromIcs(file([block(), block({ id: 'b2', day: '2026-12-08', startMinute: 600 })]), {
        zone: ZONE,
      }),
    )
    expect(r.counts).toEqual({ add: 2, update: 0, skip: 0, refuse: 0 })
    expect(r.entries.map((e) => [e.day, e.startMinute, e.minutes])).toEqual([
      ['2026-12-07', 540, 60],
      ['2026-12-08', 600, 60],
    ])
    expect(r.from).toBe('2026-12-07')
    expect(r.to).toBe('2026-12-08')
  })

  it('is a no-op the second time: the same file against what the first import left', () => {
    const items = [block(), block({ id: 'b2', day: '2026-12-09', startMinute: 780 })]
    const first = ok(planImportFromIcs(file(items), { zone: ZONE }))
    const existing: PlanImportExisting[] = first.entries.map((e) => ({
      uid: e.uid,
      day: e.day,
      startMinute: e.startMinute,
      minutes: e.minutes,
      title: e.title,
    }))
    const second = ok(planImportFromIcs(file(items), { zone: ZONE, existing }))
    expect(second.counts).toEqual({ add: 0, update: 0, skip: 2, refuse: 0 })
    expect(second.entries.every((e) => e.reason === 'unchanged')).toBe(true)
  })

  it('updates the item it came from when the file moved it, instead of adding a second one', () => {
    const first = ok(planImportFromIcs(file([block()]), { zone: ZONE }))
    const existing: PlanImportExisting[] = first.entries.map((e) => ({
      uid: e.uid,
      day: e.day,
      startMinute: e.startMinute,
      minutes: e.minutes,
      title: e.title,
    }))
    const moved = ok(
      planImportFromIcs(file([block({ day: '2026-12-10', startMinute: 660 })]), {
        zone: ZONE,
        existing,
      }),
    )
    expect(moved.counts).toEqual({ add: 0, update: 1, skip: 0, refuse: 0 })
    expect(moved.entries[0]).toMatchObject({
      day: '2026-12-10',
      startMinute: 660,
      action: 'update',
    })
  })

  it('refuses an item whose slot is already taken by something else, and says how many', () => {
    const existing: PlanImportExisting[] = [
      { uid: null, day: '2026-12-07', startMinute: 540, minutes: 60, title: 'Something I typed' },
    ]
    const r = ok(planImportFromIcs(file([block()]), { zone: ZONE, existing }))
    expect(r.counts).toEqual({ add: 0, update: 0, skip: 0, refuse: 1 })
    expect(r.entries[0]).toMatchObject({ action: 'refuse', reason: 'overlap' })
    expect(r.skipped.overlap).toBe(1)
  })

  it('still adds an item on a taken day at a different time', () => {
    const existing: PlanImportExisting[] = [
      { uid: null, day: '2026-12-07', startMinute: 540, minutes: 60, title: 'Something I typed' },
    ]
    const r = ok(planImportFromIcs(file([block({ startMinute: 720 })]), { zone: ZONE, existing }))
    expect(r.counts.add).toBe(1)
  })

  it('refuses an all-day item as no-time, because a study block has a time', () => {
    // The export never writes an untimed item, so this is a file from somewhere else: an all-day event.
    const allDay = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Other//Calendar//EN',
      'BEGIN:VEVENT',
      'UID:other-all-day-1@example.test',
      'DTSTART;VALUE=DATE:20261207',
      'SUMMARY:Holiday',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n')
    const r = ok(planImportFromIcs(allDay, { zone: ZONE }))
    expect(r.counts.refuse).toBe(1)
    expect(r.entries[0]).toMatchObject({ action: 'refuse', reason: 'no-time' })
    expect(r.skipped.noTime).toBe(1)
  })

  it('refuses a file that is not a calendar, and one past the cap, without half-applying either', () => {
    expect(planImportFromIcs('this is not a calendar', { zone: ZONE })).toEqual({
      ok: false,
      reason: 'not_a_calendar',
    })
    const many = Array.from({ length: 30 }, (_, i) =>
      block({
        id: `b${i}`,
        day: `2027-01-${String((i % 28) + 1).padStart(2, '0')}`,
        startMinute: 540,
      }),
    )
    const over = planImportFromIcs(file(many), { zone: ZONE, cap: 10 })
    expect(over).toEqual({ ok: false, reason: 'over_cap', total: 30, cap: 10 })
  })

  it('reads a title with a comma and Arabic text as text, never as structure', () => {
    const r = ok(
      planImportFromIcs(file([block({ title: 'مراجعة الإحصاء, part B; chapter 3' })]), {
        zone: ZONE,
      }),
    )
    expect(r.entries[0].title).toBe('مراجعة الإحصاء, part B; chapter 3')
    expect(r.counts.add).toBe(1)
  })
})
