import { describe, expect, it } from 'vitest'
import {
  SAME_SESSION_WINDOW_MS,
  mergeSessionRecords,
  noDuplicateSessions,
} from '../src/focus/history/record-merge'

type Rec = Parameters<typeof mergeSessionRecords>[0][number]

const rec = (id: string, startedAt: string, minutes: number, deviceId = 'phone', extra = {}): Rec =>
  ({
    id,
    startedAt,
    endedAt: startedAt,
    focusedSeconds: minutes * 60,
    localDate: startedAt.slice(0, 10),
    deviceId,
    ...extra,
  }) as unknown as Rec

describe('one history from two devices (AMB-4003)', () => {
  it('takes a record with the same id once', () => {
    const r = rec('s1', '2026-12-01T09:00:00.000Z', 25)
    const out = mergeSessionRecords([r], [r])
    expect(out.records).toHaveLength(1)
    expect(out.records[0]!.focusedSeconds).toBe(1500)
  })

  it('never sums two copies of the same minutes', () => {
    const r = rec('s1', '2026-12-01T09:00:00.000Z', 25)
    const out = mergeSessionRecords([r], [{ ...r }])
    const total = out.records.reduce((s, x) => s + x.focusedSeconds, 0)
    expect(total).toBe(1500)
  })

  it('folds the same session started on two devices inside the window', () => {
    const a = rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')
    const b = rec('s2', '2026-12-01T09:02:00.000Z', 25, 'laptop')
    const out = mergeSessionRecords([a], [b])
    expect(out.records).toHaveLength(1)
    expect(out.folded).toEqual(['s2'])
  })

  it('keeps two sessions that start outside the window', () => {
    const a = rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')
    const b = rec('s2', '2026-12-01T09:00:00.000Z', 25, 'laptop')
    const out = mergeSessionRecords([a], [rec('s3', '2026-12-01T11:00:00.000Z', 25, 'laptop')])
    expect(out.records).toHaveLength(2)
    expect(out.folded).toEqual([])
    expect(SAME_SESSION_WINDOW_MS).toBe(5 * 60 * 1000)
    expect(b.id).toBe('s2')
  })

  it('does not fold two sessions from the same device', () => {
    const a = rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')
    const b = rec('s2', '2026-12-01T09:01:00.000Z', 25, 'phone')
    const out = mergeSessionRecords([a, b], [])
    expect(out.records).toHaveLength(2)
  })

  it('keeps the later correction when the same id disagrees', () => {
    const old = rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone', {
      correctedAt: '2026-12-02T10:00:00.000Z',
    })
    const fresh = rec('s1', '2026-12-01T09:00:00.000Z', 30, 'phone', {
      correctedAt: '2026-12-03T10:00:00.000Z',
    })
    const out = mergeSessionRecords([old], [fresh])
    expect(out.records[0]!.focusedSeconds).toBe(1800)
  })

  it('records the conflict rather than silently dropping a value', () => {
    const old = rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')
    const fresh = rec('s1', '2026-12-01T09:00:00.000Z', 30, 'phone', {
      correctedAt: '2026-12-03T10:00:00.000Z',
    })
    const out = mergeSessionRecords([old], [fresh])
    expect(out.conflicts).toEqual([
      { sessionId: 's1', field: 'focusedSeconds', kept: 1800, dropped: 1500 },
    ])
  })

  it('reports no conflict when the two copies agree', () => {
    const r = rec('s1', '2026-12-01T09:00:00.000Z', 25)
    expect(mergeSessionRecords([r], [{ ...r }]).conflicts).toEqual([])
  })

  it('orders the merged history oldest first, ties broken by id', () => {
    const out = mergeSessionRecords(
      [rec('b', '2026-12-01T11:00:00.000Z', 10, 'phone')],
      [
        rec('a', '2026-12-01T09:00:00.000Z', 10, 'laptop'),
        rec('c', '2026-12-01T13:00:00.000Z', 10, 'laptop'),
      ],
    )
    expect(out.records.map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })

  it('merging the same pair twice gives the same history', () => {
    const left = [rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')]
    const right = [rec('s2', '2026-12-01T09:01:00.000Z', 25, 'laptop')]
    const once = mergeSessionRecords(left, right)
    const twice = mergeSessionRecords(once.records, right)
    expect(twice.records.map((r) => r.id)).toEqual(once.records.map((r) => r.id))
  })

  it('an empty side changes nothing', () => {
    const left = [rec('s1', '2026-12-01T09:00:00.000Z', 25)]
    expect(mergeSessionRecords(left, []).records.map((r) => r.id)).toEqual(['s1'])
    expect(mergeSessionRecords([], left).records.map((r) => r.id)).toEqual(['s1'])
  })

  it('the merged list carries no duplicate session', () => {
    const out = mergeSessionRecords(
      [rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone')],
      [rec('s2', '2026-12-01T09:03:00.000Z', 25, 'laptop')],
    )
    expect(noDuplicateSessions(out.records)).toBe(true)
    expect(
      noDuplicateSessions([
        rec('s1', '2026-12-01T09:00:00.000Z', 25, 'phone'),
        rec('s2', '2026-12-01T09:01:00.000Z', 25, 'laptop'),
      ]),
    ).toBe(false)
  })
})
