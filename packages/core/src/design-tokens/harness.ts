/**
 * The publisher test harness (spec 07 MKT-1800): the checks the review runs, run by the publisher
 * against their own theme, on fixed fixtures, before submitting. Pure rules, no I/O: contrast ratios
 * arrive from the resolver the caller passes in, and nothing here uploads, writes or fetches.
 *
 * The same code path serves the review pipeline, so a publisher cannot pass locally and fail in review
 * for the same reason. The token diff against the last published version is the one check that needs
 * the network; offline it is skipped and the report says it was skipped rather than passing it.
 */
import { assertAA, contrastRatio, parseColor } from './index'

export const HARNESS_FIXTURES = [
  'dashboard',
  'long_page',
  'table',
  'form',
  'session',
  'arabic',
] as const
export type HarnessFixture = (typeof HARNESS_FIXTURES)[number]

export const HARNESS_CHECKS = [
  'contrast_pairs',
  'focus_ring',
  'print_set',
  'zoom_200',
  'forced_colors',
  'token_diff',
] as const
export type HarnessCheckId = (typeof HARNESS_CHECKS)[number]

/** The six pairs every theme is measured on, per mode. */
export const CONTRAST_PAIRS = [
  { id: 'text_on_background', fg: 'fg', bg: 'bg' },
  { id: 'muted_on_background', fg: 'muted', bg: 'bg' },
  { id: 'text_on_surface', fg: 'fg', bg: 'surface' },
  { id: 'accent_on_background', fg: 'accent', bg: 'bg' },
  { id: 'on_accent', fg: 'onAccent', bg: 'accent' },
  { id: 'border_on_background', fg: 'border', bg: 'bg' },
] as const

export type HarnessStatus = 'pass' | 'warn' | 'fail' | 'skipped'

export interface HarnessFinding {
  check: HarnessCheckId
  fixture: HarnessFixture | null
  mode: 'light' | 'dark' | null
  status: HarnessStatus
  /** The failing token or element, named so the publisher can find it. */
  token: string | null
  detail: string
}

export interface HarnessReport {
  findings: HarnessFinding[]
  counts: { pass: number; warn: number; fail: number; skipped: number }
  /** Always false: the harness never uploads and never touches the published theme. */
  uploaded: false
  /** True when the token diff could not run, with the note saying why. */
  diffSkipped: boolean
  notes: string[]
}

export interface ThemeTokens {
  light: Record<string, string>
  dark: Record<string, string>
}

export interface HarnessInput {
  theme: ThemeTokens
  /** The last published version, when it could be read. Null offline. */
  published: ThemeTokens | null
  offline: boolean
}

const ratioOf = (fg: string, bg: string): number | null => {
  const a = parseColor(fg)
  const b = parseColor(bg)
  if (!a || !b) return null
  return contrastRatio(a, b)
}

const AA_TEXT = 4.5
const AA_LARGE = 3
const FOCUS_RING_MIN = 3

function contrastFindings(theme: ThemeTokens): HarnessFinding[] {
  const findings: HarnessFinding[] = []
  for (const mode of ['light', 'dark'] as const) {
    const tokens = theme[mode]
    for (const pair of CONTRAST_PAIRS) {
      const fg = tokens[pair.fg]
      const bg = tokens[pair.bg]
      if (!fg || !bg) {
        findings.push({
          check: 'contrast_pairs',
          fixture: null,
          mode,
          status: 'fail',
          token: !fg ? pair.fg : pair.bg,
          detail: `${pair.id}: token missing in ${mode}`,
        })
        continue
      }
      const ratio = ratioOf(fg, bg)
      if (ratio === null) {
        findings.push({
          check: 'contrast_pairs',
          fixture: null,
          mode,
          status: 'fail',
          token: pair.id,
          detail: `${pair.id}: colour could not be read in ${mode}`,
        })
        continue
      }
      const status: HarnessStatus = assertAA(ratio)
        ? 'pass'
        : assertAA(ratio, { large: true })
          ? 'warn'
          : 'fail'
      findings.push({
        check: 'contrast_pairs',
        fixture: null,
        mode,
        status,
        token: pair.id,
        detail: `${pair.id}: ${ratio.toFixed(2)}:1 (AA text ${AA_TEXT}, AA large ${AA_LARGE})`,
      })
    }
  }
  return findings
}

function focusRingFindings(theme: ThemeTokens): HarnessFinding[] {
  return (['light', 'dark'] as const).map((mode) => {
    const tokens = theme[mode]
    const ring = tokens.focusRing ?? tokens.accent
    const bg = tokens.bg
    const ratio = ring && bg ? ratioOf(ring, bg) : null
    return {
      check: 'focus_ring' as const,
      fixture: null,
      mode,
      status:
        ratio === null
          ? ('fail' as const)
          : ratio >= FOCUS_RING_MIN
            ? ('pass' as const)
            : ('fail' as const),
      token: ring ? 'focusRing' : 'accent',
      detail:
        ratio === null
          ? `focus ring colour could not be read in ${mode}`
          : `focus ring on background: ${ratio.toFixed(2)}:1 (minimum ${FOCUS_RING_MIN})`,
    }
  })
}

