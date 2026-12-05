import { describe, expect, it } from 'vitest'
import {
  MAX_EXCEPTIONS_PER_SERIES,
  applyRuleEdit,
  exportKind,
  previewImport,
  sameExceptionSet,
  shiftZone,
  storedBlock,
  zoneChangeCreatesException,
  zoneForSession,
  type PlanBlock,
  type SeriesException,
} from '../src/study-plan-rules/calendar-rules'

const H = 3_600_000
const series = [
  { id: 's1', start: 1000, end: 9000 },
  { id: 's2', start: 0, end: null },
]

describe('recurrence exceptions (PLN-175)', () => {
  it('attaches exceptions to their series and counts the dropped ones', () => {
    const ex: SeriesException[] = [
      { seriesId: 's1', occurrence: 2000, kind: 'edited' },
      { seriesId: 's1', occurrence: 500, kind: 'cancelled' },
      { seriesId: 's1', occurrence: 9500, kind: 'cancelled' },
      { seriesId: 's2', occurrence: 12345, kind: 'cancelled' },
    ]
    const p = previewImport(series, ex)
    expect(p.attached.map((e) => e.occurrence)).toEqual([2000, 12345])
    expect(p.dropped).toBe(2)
  })

  it('turns an orphan exception into a single block and says so', () => {
    const p = previewImport(series, [{ seriesId: 'gone', occurrence: 5, kind: 'edited' }])
    expect(p.asSingleBlocks).toHaveLength(1)
    expect(p.attached).toEqual([])
  })

  it('asks for a split above 200 exceptions instead of dropping one', () => {
    const ex = Array.from({ length: MAX_EXCEPTIONS_PER_SERIES + 1 }, (_, i) => ({
      seriesId: 's2',
      occurrence: 10 + i,
      kind: 'cancelled' as const,
    }))
    const p = previewImport(series, ex)
    expect(p.needsSplit).toEqual(['s2'])
    expect(p.attached).toHaveLength(201)
  })

  it('exports skipped occurrences as cancelled and edited ones as exceptions', () => {
    expect(exportKind('skipped')).toBe('cancelled')
    expect(exportKind('edited')).toBe('edited')
  })

  it('compares exception sets regardless of order', () => {
    const a: SeriesException[] = [
      { seriesId: 's1', occurrence: 1, kind: 'edited' },
      { seriesId: 's1', occurrence: 2, kind: 'cancelled' },
    ]
    expect(sameExceptionSet(a, [...a].reverse())).toBe(true)
    expect(sameExceptionSet(a, [a[0]!])).toBe(false)
    expect(sameExceptionSet(a, [a[0]!, { ...a[1]!, kind: 'edited' }])).toBe(false)
  })

  it('keeps exceptions on keep and clears them on drop or reset', () => {
    const a: SeriesException[] = [{ seriesId: 's1', occurrence: 1, kind: 'edited' }]
    expect(applyRuleEdit(a, 'keep')).toEqual(a)
    expect(applyRuleEdit(a, 'drop')).toEqual([])
    expect(applyRuleEdit(a, 'reset')).toEqual([])
  })

  it('never makes a zone change an exception', () => {
    expect(zoneChangeCreatesException()).toBe(false)
  })
})

describe('time zone shift (PLN-176)', () => {
  // Cairo (UTC+2) to London (UTC+0) in winter. Local 09:00 Cairo is 07:00 UTC.
  const study: PlanBlock = {
    id: 'study',
    kind: 'wall-clock',
    at: 7 * H + 24 * H,
    localMinutes: 540,
    madeInZone: 'Africa/Cairo',
  }
  const exam: PlanBlock = {
    id: 'exam',
    kind: 'fixed',
    at: 8 * H + 48 * H,
    localMinutes: 600,
    madeInZone: 'Africa/Cairo',
  }
  const past: PlanBlock = {
    id: 'past',
    kind: 'wall-clock',
    at: 5 * H,
    localMinutes: 420,
    madeInZone: 'Africa/Cairo',
  }
  const base = {
    oldOffsetMin: 120,
    newOffsetMin: 0,
    nowMs: 10 * H,
    waking: { startMin: 360, endMin: 1380 },
  }

  it('keeps the local hour of wall-clock blocks and moves their absolute time', () => {
    const r = shiftZone({ ...base, blocks: [study] })
    expect(r.blocks[0]!.at).toBe(study.at + 2 * H)
    expect(r.flaggedOutsideWaking).toEqual([])
  })

  it('keeps fixed items on their absolute time and announces the new local hour once', () => {
    const r = shiftZone({ ...base, blocks: [exam, study] })
    expect(r.blocks.find((b) => b.id === 'exam')!.at).toBe(exam.at)
    expect(r.announcement).toEqual({
      fixedItemId: 'exam',
      oldLocalMinutes: 600,
      newLocalMinutes: 480,
    })
  })

  it('leaves past and running blocks alone', () => {
    const running = { ...study, id: 'run', running: true }
    const r = shiftZone({ ...base, blocks: [past, running] })
    expect(r.blocks.map((b) => b.at)).toEqual([past.at, running.at])
  })

  it('flags a block that lands outside waking hours and does not move it elsewhere', () => {
    const late: PlanBlock = {
      id: 'late',
      kind: 'wall-clock',
      at: 30 * H,
      localMinutes: 1380,
      madeInZone: 'Africa/Cairo',
    }
    const r = shiftZone({ ...base, newOffsetMin: 480, blocks: [late] })
    expect(r.flaggedOutsideWaking).toEqual(['late'])
    expect(r.blocks[0]!.at).toBe(late.at + (120 - 480) * 60_000)
  })

  it('has no announcement without a fixed item ahead', () => {
    expect(shiftZone({ ...base, blocks: [study] }).announcement).toBeNull()
  })

  it('reads the zone once per session and stores absolute times', () => {
    expect(zoneForSession('Africa/Cairo', 'Europe/London')).toBe('Africa/Cairo')
    expect(storedBlock(study)).toEqual({ at: study.at, zone: 'Africa/Cairo' })
  })
})
