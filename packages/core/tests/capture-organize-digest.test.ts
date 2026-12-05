/** Capture digests and stale detection (spec 17.55 and 17.53). */
import { describe, expect, it } from 'vitest'
import {
  UNFILED_LABEL,
  buildDigest,
  compareWeeks,
  dailyDigest,
  digestToMarkdown,
  findStale,
  foldCaptureText,
  captureLocalDay,
  normalizeStaleDays,
  planArchiveStale,
  capturePreviewOf,
  searchDigest,
  unreadOrUnfiled,
  captureWeekStartOf,
  weeklyDigest,
  type DigestCapture,
} from '../src/capture/organize-digest'

const mk = (id: number, createdAt: string, over: Partial<DigestCapture> = {}): DigestCapture => ({
  id,
  text: `capture ${id}`,
  createdAt,
  course: null,
  tags: [],
  source: 'composer',
  state: 'new',
  seen: false,
  filed: false,
  ...over,
})

describe('captureLocalDay and captureWeekStartOf', () => {
  it('cuts the day by the reader clock', () => {
    // 22:30 UTC is already the next day in Cairo (+120).
    expect(captureLocalDay('2026-12-02T22:30:00Z', 120)).toBe('2026-12-03')
    expect(captureLocalDay('2026-12-02T22:30:00Z', 0)).toBe('2026-12-02')
    expect(captureLocalDay('2026-12-02T01:00:00Z', -300)).toBe('2026-12-01')
    expect(captureLocalDay('garbage', 0)).toBe('')
  })
  it('finds the week start for Sunday, Monday and Saturday weeks', () => {
    // 2026-12-02 is a Wednesday.
    expect(captureWeekStartOf('2026-12-02', 0)).toBe('2026-11-29')
    expect(captureWeekStartOf('2026-12-02', 1)).toBe('2026-11-30')
    expect(captureWeekStartOf('2026-12-02', 6)).toBe('2026-11-28')
    expect(captureWeekStartOf('2026-11-29', 0)).toBe('2026-11-29')
  })
})

describe('buildDigest (DGS-001, DGS-004)', () => {
  const caps = [
    mk(1, '2026-12-02T08:00:00Z', { course: 'Bio', tags: ['cells', 'Exam'], source: 'extension' }),
    mk(2, '2026-12-02T09:00:00Z', { course: 'Bio', tags: ['exam'], source: 'voice' }),
    mk(3, '2026-12-02T10:00:00Z', { course: 'Chem', source: 'extension' }),
    mk(4, '2026-12-02T11:00:00Z'),
    mk(5, '2026-12-02T12:00:00Z', { state: 'discarded', course: 'Bio' }),
    mk(6, '2026-12-03T08:00:00Z', { course: 'Bio' }),
  ]
  it('groups by course, biggest first with unfiled last, and drops discarded ones', () => {
    const d = dailyDigest(caps, '2026-12-02')
    expect(d.total).toBe(4)
    expect(d.groups.map((g) => [g.course, g.count])).toEqual([
      ['Bio', 2],
      ['Chem', 1],
      [UNFILED_LABEL, 1],
    ])
  })
  it('counts sources and top tags case-insensitively, a capture once per tag', () => {
    const d = dailyDigest(caps, '2026-12-02')
    expect(d.bySource).toEqual([
      { source: 'extension', count: 2 },
      { source: 'composer', count: 1 },
      { source: 'voice', count: 1 },
    ])
    expect(d.topTags).toEqual([
      { tag: 'Exam', count: 2 },
      { tag: 'cells', count: 1 },
    ])
  })
  it('is empty and quiet when nothing falls in the day', () => {
    const d = dailyDigest(caps, '2026-11-01')
    expect(d.empty).toBe(true)
    expect(d.groups).toEqual([])
  })
  it('honours the timezone offset when picking the day', () => {
    const late = [mk(1, '2026-12-02T22:30:00Z')]
    expect(dailyDigest(late, '2026-12-03', 120).total).toBe(1)
    expect(dailyDigest(late, '2026-12-02', 120).total).toBe(0)
  })
  it('limits top tags to five', () => {
    const many = [mk(1, '2026-12-02T08:00:00Z', { tags: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })]
    expect(buildDigest(many, '2026-12-02', '2026-12-02').topTags).toHaveLength(5)
  })
})

describe('weeklyDigest and compareWeeks (DGS-002, DGS-004)', () => {
  const caps = [
    mk(1, '2026-11-30T08:00:00Z'),
    mk(2, '2026-12-04T08:00:00Z'),
    mk(3, '2026-12-06T08:00:00Z'),
    mk(4, '2026-11-24T08:00:00Z', { source: 'voice' }),
  ]
  it('covers seven days from the week start', () => {
    const w = weeklyDigest(caps, '2026-12-02', 0, 1)
    expect([w.from, w.to]).toEqual(['2026-11-30', '2026-12-06'])
    expect(w.total).toBe(3)
  })
  it('compares this week with last, overall and per source, with a plain delta', () => {
    expect(compareWeeks(caps, '2026-12-02', 0, 1)).toEqual({ thisWeek: 3, lastWeek: 1, delta: 2 })
    expect(compareWeeks(caps, '2026-12-02', 0, 1, 'voice')).toEqual({
      thisWeek: 0,
      lastWeek: 1,
      delta: -1,
    })
  })
})

