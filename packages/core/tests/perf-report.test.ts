/**
 * The scan artifact (spec 16.40, SPD-003 rule 2). The screen reads what the check wrote, so the reader
 * has to be strict about the shape: a report with an unknown version or a finding with an unknown kind
 * is a mismatch between the script and the app, and showing it would put a wrong number on a screen.
 */
import { describe, expect, it } from 'vitest'
import {
  PERF_REPORT_VERSION,
  gatedFindings,
  parseReport,
  reasonFor,
  sortFindings,
  summarise,
  type EagerFinding,
  type PerfScanReport,
} from '../src/perf/report'

const finding = (over: Partial<EagerFinding> = {}): EagerFinding => ({
  pkg: 'three',
  kind: 'direct',
  routeCount: 1,
  routes: ['/palace-3d'],
  via: ['apps/web/app/palace-3d/page.tsx'],
  importedBy: 'apps/web/app/palace-3d/page.tsx',
  publishedUnpackedKb: 20538,
  ...over,
})

const report = (findings: EagerFinding[]): PerfScanReport => ({
  version: PERF_REPORT_VERSION,
  generatedAt: '2026-12-03T00:00:00.000Z',
  commit: 'abc1234',
  pages: 180,
  entries: ['apps/web/app/layout.tsx'],
  findings,
  counts: {
    direct: findings.filter((entry) => entry.kind === 'direct').length,
    indirect: findings.filter((entry) => entry.kind === 'indirect').length,
    packages: new Set(findings.map((entry) => entry.pkg)).size,
  },
})

describe('parseReport', () => {
  it('accepts the artifact the check writes', () => {
    expect(parseReport(report([finding()])).findings).toHaveLength(1)
  })

  it('rejects an unknown version', () => {
    expect(() => parseReport({ ...report([]), version: 99 })).toThrow(/version/)
  })

  it('rejects a finding with an unknown kind', () => {
    expect(() => parseReport(report([{ ...finding(), kind: 'maybe' as never }]))).toThrow(/kind/)
  })

  it('rejects a report with no findings list', () => {
    expect(() => parseReport({ version: PERF_REPORT_VERSION })).toThrow(/findings/)
  })
})

describe('sortFindings', () => {
  it('puts direct findings first, then the heavier package', () => {
    const sorted = sortFindings([
      finding({ pkg: 'cmdk', kind: 'indirect', publishedUnpackedKb: 80 }),
      finding({ pkg: 'lenis', kind: 'direct', publishedUnpackedKb: 520 }),
      finding({ pkg: 'three', kind: 'direct', publishedUnpackedKb: 20538 }),
    ])
    expect(sorted.map((entry) => entry.pkg)).toEqual(['three', 'lenis', 'cmdk'])
  })
})

describe('gatedFindings', () => {
  it('returns only what cannot be tree-shaken away', () => {
    const gated = gatedFindings(
      report([finding(), finding({ pkg: 'react-markdown', kind: 'indirect' })]),
    )
    expect(gated.map((entry) => entry.pkg)).toEqual(['three'])
  })
})

describe('summarise', () => {
  it('says the scan is clean only when nothing was found', () => {
    expect(summarise(report([]))).toMatch(/No heavy package reaches a route eagerly/)
  })

  it('never calls a report with barrel findings clean', () => {
    const sentence = summarise(report([finding({ pkg: 'react-markdown', kind: 'indirect' })]))
    expect(sentence).toMatch(/through a barrel/)
    expect(sentence).not.toMatch(/No heavy package/)
  })

  it('counts both kinds and names the packages', () => {
    const sentence = summarise(
      report([finding(), finding({ pkg: 'cmdk', kind: 'indirect', publishedUnpackedKb: 80 })]),
    )
    expect(sentence).toMatch(/1 heavy package is imported eagerly/)
    expect(sentence).toContain('three')
    expect(sentence).toContain('cmdk')
    expect(sentence).toMatch(/Scanned 180 pages/)
  })
})

describe('reasonFor', () => {
  it('returns the table reason for a heavy package and null for anything else', () => {
    expect(reasonFor('three')).toMatch(/WebGL/)
    expect(reasonFor('react')).toBeNull()
  })
})
