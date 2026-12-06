import { describe, expect, it } from 'vitest'
import {
  TEXT_CAPABILITY_IDS,
  buildProbeReport,
  selectTextFallbacks,
  textProbeDiagnostics,
} from '../src/original-ideas/capability-probe'

describe('OI-D4 capability probe (AC-07)', () => {
  const allSupported = {
    'bidi-isolates': true,
    'font-mark-positioning': true,
    'input-composition-events': true,
  } as const

  it('the report lists every capability with a boolean', () => {
    const report = buildProbeReport(allSupported, 'test-runtime', '2026-12-05T20:00:00.000Z')
    expect(report.capabilities.map((c) => c.id)).toEqual([...TEXT_CAPABILITY_IDS])
    for (const capability of report.capabilities) {
      expect(capability.supported).toBe(true)
      expect(capability.detail.length).toBeGreaterThan(0)
    }
  })

  it('a missing capability selects the documented fallback and the diagnostics show it', () => {
    const report = buildProbeReport(
      { ...allSupported, 'bidi-isolates': false },
      'test-runtime',
      '2026-12-05T20:00:00.000Z',
    )
    const fallbacks = selectTextFallbacks(report)
    expect(fallbacks).toEqual([
      {
        capability: 'bidi-isolates',
        fallback:
          'wrap segments in embeddings with explicit LRM/RLM boundaries instead of isolates',
      },
    ])
    const diagnostics = textProbeDiagnostics(report)
    const row = diagnostics.rows.find((r) => r.capability === 'bidi-isolates')!
    expect(row.state).toBe('missing')
    expect(row.fallback).toContain('embeddings')
    expect(diagnostics.rows.find((r) => r.capability === 'font-mark-positioning')!.state).toBe(
      'supported',
    )
  })

  it('an unmeasured capability is reported as unknown, never assumed', () => {
    const report = buildProbeReport(
      { ...allSupported, 'input-composition-events': null },
      'test-runtime',
      '2026-12-05T20:00:00.000Z',
    )
    expect(selectTextFallbacks(report)).toEqual([])
    const row = textProbeDiagnostics(report).rows.find(
      (r) => r.capability === 'input-composition-events',
    )!
    expect(row.state).toBe('unknown')
    expect(row.fallback).toBeUndefined()
  })
})
