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

export type TouchFindingKind =
  | 'below-wcag-minimum'
  | 'below-coarse-target'
  | 'native-input-no-target'
  | 'padded-icon-below-target'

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

/** Block comments inside an opening tag, blanked so their prose is not read as markup. */
const COMMENT = /\/\*[\s\S]*?\*\//g

/**
 * String literals inside an opening tag: className="..", className={`..`}, cn('..').
 *
 * Comments are removed first. A comment in an opening tag is prose, and prose contains
 * apostrophes: the dismiss control on /review explains itself in five lines above its `className`,
 * one of them says "the heading's 227px", and that apostrophe used to open a string that ran past
 * the end of the tag - so the scan read the classes of every element after the button and reported
 * an `h-3` icon 150 lines later as the button's own height (#3380).
 */
export function stringLiterals(tag: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|'([^']*)'|`([^`]*)`/g
  const text = tag.replace(COMMENT, ' ')
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push(m[1] ?? m[2] ?? m[3] ?? '')
  return out
}

/** End of the opening tag that starts at `start`, honouring braces, quotes and comments. */
export function tagEnd(src: string, start: number): number {
  let depth = 0
  let quote = ''
  for (let i = start; i < src.length; i++) {
    const c = src[i]
    // A block comment is skipped whole: an apostrophe inside it is not a string delimiter.
    if (!quote && c === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2)
      if (close < 0) return -1
      i = close + 1
      continue
    }
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
      continue
    }
    // A block comment between attributes is prose: an apostrophe in it is not a quote, and a quote
    // in it opens nothing. Skip it whole, or the "tag" runs on into whatever JSX follows.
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

/** Class strings of the opening tag that starts at `start` (a `<label ...>`). */
function openingClasses(src: string, start: number, nameLength: number): string[] {
  const end = tagEnd(src, start + nameLength)
  if (end < 0) return []
  return stringLiterals(src.slice(start, end + 1))
    .flatMap((x) => x.split(/\s+/))
    .filter(Boolean)
}

/** A label that draws a box a finger can hit. `contents` and `hidden` labels draw none. */
function labelHasBox(classes: string[]): boolean {
  return !classes.some((c) => c === 'contents' || c === 'hidden' || c === 'sr-only')
}

/**
 * Native `<input type="checkbox|radio">`: the browser draws it about 13px wide, so the thing a finger
 * hits is the label. The input passes when it has its own 24px+ box, or sits in a label (wrapping it,
 * or tied to it by a literal `htmlFor`) that draws a box. Otherwise it is a finding: an input with
 * no label at all, a label with `display: contents`, or an input given a fixed box under 24px.
 * The label's own height is not measured, so a label that is a text line tall passes; that is a
 * narrower rule than WCAG 2.5.8 asks for and is the next step, not a claim that those pass.
 */
export function findSmallNativeInputs(source: string): TouchFinding[] {
  const findings: TouchFinding[] = []
  const open = /<input(?=[\s>/])/g
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    if (!/type=(?:"|\{?')(checkbox|radio)/.test(tag)) continue
    const classes = stringLiterals(tag)
      .flatMap((x) => x.split(/\s+/))
      .filter(Boolean)
    const { fine } = classTargetSize(classes)
    const own = [fine.h, fine.w].filter((d): d is Dim => !!d)
    if (own.length > 0 && Math.min(...own.map((d) => d.px)) >= WCAG_MIN_TARGET_PX) continue
    if (classes.some((c) => /^(sr-only|hidden)$/.test(c))) continue
    const before = source.slice(0, m.index)
    const lo = before.lastIndexOf('<label')
    let labelOk = false
    if (lo > before.lastIndexOf('</label>')) {
      labelOk = labelHasBox(openingClasses(source, lo, '<label'.length))
    } else {
      const id = /\bid="([^"]+)"/.exec(tag)?.[1]
      if (id) {
        const f = new RegExp(
          '<label(?=[\\s>])[^>]*htmlFor="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"',
        ).exec(source)
        if (f) labelOk = labelHasBox(openingClasses(source, f.index, '<label'.length))
      }
    }
    if (labelOk) continue
    findings.push({
      line: before.split('\n').length,
      tag: 'input',
      kind: 'native-input-no-target',
      px: own.length ? Math.min(...own.map((d) => d.px)) : 13,
      token: own.length ? own[0].token : 'native',
    })
  }
  return findings
}

