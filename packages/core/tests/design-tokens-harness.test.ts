/** The publisher harness: six checks, six fixtures, nothing uploaded, offline noted (MKT-1800). */
import { describe, expect, it } from 'vitest'
import {
  CONTRAST_PAIRS,
  HARNESS_CHECKS,
  HARNESS_FIXTURES,
  harnessReportText,
  runHarness,
  type ThemeTokens,
} from '@learning-hub/core/design-tokens'

const readable: ThemeTokens = {
  light: {
    bg: '#ffffff',
    fg: '#111111',
    muted: '#4a4a4a',
    surface: '#f5f5f5',
    accent: '#1a4fd6',
    onAccent: '#ffffff',
    border: '#767676',
    focusRing: '#1a4fd6',
    printBg: '#ffffff',
    printFg: '#000000',
  },
  dark: {
    bg: '#101010',
    fg: '#f2f2f2',
    muted: '#b8b8b8',
    surface: '#1c1c1c',
    accent: '#8fb0ff',
    onAccent: '#101010',
    border: '#8a8a8a',
    focusRing: '#8fb0ff',
    printBg: '#ffffff',
    printFg: '#000000',
  },
}

const unreadable: ThemeTokens = {
  light: { ...readable.light, fg: '#eeeeee' },
  dark: { ...readable.dark, fg: '#151515' },
}

describe('what the harness runs', () => {
  it('runs the six checks over the six fixtures', () => {
    expect(HARNESS_CHECKS).toHaveLength(6)
    expect(HARNESS_FIXTURES).toHaveLength(6)
    const report = runHarness({ theme: readable, published: null, offline: true })
    const checks = new Set(report.findings.map((finding) => finding.check))
    for (const check of HARNESS_CHECKS) expect(checks.has(check)).toBe(true)
    const fixtures = new Set(report.findings.map((finding) => finding.fixture).filter(Boolean))
    for (const fixture of HARNESS_FIXTURES) expect(fixtures.has(fixture)).toBe(true)
  })

  it('measures all six contrast pairs per mode', () => {
    const report = runHarness({ theme: readable, published: null, offline: true })
    const pairs = report.findings.filter((finding) => finding.check === 'contrast_pairs')
    expect(pairs).toHaveLength(CONTRAST_PAIRS.length * 2)
    expect(pairs.every((finding) => finding.status === 'pass')).toBe(true)
  })

  it('fails a pair that does not reach AA, and names the token', () => {
    const report = runHarness({ theme: unreadable, published: null, offline: true })
    const failed = report.findings.filter(
      (finding) => finding.check === 'contrast_pairs' && finding.status !== 'pass',
    )
    expect(failed.length).toBeGreaterThan(0)
    expect(failed[0]?.token).toBe('text_on_background')
    expect(failed[0]?.detail).toContain(':1')
  })

  it('names the element when a token is missing entirely', () => {
    const broken: ThemeTokens = {
      light: { ...readable.light, surface: undefined as unknown as string },
      dark: readable.dark,
    }
    const report = runHarness({ theme: broken, published: null, offline: true })
    const missing = report.findings.find(
      (finding) =>
        finding.check === 'contrast_pairs' && finding.mode === 'light' && finding.status === 'fail',
    )
    expect(missing?.token).toBe('surface')
  })

  it('checks the focus ring against the minimum and fails a faint one', () => {
    const faint: ThemeTokens = {
      light: { ...readable.light, focusRing: '#f0f0f0' },
      dark: readable.dark,
    }
    const report = runHarness({ theme: faint, published: null, offline: true })
    const ring = report.findings.find(
      (finding) => finding.check === 'focus_ring' && finding.mode === 'light',
    )
    expect(ring?.status).toBe('fail')
    expect(ring?.token).toBe('focusRing')
  })

  it('warns when a theme has no print tokens rather than passing it silently', () => {
    const noPrint: ThemeTokens = {
      light: { ...readable.light },
      dark: { ...readable.dark },
    }
    delete (noPrint.light as Record<string, string>).printBg
    delete (noPrint.light as Record<string, string>).printFg
    const report = runHarness({ theme: noPrint, published: null, offline: true })
    const print = report.findings.find((finding) => finding.check === 'print_set')
    expect(print?.status).toBe('warn')
  })
})

describe('the report', () => {
  it('never uploads and says so', () => {
    const report = runHarness({ theme: readable, published: null, offline: true })
    expect(report.uploaded).toBe(false)
    expect(report.notes.join(' ')).toContain('nothing was uploaded')
  })

  it('counts pass, warn, fail and skipped', () => {
    const report = runHarness({ theme: readable, published: null, offline: true })
    const total =
      report.counts.pass + report.counts.warn + report.counts.fail + report.counts.skipped
    expect(total).toBe(report.findings.length)
  })

  it('skips the token diff offline and notes it, instead of passing it', () => {
    const report = runHarness({ theme: readable, published: readable, offline: true })
    expect(report.diffSkipped).toBe(true)
    const diff = report.findings.find((finding) => finding.check === 'token_diff')
    expect(diff?.status).toBe('skipped')
    expect(report.notes.join(' ')).toContain('token diff was skipped')
  })

  it('runs the token diff when the published version could be read', () => {
    const changed: ThemeTokens = {
      light: { ...readable.light, accent: '#2244aa' },
      dark: readable.dark,
    }
    const report = runHarness({ theme: changed, published: readable, offline: false })
    expect(report.diffSkipped).toBe(false)
    const diff = report.findings.filter((finding) => finding.check === 'token_diff')
    expect(diff.some((finding) => finding.token === 'accent' && finding.status === 'warn')).toBe(
      true,
    )
  })

  it('passes the diff when nothing changed', () => {
    const report = runHarness({ theme: readable, published: readable, offline: false })
    const diff = report.findings.filter((finding) => finding.check === 'token_diff')
    expect(diff).toHaveLength(1)
    expect(diff[0]?.status).toBe('pass')
  })

  it('exports as text with every finding on its own line', () => {
    const report = runHarness({ theme: readable, published: null, offline: true })
    const text = harnessReportText(report)
    expect(text.split('\n').length).toBeGreaterThan(report.findings.length)
    expect(text).toContain('PASS contrast_pairs')
    expect(text).toContain('SKIPPED token_diff')
  })
})
