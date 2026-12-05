/**
 * Touch-target rules for hand-written controls, as a source-text analyzer.
 *
 * The kit primitives (Button, IconButton, Toggle) already grow to 44px on a coarse pointer. Raw
 * `<button>`, `<a>` and `<summary>` elements with a fixed small box do not. This module reads a
 * source file and reports those.
 *
 * Pure and string-based: no DOM, no filesystem. `scripts/check-touch-targets.mjs` does the file
 * walking. The floors it applies stay in product code, at `packages/core/src/touch-targets`, because
 * they are rules this app's own controls have to meet; the parsing that applies them is a lint rule
 * and lives here, beside its only caller.
 */
import { COARSE_TARGET_PX, WCAG_MIN_TARGET_PX } from '../packages/core/src/touch-targets/index'

const CONTROL_TAGS = ['button', 'a', 'Link', 'summary', 'IconButton']

export type TouchFindingKind = 'below-wcag-minimum' | 'below-coarse-target'

export interface TouchFinding {
  /** 1-based line of the opening tag. */
  line: number
  tag: string
  kind: TouchFindingKind
  /** Smallest fixed dimension found on a fine pointer, in px. */
  px: number
  /** The class token that set it, e.g. `h-6`. */
  token: string
}

/** Tailwind spacing token value in px, or null when it is not a fixed length. */
export function sizeTokenPx(value: string): number | null {
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value) * 4
  const px = /^\[(\d+(?:\.\d+)?)px\]$/.exec(value)
  if (px) return Number(px[1])
  const rem = /^\[(\d+(?:\.\d+)?)rem\]$/.exec(value)
  if (rem) return Number(rem[1]) * 16
  if (value === 'px') return 1
  return null
}

const FIXED = /^(h|w|size)-(.+)$/
const MIN = /^min-(h|w)-(.+)$/
const COARSE_PREFIXES = ['[@media(pointer:coarse)]:', 'pointer-coarse:']

interface Dim {
  px: number
  token: string
}

/** The fixed height/width a class list gives on a fine pointer, and on a coarse one. */
export function classTargetSize(classes: string[]): {
  fine: { h?: Dim; w?: Dim }
  coarse: { h?: Dim; w?: Dim }
} {
  const fine: { h?: Dim; w?: Dim } = {}
  const coarse: { h?: Dim; w?: Dim } = {}
  const minFine: { h?: number; w?: number } = {}
  for (const raw of classes) {
    const prefix = COARSE_PREFIXES.find((p) => raw.startsWith(p))
    const tok = prefix ? raw.slice(prefix.length) : raw
    // Any other variant (hover:, md:, dark:...) does not set the base size.
    if (!prefix && tok.includes(':')) continue
    if (prefix && tok.includes(':')) continue
    const min = MIN.exec(tok)
    if (min) {
      const px = sizeTokenPx(min[2])
      if (px === null) continue
      const axes = min[1] === 'h' ? ['h'] : ['w']
      for (const a of axes as ('h' | 'w')[]) {
        if (prefix) coarse[a] = { px: Math.max(coarse[a]?.px ?? 0, px), token: raw }
        else minFine[a] = Math.max(minFine[a] ?? 0, px)
      }
      continue
    }
    const m = FIXED.exec(tok)
    if (!m) continue
    const px = sizeTokenPx(m[2])
    if (px === null) continue
    const axes: ('h' | 'w')[] = m[1] === 'h' ? ['h'] : m[1] === 'w' ? ['w'] : ['h', 'w']
    for (const a of axes) {
      if (prefix) coarse[a] = { px, token: raw }
      else fine[a] = { px, token: raw }
    }
  }
  // A fine-pointer min-h lifts a smaller fixed h.
  for (const a of ['h', 'w'] as const) {
    const lift = minFine[a]
    if (lift !== undefined && fine[a] && fine[a]!.px < lift)
      fine[a] = { px: lift, token: fine[a]!.token }
  }
  return { fine, coarse }
}

/** Does this class list reach 44px on a coarse pointer on both axes it fixes? */
export function reachesCoarseTarget(classes: string[]): boolean {
  const { fine, coarse } = classTargetSize(classes)
  for (const a of ['h', 'w'] as const) {
    const base = fine[a]
    if (!base) continue
    const grown = Math.max(base.px, coarse[a]?.px ?? 0)
    if (grown < COARSE_TARGET_PX) return false
  }
  return true
}

/** String literals inside an opening tag: className="..", className={`..`}, cn('..'). */
function stringLiterals(tag: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|'([^']*)'|`([^`]*)`/g
  let m: RegExpExecArray | null
  // Comments go first: an apostrophe in one would pair with a quote in the class list and swallow it.
  const code = tag.replace(/\/\*[\s\S]*?\*\//g, ' ')
  while ((m = re.exec(code))) out.push(m[1] ?? m[2] ?? m[3] ?? '')
  return out
}

/** End of the opening tag that starts at `start`, honouring braces and quotes. */
function tagEnd(src: string, start: number): number {
  let depth = 0
  let quote = ''
  for (let i = start; i < src.length; i++) {
    const c = src[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
      continue
    }
    // A block comment inside a tag (a JSX `{/* ... */}` or a bare one between attributes) is prose:
    // an apostrophe in it is not the start of a string, and a quote that never closes ran the tag
    // into the next element, so a later `h-3` was read as this control's size.
    if (c === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2)
      if (close < 0) return -1
      i = close + 1
      continue
    }
    if (c === '"' || c === "'" || c === '`') quote = c
    else if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '>' && depth === 0) return i
  }
  return -1
}

/** Find controls with a fixed box below the touch target and no coarse-pointer growth. */
export function findSmallTouchTargets(source: string): TouchFinding[] {
  const findings: TouchFinding[] = []
  const open = new RegExp(`<(${CONTROL_TAGS.join('|')})(?=[\\s>/])`, 'g')
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    // Elements that are not interactive on their own (no href, no onClick) are skipped for <a>.
    if (m[1] === 'a' && !/\bhref\b/.test(tag)) continue
    const classes = stringLiterals(tag)
      .flatMap((s) => s.split(/\s+/))
      .filter(Boolean)
    const { fine } = classTargetSize(classes)
    const dims = [fine.h, fine.w].filter((d): d is Dim => !!d)
    if (dims.length === 0) continue
    // Inline links in running text are exempt under WCAG 2.5.8; only boxed controls count.
    const smallest = dims.reduce((a, b) => (b.px < a.px ? b : a))
    const line = source.slice(0, m.index).split('\n').length
    if (smallest.px < WCAG_MIN_TARGET_PX) {
      findings.push({
        line,
        tag: m[1],
        kind: 'below-wcag-minimum',
        px: smallest.px,
        token: smallest.token,
      })
    } else if (!reachesCoarseTarget(classes)) {
      findings.push({
        line,
        tag: m[1],
        kind: 'below-coarse-target',
        px: smallest.px,
        token: smallest.token,
      })
    }
  }
  return findings
}
