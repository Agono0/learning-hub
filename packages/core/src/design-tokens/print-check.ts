/**
 * AS-BUILT (MKT-604): print contrast and ink safety checks that run before export.
 *
 * Owner modules reused, not forked: design-tokens/index.ts owns contrastRatio,
 * parseColor and srgbToOklab, so screen and print measure contrast with the same
 * function. design-tokens/print.ts owns the stored print set and the neutral
 * fallback; this file only judges a set, it never derives one.
 */
import { contrastRatio, parseColor, srgbToOklab } from './index'
import { NEUTRAL_PRINT_SET, type PrintSet } from './print'

/** Rule 1: thresholds. Body 4.5:1, large text blocks 3:1. */
export const BODY_MIN_CONTRAST = 4.5
export const LARGE_MIN_CONTRAST = 3
/** Rule 2: a surface under 30 percent OKLab lightness counts as a dark theme. */
export const DARK_SURFACE_LIGHTNESS = 0.3
/** Rule 3: ink coverage above 40 percent warns. */
export const INK_WARN_RATIO = 0.4

export interface PrintCheckPair {
  /** Print token the pair belongs to, used for the fix link. */
  token: string
  fg: string
  bg?: string
  /** Large text blocks use the 3:1 threshold. */
  large?: boolean
}

export type PrintIssueCode = 'contrast' | 'dark-surface' | 'ink' | 'acknowledgement'

export interface PrintCheckIssue {
  code: PrintIssueCode
  severity: 'block' | 'warn' | 'notice'
  message: string
  token?: string
  /** Deep link target for the theme editor, opened at the failing token. */
  fix?: string
  ratio?: number
}

export interface PrintCheckInput {
  print: PrintSet
  pairs: PrintCheckPair[]
  /** Fraction of non-white pixels on a rendered sample page. */
  sampleInkRatio?: number
  /** Rule 4: explicit per-export toggle, never the default. */
  printAsSeen?: boolean
  /** Rule 7: acknowledgement is passed in per export and never stored. */
  acknowledged?: boolean
}

export interface PrintCheckResult {
  status: 'ok' | 'warn' | 'blocked'
  issues: PrintCheckIssue[]
  /** The set the export should actually use after the dark-theme fallback. */
  effectivePrint: PrintSet
  printAsSeen: boolean
}

function surfaceLightness(surface: string): number | null {
  const rgb = parseColor(surface)
  if (!rgb) return null
  return srgbToOklab(rgb)[0]
}

/**
 * Rules 1 to 7. Stateless on purpose: the acknowledgement travels with the call,
 * so a blocked export can be produced once the user acknowledges and is blocked
 * again next time.
 */
export function checkPrintExport(input: PrintCheckInput): PrintCheckResult {
  const issues: PrintCheckIssue[] = []
  const printAsSeen = input.printAsSeen === true
  let effectivePrint: PrintSet = { ...input.print }

  for (const pair of input.pairs) {
    const fg = parseColor(pair.fg)
    const bg = parseColor(pair.bg ?? input.print['print.surface'])
    if (!fg || !bg) continue
    const ratio = contrastRatio(fg, bg)
    const minimum = pair.large ? LARGE_MIN_CONTRAST : BODY_MIN_CONTRAST
    if (ratio < minimum) {
      issues.push({
        code: 'contrast',
        severity: 'block',
        token: pair.token,
        ratio,
        message: `${pair.token} reaches ${ratio.toFixed(2)}:1, under the ${minimum}:1 print minimum.`,
        fix: `theme-editor://tokens/${encodeURIComponent(pair.token)}`,
      })
    }
  }

  const lightness = surfaceLightness(input.print['print.surface'])
  if (lightness !== null && lightness < DARK_SURFACE_LIGHTNESS) {
    if (printAsSeen) {
      issues.push({
        code: 'dark-surface',
        severity: 'notice',
        message: 'Printing the dark surface as seen; ink use will be high.',
      })
    } else {
      effectivePrint = { ...input.print, 'print.surface': NEUTRAL_PRINT_SET['print.surface'] }
      issues.push({
        code: 'dark-surface',
        severity: 'warn',
        message: 'This theme prints on the neutral white surface unless you choose print as seen.',
      })
    }
  }

  if (input.sampleInkRatio !== undefined && input.sampleInkRatio > INK_WARN_RATIO) {
    issues.push({
      code: 'ink',
      severity: 'warn',
      message: `The sample page is ${Math.round(input.sampleInkRatio * 100)} percent ink, above 40 percent.`,
    })
  }

  const blocking = issues.filter((issue) => issue.severity === 'block')
  if (blocking.length > 0 && input.acknowledged) {
    issues.push({
      code: 'acknowledgement',
      severity: 'notice',
      message: 'Export continues with the contrast warnings acknowledged for this file only.',
    })
  }

  const status: PrintCheckResult['status'] =
    blocking.length > 0 && !input.acknowledged
      ? 'blocked'
      : issues.some((issue) => issue.severity !== 'notice')
        ? 'warn'
        : 'ok'

  return { status, issues, effectivePrint, printAsSeen }
}
