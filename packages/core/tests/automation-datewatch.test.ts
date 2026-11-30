import { describe, expect, it } from 'vitest'
import {
  DATE_CATCHUP_MS,
  assertValidTrigger,
  dayOf,
  dueDateFires,
  fireInstant,
  fireKey,
  upcomingDateFires,
  validateRule,
} from '../src/automations'

const T = { offsetDays: 3, direction: 'before', hour: 9 } as const
const CAIRO = 'Africa/Cairo'
const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString())

describe('fireInstant (ADT-001 rules 1, 6)', () => {
  it('is 3 days before at 09:00 in the form zone (Cairo is UTC+2 in winter)', () => {
    expect(iso(fireInstant('2026-12-10', T, CAIRO))).toBe('2026-12-07T07:00:00.000Z')
  })
  it('crosses month and year ends', () => {
    expect(iso(fireInstant('2027-01-02', T, 'UTC'))).toBe('2026-12-30T09:00:00.000Z')
    expect(iso(fireInstant('2026-12-30', { ...T, direction: 'after' }, 'UTC'))).toBe(
      '2027-01-02T09:00:00.000Z',
    )
  })
  it('offset zero is the day itself', () => {
    expect(iso(fireInstant('2026-06-01', { ...T, offsetDays: 0 }, 'UTC'))).toBe(
      '2026-06-01T09:00:00.000Z',
    )
  })
  it('follows the zone, not the server', () => {
    expect(fireInstant('2026-12-10', T, 'America/New_York')).not.toBe(
      fireInstant('2026-12-10', T, CAIRO),
    )
  })
  it('reads only a real leading day', () => {
    expect(dayOf('2026-02-31')).toBeNull()
    expect(dayOf('soon')).toBeNull()
    expect(dayOf(42)).toBeNull()
    expect(dayOf('2026-03-05T10:00:00Z')).toBe('2026-03-05')
  })
})

describe('dueDateFires (ADT-001 rules 2 to 5)', () => {
  const base = {
    trigger: T,
    zone: 'UTC',
    watchingSince: Date.parse('2026-12-01T00:00:00Z'),
    fired: new Set<string>(),
  }
  // Fire instant for 2026-12-10 is 2026-12-07T09:00Z.
  const rows = [
    { id: 'inside', value: '2026-12-10' },
    { id: 'later', value: '2026-12-20' },
    { id: 'past', value: '2026-11-20' },
    { id: 'bad', value: 'whenever' },
  ]
  it('fires exactly the inside row once, not future, past or unreadable rows', () => {
    const now = Date.parse('2026-12-07T09:30:00Z')
    const due = dueDateFires({ ...base, rows, now })
    expect(due.map((d) => d.rowId)).toEqual(['inside'])
    // A rescan after recording the fire fires nothing.
    const again = dueDateFires({ ...base, rows, now, fired: new Set([due[0]!.key]) })
    expect(again).toEqual([])
  })
  it('re-arms forward on an edit and never re-fires the old date', () => {
    const fired = new Set([fireKey('inside', '2026-12-10')])
    // Edited to a later date: a new key, so it fires when ITS moment comes.
    const edited = [{ id: 'inside', value: '2026-12-12' }]
    expect(
      dueDateFires({ ...base, rows: edited, fired, now: Date.parse('2026-12-08T10:00:00Z') }),
    ).toEqual([])
    expect(
      dueDateFires({ ...base, rows: edited, fired, now: Date.parse('2026-12-09T09:30:00Z') }).map(
        (d) => d.rowId,
      ),
    ).toEqual(['inside'])
    // Edited back to the already-fired date: same key, nothing fires.
    expect(
      dueDateFires({
        ...base,
        rows: [{ id: 'inside', value: '2026-12-10' }],
        fired,
        now: Date.parse('2026-12-07T10:00:00Z'),
      }),
    ).toEqual([])
  })
  it('never fires for the past when the rule is created late (rule 5)', () => {
    const now = Date.parse('2026-12-07T09:30:00Z')
    expect(
      dueDateFires({ ...base, rows, now, watchingSince: Date.parse('2026-12-07T09:10:00Z') }),
    ).toEqual([])
  })
  it('never fires late past the catch-up window', () => {
    const at = Date.parse('2026-12-07T09:00:00Z')
    expect(dueDateFires({ ...base, rows, now: at + DATE_CATCHUP_MS + 1 })).toEqual([])
    expect(dueDateFires({ ...base, rows, now: at + DATE_CATCHUP_MS }).map((d) => d.rowId)).toEqual([
      'inside',
    ])
  })
  it('a deleted response is simply absent', () => {
    expect(dueDateFires({ ...base, rows: [], now: Date.parse('2026-12-07T09:30:00Z') })).toEqual([])
  })
})

describe('upcomingDateFires (ADT-002)', () => {
  it('lists the next pending fires soonest first, skipping fired and past ones, up to the limit', () => {
    const rows = Array.from({ length: 15 }, (_, i) => ({
      id: `r${i}`,
      value: `2027-02-${String(i + 10).padStart(2, '0')}`,
    }))
    const up = upcomingDateFires({
      trigger: T,
      zone: 'UTC',
      rows,
      fired: new Set([fireKey('r0', '2027-02-10')]),
      watchingSince: 0,
      now: Date.parse('2027-01-01T00:00:00Z'),
    })
    expect(up).toHaveLength(10)
    expect(up[0]!.rowId).toBe('r1')
    expect(up.map((u) => u.at)).toEqual([...up.map((u) => u.at)].sort((a, b) => a - b))
  })
})

describe('trigger validation', () => {
  const ok = {
    type: 'date_field',
    formId: 'f',
    field: 'when',
    offsetDays: 3,
    direction: 'before',
    hour: 9,
  } as const
  it('accepts a good trigger and refuses bad offsets, hours, directions and missing names', () => {
    expect(() => assertValidTrigger(ok as never)).not.toThrow()
    for (const bad of [
      { offsetDays: 366 },
      { offsetDays: -1 },
      { offsetDays: 1.5 },
      { hour: 24 },
      { direction: 'sideways' },
      { field: '' },
      { formId: '' },
    ]) {
      expect(() => assertValidTrigger({ ...ok, ...bad } as never)).toThrow(
        /date|offset|hour|direction/i,
      )
    }
  })
  it('is a known trigger type in a rule draft', () => {
    const d = validateRule({
      name: 'Remind',
      trigger: ok,
      actions: [{ type: 'send_notification', params: { title: 'x' } }],
    })
    expect(d.trigger.type).toBe('date_field')
  })
})
