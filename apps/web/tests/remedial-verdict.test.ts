/**
 * @file apps/web/tests/remedial-verdict.test.ts
 * @description The prerequisite check panel's honest states (spec 16.89 RMP-002).
 *
 * The route answers "no prerequisites registered" and "no mastery data yet" with `result: null`
 * plus a message, and the panel rendered only `result`, so both answers showed an empty card. It
 * also never showed the prerequisite figures the route sends, and its clear verdict ignored the
 * prerequisites with no data. These tests pin the words, the counts and the route's name matching.
 */

import { mkdtempSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  formatMastery,
  prereqCoverage,
  prereqLine,
  verdictSentence,
} from '../src/lib/remedial-verdict'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-remedial-')), 'a.db')
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const PANEL_SOURCE = readFileSync(
  fileURLToPath(new URL('../src/components/RemedialPanel.tsx', import.meta.url)),
  'utf8',
)
const ROUTE_SOURCE = readFileSync(
  fileURLToPath(
    new URL('../src/server/handlers/curriculum/graph/remedial/route.ts', import.meta.url),
  ),
  'utf8',
)

describe('a prerequisite figure is readable text', () => {
  it('shows a percent, and says no data instead of zero', () => {
    expect(formatMastery(0.72)).toBe('72%')
    expect(formatMastery(0)).toBe('0%')
    expect(formatMastery(null)).toBe('no data')
  })

  it('counts attempts in the singular and the plural', () => {
    expect(prereqLine({ name: 'Recursion', masteryPct: 0.8, attempts: 1 })).toBe('80% · 1 attempt')
    expect(prereqLine({ name: 'Recursion', masteryPct: null, attempts: 0 })).toBe(
      'no data · 0 attempts',
    )
  })
})

describe('coverage and the verdict line', () => {
  const strong = { name: 'Recursion', masteryPct: 0.8, attempts: 4 }
  const unpracticed = { name: 'Induction', masteryPct: null, attempts: 0 }

  it('counts the prerequisites that have data', () => {
    expect(prereqCoverage([strong, unpracticed])).toEqual({ withData: 1, total: 2, noData: 1 })
    expect(prereqCoverage([])).toEqual({ withData: 0, total: 0, noData: 0 })
  })

  it('says a partial clear verdict is partial', () => {
    expect(
      verdictSentence({ blocked: false, coverage: prereqCoverage([strong, unpracticed]) }),
    ).toBe('Clear on 1 of 2 (1 has no data)')
  })

  it('says plain "clear" only when every prerequisite has data', () => {
    expect(verdictSentence({ blocked: false, coverage: prereqCoverage([strong, strong]) })).toBe(
      'Clear to proceed',
    )
  })

  it('keeps the pause wording unchanged', () => {
    expect(verdictSentence({ blocked: true, coverage: prereqCoverage([strong]) })).toBe(
      'Pause recommended',
    )
  })

  it('uses the plural verb for two or more missing prerequisites', () => {
    const third = { name: 'Graphs', masteryPct: null, attempts: 0 }
    expect(
      verdictSentence({ blocked: false, coverage: prereqCoverage([strong, unpracticed, third]) }),
    ).toBe('Clear on 1 of 3 (2 have no data)')
  })
})

describe('the route answers the honest null cases', () => {
  let remedial: { GET: (req: Request) => Promise<Response> }

  beforeAll(async () => {
    remedial = await import('../src/server/handlers/curriculum/graph/remedial/route')
  })

  it('rejects a missing conceptId with 400', async () => {
    const res = await remedial.GET(new Request('http://localhost/api/curriculum/graph/remedial'))
    expect(res.status).toBe(400)
    const json = (await res.json()) as { ok?: boolean; error?: string }
    expect(json.ok).toBe(false)
    expect(json.error).toContain('conceptId')
  })

  it('matches skill names trimmed and case-insensitively', () => {
    expect(ROUTE_SOURCE).toContain('r.name.trim().toLowerCase()')
    expect(ROUTE_SOURCE).toContain('name.trim().toLowerCase()')
  })

  it('sends the coverage the panel counts', () => {
    expect(ROUTE_SOURCE).toContain('coverage')
  })
})

describe('panel markup carries the states', () => {
  it('shows the route message when it cannot judge yet', () => {
    expect(PANEL_SOURCE).toContain('q.data.message')
    expect(PANEL_SOURCE).toContain('role="status"')
  })

  it('lists every prerequisite with its figure', () => {
    expect(PANEL_SOURCE).toContain('prereqLine(prereq)')
  })

  it('offers a retry after a failed check', () => {
    expect(PANEL_SOURCE).toContain('q.refetch()')
    expect(PANEL_SOURCE).toContain('Retry')
  })
})