const classesOf = (tag: string) =>
  stringLiterals(tag)
    .flatMap((x) => x.split(/\s+/))
    .filter(Boolean)

/** Tailwind padding in px for one axis: `p-N`, or `px-N` / `py-N` (the axis wins over `p-`). */
function paddingPx(classes: string[], axis: 'x' | 'y'): number {
  const read = (re: RegExp) => {
    const hit = classes.map((c) => re.exec(c)).find(Boolean)
    return hit ? sizeTokenPx(hit[1]) : null
  }
  return read(new RegExp(`^p${axis}-(.+)$`)) ?? read(/^p-(.+)$/) ?? 0
}

/**
 * A `<button>`, `<a href>` or `<Link>` with no fixed box whose only child is one icon element with a
 * known size (`<X className="h-3 w-3" />`). Its box is the icon plus padding plus a 1px border on
 * each side when it has `border`, which is all this can know without a browser: a control with text
 * in it is as wide as its text and is not looked at. A `min-h`/`min-w` lifts the box; a coarse
 * `min-h-11`/`min-w-11` is what reaches 44px on a coarse pointer.
 */
export function findSmallPaddedIconButtons(source: string): TouchFinding[] {
  const findings: TouchFinding[] = []
  const open = /<(button|a|Link)(?=[\s>/])/g
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    if (tag.endsWith('/>')) continue
    if (m[1] === 'a' && !/\bhref\b/.test(tag)) continue
    const classes = classesOf(tag)
    if (classes.some((c) => /^(h|w|size)-/.test(c))) continue
    const close = source.indexOf(`</${m[1]}>`, end)
    if (close < 0) continue
    const rawBody = source.slice(end + 1, close)
    const body = rawBody.trim()
    const child = /^<([A-Z]\w*)(?=[\s/>])/.exec(body)
    if (!child) continue
    const childStart = end + 1 + rawBody.indexOf(body)
    const childEnd = tagEnd(source, childStart + child[0].length)
    if (childEnd < 0 || childEnd - childStart + 1 !== body.length || !body.endsWith('/>')) continue
    const icon = classesOf(body)
    const dim = (re: RegExp) => {
      const hit = icon.map((c) => re.exec(c)).find(Boolean)
      return hit ? sizeTokenPx(hit[1]) : null
    }
    const ih = dim(/^(?:h|size)-(.+)$/)
    const iw = dim(/^(?:w|size)-(.+)$/)
    if (ih === null || iw === null) continue
    const border = classes.includes('border') ? 2 : 0
    let h = ih + 2 * paddingPx(classes, 'y') + border
    let w = iw + 2 * paddingPx(classes, 'x') + border
    let coarseH = h
    let coarseW = w
    for (const c of classes) {
      const fine = /^min-(h|w)-(.+)$/.exec(c)
      if (fine) {
        const px = sizeTokenPx(fine[2])
        if (px !== null) fine[1] === 'h' ? (h = Math.max(h, px)) : (w = Math.max(w, px))
        continue
      }
      const coarse = COARSE_PREFIXES.map((p) => (c.startsWith(p) ? c.slice(p.length) : null)).find(
        Boolean,
      )
      const cm = coarse ? /^min-(h|w)-(.+)$/.exec(coarse) : null
      if (cm) {
        const px = sizeTokenPx(cm[2])
        if (px !== null)
          cm[1] === 'h' ? (coarseH = Math.max(coarseH, px)) : (coarseW = Math.max(coarseW, px))
      }
    }
    coarseH = Math.max(coarseH, h)
    coarseW = Math.max(coarseW, w)
    const smallest = Math.min(h, w)
    const line = source.slice(0, m.index).split('\n').length
    if (smallest < WCAG_MIN_TARGET_PX || Math.min(coarseH, coarseW) < COARSE_TARGET_PX) {
      findings.push({
        line,
        tag: m[1],
        kind: 'padded-icon-below-target',
        px: smallest,
        token: `${w}x${h} (padding + icon)`,
      })
    }
  }
  return findings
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
  return [
    ...findings,
    ...findSmallNativeInputs(source),
    ...findSmallPaddedIconButtons(source),
  ].sort((a, b) => a.line - b.line)
}