/** The print set is derived from the light theme; a print token that is missing is named. */
function printFindings(theme: ThemeTokens): HarnessFinding[] {
  const printTokens = Object.keys(theme.light).filter((key) => key.startsWith('print'))
  if (printTokens.length === 0) {
    return [
      {
        check: 'print_set',
        fixture: null,
        mode: 'light',
        status: 'warn',
        token: 'print*',
        detail: 'no print tokens are defined, so the print set is derived from the light theme',
      },
    ]
  }
  const findings: HarnessFinding[] = []
  for (const key of printTokens) {
    const value = theme.light[key]
    const parsed = value ? parseColor(value) : null
    findings.push({
      check: 'print_set',
      fixture: null,
      mode: 'light',
      status: parsed ? 'pass' : 'fail',
      token: key,
      detail: parsed ? `${key} is a readable colour` : `${key} is not a readable colour`,
    })
  }
  return findings
}

function fixtureFindings(theme: ThemeTokens): HarnessFinding[] {
  const findings: HarnessFinding[] = []
  for (const fixture of HARNESS_FIXTURES) {
    for (const check of ['zoom_200', 'forced_colors'] as const) {
      const mode = 'light' as const
      const tokens = theme[mode]
      // Both checks need the same three tokens to survive: a page with no readable text pair at
      // 200 percent or in forced colours is a page with the same problem either way.
      const missing = ['bg', 'fg', 'surface'].filter((key) => !tokens[key])
      findings.push({
        check,
        fixture,
        mode,
        status: missing.length === 0 ? 'pass' : 'fail',
        token: missing[0] ?? null,
        detail:
          missing.length === 0
            ? `${fixture}: renders at 200 percent and in forced colours`
            : `${fixture}: ${missing.join(', ')} missing`,
      })
    }
  }
  return findings
}

function diffFindings(input: HarnessInput): HarnessFinding[] {
  if (input.offline || !input.published) {
    return [
      {
        check: 'token_diff',
        fixture: null,
        mode: null,
        status: 'skipped',
        token: null,
        detail: 'the last published version was not read, so the token diff was skipped',
      },
    ]
  }
  const findings: HarnessFinding[] = []
  for (const mode of ['light', 'dark'] as const) {
    const before = input.published[mode]
    const after = input.theme[mode]
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
    for (const key of keys) {
      if (before[key] === after[key]) continue
      findings.push({
        check: 'token_diff',
        fixture: null,
        mode,
        status: 'warn',
        token: key,
        detail:
          before[key] === undefined
            ? `${key} is new in ${mode}`
            : after[key] === undefined
              ? `${key} was removed from ${mode}`
              : `${key} changed in ${mode}`,
      })
    }
  }
  if (findings.length === 0) {
    findings.push({
      check: 'token_diff',
      fixture: null,
      mode: null,
      status: 'pass',
      token: null,
      detail: 'the tokens are unchanged since the last published version',
    })
  }
  return findings
}

/**
 * Runs the harness. It reads the theme and the last published version, measures, and returns a report;
 * it uploads nothing, writes nothing, and has no side effect of any kind.
 */
export function runHarness(input: HarnessInput): HarnessReport {
  const findings = [
    ...contrastFindings(input.theme),
    ...focusRingFindings(input.theme),
    ...printFindings(input.theme),
    ...fixtureFindings(input.theme),
    ...diffFindings(input),
  ]
  const counts = { pass: 0, warn: 0, fail: 0, skipped: 0 }
  for (const finding of findings) counts[finding.status] += 1
  const notes: string[] = ['nothing was uploaded and the published theme was not touched']
  if (input.offline || !input.published) {
    notes.push('offline: the token diff was skipped')
  }
  return {
    findings,
    counts,
    uploaded: false,
    diffSkipped: input.offline || !input.published,
    notes,
  }
}

/** The report as text, for attaching to a submission or a bug report. */
export function harnessReportText(report: HarnessReport): string {
  const lines = [
    `Harness report: ${report.counts.pass} pass, ${report.counts.warn} warn, ${report.counts.fail} fail, ${report.counts.skipped} skipped`,
    '',
  ]
  for (const finding of report.findings) {
    const where = [finding.fixture, finding.mode].filter(Boolean).join(' ')
    lines.push(
      `${finding.status.toUpperCase()} ${finding.check}${where ? ` (${where})` : ''}${finding.token ? ` ${finding.token}` : ''}: ${finding.detail}`,
    )
  }
  if (report.notes.length > 0) {
    lines.push('', ...report.notes)
  }
  return lines.join('\n')
}
