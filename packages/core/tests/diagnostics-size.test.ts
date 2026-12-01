import { describe, expect, it } from 'vitest'

import {
  SIZE_FAMILIES,
  UNAVAILABLE,
  UNBOUNDED_TABLES,
  displayFigure,
  familiesSumTo,
  familyTotals,
  growthStatement,
  pageReport,
  planVacuum,
  type TableSize,
} from '../src/diagnostics/size'

const TABLES: readonly TableSize[] = [
  { table: 'revlog', family: 'append-only-events', bytes: 4000, rows: 900 },
  { table: 'xp_events', family: 'append-only-events', bytes: 1000, rows: 200 },
  { table: 'cards', family: 'cards-and-notes', bytes: 3000, rows: 120 },
  { table: 'notes', family: 'cards-and-notes', rows: 40 },
  { table: 'fts_search', family: 'full-text', bytes: 2000, rows: 160 },
  { table: 'guild_members', family: 'social-and-groups', bytes: 1000, rows: 12 },
]

describe('REL-2101 where the space goes', () => {
  it('names the families and sums each one', () => {
    const totals = familyTotals(TABLES)
    expect(totals.map((total) => total.family)).toEqual([...SIZE_FAMILIES])
    const appendOnly = totals.find((total) => total.family === 'append-only-events')!
    expect(appendOnly.bytes).toBe(5000)
    expect(appendOnly.rows).toBe(1100)
  })

  it('keeps the append-only events and the full-text table as their own families', () => {
    expect(UNBOUNDED_TABLES).toEqual(['revlog', 'xp_events', 'elo_events'])
    const totals = familyTotals(TABLES)
    expect(totals.find((total) => total.family === 'append-only-events')!.measured).toBe(true)
    expect(totals.find((total) => total.family === 'full-text')!.measured).toBe(true)
  })

  it('labels a count as a count and never guesses bytes', () => {
    const totals = familyTotals([{ table: 'notes', family: 'cards-and-notes', rows: 40 }])
    const line = displayFigure(totals.find((total) => total.family === 'cards-and-notes')!)
    expect(line).toContain('rows (count)')
    expect(line).not.toContain('bytes')
  })

  it('reads an unavailable figure as unavailable', () => {
    const totals = familyTotals([{ table: 'nothing', family: 'rest' }])
    expect(displayFigure(totals.find((total) => total.family === 'rest')!)).toBe(UNAVAILABLE)
  })

  it('checks the families against the reported total inside a tolerance', () => {
    const totals = familyTotals(TABLES)
    const sum = totals.reduce((total, entry) => total + (entry.bytes ?? 0), 0)
    expect(familiesSumTo(totals, sum)).toBe(true)
    expect(familiesSumTo(totals, sum * 2)).toBe(false)
    expect(familiesSumTo([{ family: 'rest', bytes: null, rows: 1, measured: false }], 10)).toBe(
      false,
    )
  })
})

describe('REL-2102 what grows without bound', () => {
  it('states a growth rate only when it was measured', () => {
    expect(growthStatement(null)).toContain('No measurement')
    expect(growthStatement(120)).toContain('120 rows per active day')
  })
})

describe('REL-2104 space that is freed', () => {
  it('shows free pages so a file that did not shrink is visible', () => {
    const report = pageReport({ pageSize: 4096, pageCount: 1000, freePages: 250 })
    expect(report.fileBytes).toBe(4_096_000)
    expect(report.freeBytes).toBe(1_024_000)
    expect(report.grewAndShrank).toBe(true)
  })

  it('allows a vacuum only when it has the space it needs', () => {
    const allowed = planVacuum({
      fileBytes: 1000,
      freeBytes: 100,
      availableBytes: 1000,
      writeInProgress: false,
    })
    expect(allowed).toMatchObject({ allowed: true, needsBytes: 1000 })

    const noSpace = planVacuum({
      fileBytes: 1000,
      freeBytes: 100,
      availableBytes: 999,
      writeInProgress: false,
    })
    expect(noSpace.refusal).toBe('needs-more-free-space')

    const busy = planVacuum({
      fileBytes: 1000,
      freeBytes: 100,
      availableBytes: 10_000,
      writeInProgress: true,
    })
    expect(busy.refusal).toBe('write-in-progress')
  })
})