describe('unreadOrUnfiled (DGS-003)', () => {
  const caps = [
    mk(1, '2026-12-01T00:00:00Z', { seen: true, filed: false }),
    mk(2, '2026-12-02T00:00:00Z', { seen: false, filed: true }),
    mk(3, '2026-12-03T00:00:00Z', { seen: false, filed: false }),
    mk(4, '2026-12-04T00:00:00Z', { seen: true, filed: true }),
    mk(5, '2026-12-05T00:00:00Z', { state: 'accepted' }),
  ]
  it('filters by unread, unfiled, both and either, oldest first', () => {
    expect(unreadOrUnfiled(caps, 'unread').map((c) => c.id)).toEqual([2, 3])
    expect(unreadOrUnfiled(caps, 'unfiled').map((c) => c.id)).toEqual([1, 3])
    expect(unreadOrUnfiled(caps, 'both').map((c) => c.id)).toEqual([3])
    expect(unreadOrUnfiled(caps).map((c) => c.id)).toEqual([1, 2, 3])
  })
})

describe('searchDigest (DGS-008)', () => {
  const caps = [
    mk(1, '2026-12-02T08:00:00Z', { text: 'مَدْرَسَة الأحياء', tags: ['bio'] }),
    mk(2, '2026-12-02T09:00:00Z', { text: 'Cell biology notes', tags: ['Bio', 'exam'] }),
    mk(3, '2026-12-09T09:00:00Z', { text: 'Cell outside the period' }),
  ]
  const digest = dailyDigest(caps, '2026-12-02')
  it('folds Arabic diacritics and alef variants', () => {
    expect(foldCaptureText('أَحياء')).toBe(foldCaptureText('احياء'))
    expect(searchDigest(caps, digest, 'مدرسه').count).toBe(1)
  })
  it('needs every word, applies the tag filter and stays inside the period', () => {
    expect(searchDigest(caps, digest, 'cell notes').matches.map((c) => c.id)).toEqual([2])
    expect(searchDigest(caps, digest, 'cell', 'EXAM').count).toBe(1)
    expect(searchDigest(caps, digest, 'cell', 'nope').count).toBe(0)
    expect(searchDigest(caps, digest, 'outside').count).toBe(0)
  })
})

describe('digestToMarkdown (DGS-005, DGS-007)', () => {
  it('writes a heading per group with counts, then sources and tags', () => {
    const d = dailyDigest(
      [mk(1, '2026-12-02T08:00:00Z', { course: 'Bio', tags: ['x'], text: 'hello\n\nworld' })],
      '2026-12-02',
    )
    const md = digestToMarkdown(d)
    expect(md).toContain('# Capture digest, 2026-12-02')
    expect(md).toContain('1 capture.')
    expect(md).toContain('## Bio (1)\n\n- hello world')
    expect(md).toContain('## Sources\n\n- Composer: 1')
    expect(md).toContain('## Top tags\n\n- x: 1')
    expect(md).not.toContain('|')
  })
  it('says so when empty and uses a range title for a week', () => {
    expect(digestToMarkdown(dailyDigest([], '2026-12-02'))).toContain('No captures in this period.')
    expect(digestToMarkdown(weeklyDigest([], '2026-12-02'))).toContain('2026-11-29 to 2026-12-05')
  })
  it('shortens long previews', () => {
    expect(capturePreviewOf('x'.repeat(100)).length).toBe(80)
    expect(capturePreviewOf('   ')).toBe('')
  })
})

describe('stale detection (RNW-001, RNW-003)', () => {
  const now = new Date('2026-12-20T12:00:00Z')
  const caps = [
    mk(1, '2026-11-01T00:00:00Z'),
    mk(2, '2026-12-10T00:00:00Z'),
    mk(3, '2026-11-20T00:00:00Z', { state: 'accepted' }),
    mk(4, '2026-11-10T00:00:00Z', { state: 'deferred' }),
    mk(5, '2026-11-05T00:00:00Z', { state: 'deferred' }),
  ]
  const withDefer = caps.map((c) =>
    c.id === 4
      ? { ...c, deferredUntil: '2026-12-25T00:00:00Z' }
      : c.id === 5
        ? { ...c, deferredUntil: '2026-12-01T00:00:00Z' }
        : c,
  )
  it('marks inbox items past the threshold, oldest first, and skips accepted and still-deferred ones', () => {
    expect(findStale(withDefer, now).map((s) => [s.id, s.ageDays])).toEqual([
      [1, 49],
      [5, 45],
    ])
    expect(findStale(withDefer, now, 100)).toEqual([])
  })
  it('validates the threshold setting', () => {
    expect(normalizeStaleDays(14)).toEqual({ ok: true, days: 14 })
    expect(normalizeStaleDays(2)).toEqual({ ok: false, error: 'bad-threshold' })
    expect(normalizeStaleDays(400)).toEqual({ ok: false, error: 'bad-threshold' })
    expect(normalizeStaleDays(7.5)).toEqual({ ok: false, error: 'bad-threshold' })
    expect(normalizeStaleDays(Number.NaN)).toEqual({ ok: false, error: 'bad-threshold' })
  })
  it('plans an archive as ids only, never a delete', () => {
    const plan = planArchiveStale(withDefer, now, 30)
    expect(plan).toEqual({ ids: [1, 5], count: 2, oldestDays: 49 })
    expect(planArchiveStale([], now)).toEqual({ ids: [], count: 0, oldestDays: 0 })
  })
})
