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
import { COARSE_TARGET_PX, WCAG_MIN_TARGET_PX } from '../packages/core/src/touch-targets/index.ts'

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
function stringLiterals(tag: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|'([^']*)'|`([^`]*)`/g
  const text = tag.replace(COMMENT, ' ')
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push(m[1] ?? m[2] ?? m[3] ?? '')
  return out
}

/** End of the opening tag that starts at `start`, honouring braces, quotes and comments. */
function tagEnd(src: string, start: number): number {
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

/**
 * Padding as a box, for a control that fixes no height or width at all.
 *
 * A `rounded-full p-1` icon button around a 16px icon is 24px: the class list never says `h-*`, so
 * the rule above cannot see it. Only controls whose content is an icon can be measured this way; a
 * text button's height comes from line-height and font metrics, which a source-text analyzer does
 * not have (#3931).
 */
function paddingOf(classes: string[]): { x: number; y: number } {
  let x = 0
  let y = 0
  for (const raw of classes) {
    if (raw.includes(':')) continue
    const m = /^p([xy]?)-(.+)$/.exec(raw)
    if (!m) continue
    const px = sizeTokenPx(m[2])
    if (px === null) continue
    if (m[1] === '' || m[1] === 'x') x = Math.max(x, px)
    if (m[1] === '' || m[1] === 'y') y = Math.max(y, px)
  }
  return { x, y }
}

/** The icon size inside a control's children: the largest `size-*` or `h-*` a child fixes. */
function childIconPx(source: string, from: number, tag: string): number | null {
  const close = source.indexOf(`</${tag}>`, from)
  if (close === -1) return null
  const window = source.slice(from, close)
  let best: number | null = null
  for (const literal of stringLiterals(window)) {
    for (const tok of literal.split(/\s+/)) {
      const m = /^(?:size|h|w)-(.+)$/.exec(tok)
      if (!m || tok.includes(':')) continue
      const px = sizeTokenPx(m[1])
      if (px !== null) best = best === null ? px : Math.max(best, px)
    }
  }
  return best
}

/** Role values that make an element interactive without making it a control element. */
const ROLE_CONTROLS = ['button', 'switch', 'checkbox', 'tab', 'menuitem']

interface Opened {
  name: string
  start: number
  tag: string
  classes: string[]
  /** The `role="..."` a non-control element carries, when it is one that acts like a control. */
  role?: string
}

/** Every opening tag in the file, with its class list, in source order. */
function openedTags(source: string): Opened[] {
  const out: Opened[] = []
  const open = /<([A-Za-z][\w.]*)(?=[\s>/])/g
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    const classes = stringLiterals(tag)
      .flatMap((s) => s.split(/\s+/))
      .filter(Boolean)
    const role = /role="([^"]+)"/.exec(tag)?.[1]
    out.push({
      name: m[1],
      start: m.index,
      tag,
      classes,
      role: role && ROLE_CONTROLS.includes(role) ? role : undefined,
    })
  }
  return out
}

/** Ranges of `<label ...>...</label>`, so an input inside one is measured by its label's box. */
function labelRanges(source: string): { start: number; end: number; classes: string[] }[] {
  const out: { start: number; end: number; classes: string[] }[] = []
  const open = /<label(?=[\s>/])/g
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const tagClose = tagEnd(source, m.index + m[0].length)
    if (tagClose < 0) continue
    const close = source.indexOf('</label>', tagClose)
    out.push({
      start: m.index,
      end: close === -1 ? source.length : close,
      classes: stringLiterals(source.slice(m.index, tagClose + 1))
        .flatMap((s) => s.split(/\s+/))
        .filter(Boolean),
    })
  }
  return out
}

/** A line-box height for text the analyzer cannot measure, at the repo's `text-sm`. */
const TEXT_LINE_PX = 20
/** The browser's default box for a checkbox or radio with no size class. */
const NATIVE_INPUT_PX = 13

/**
 * Native checkboxes, radios and selects (#3931).
 *
 * A checkbox has no box of its own unless a class gives it one, and the browser draws it about 13px.
 * What makes it hittable is a wrapping `<label>`: 176 of the 205 native inputs in this app sit in a
 * label with padding, and those are fine. So an input is reported only when its own class list does
 * not reach the minimum and no enclosing label gives it a padded box either. A `<select>` is
 * reported only when its class list fixes a box below the minimum: its default height is the
 * browser's, and this analyzer does not guess it.
 */
export function findSmallNativeInputs(source: string): TouchFinding[] {
  const findings: TouchFinding[] = []
  const labels = labelRanges(source)
  const open = /<(input|select)(?=[\s>/])/g
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    const classes = stringLiterals(tag)
      .flatMap((s) => s.split(/\s+/))
      .filter(Boolean)
    const line = source.slice(0, m.index).split('\n').length
    if (m[1] === 'input' && !/type="(?:checkbox|radio)"/.test(tag)) continue
    const { fine } = classTargetSize(classes)
    const own = [fine.h, fine.w].filter((d): d is Dim => !!d)
    const smallest = own.length ? own.reduce((a, b) => (b.px < a.px ? b : a)) : null
    if (m[1] === 'select') {
      if (!smallest || smallest.px >= WCAG_MIN_TARGET_PX) continue
      findings.push({
        line,
        tag: m[1],
        kind: 'below-wcag-minimum',
        px: smallest.px,
        token: smallest.token,
      })
      continue
    }
    if (smallest && smallest.px >= WCAG_MIN_TARGET_PX) continue
    const label = labels.find((r) => m!.index > r.start && m!.index < r.end)
    if (label) {
      const { fine: labelFine } = classTargetSize(label.classes)
      const pad = paddingOf(label.classes)
      const height = Math.max(labelFine.h?.px ?? 0, pad.y * 2 + TEXT_LINE_PX)
      if (height >= WCAG_MIN_TARGET_PX) continue
      findings.push({
        line,
        tag: m[1],
        kind: 'below-wcag-minimum',
        px: height,
        token: pad.y > 0 ? `label p-y ${pad.y}px` : 'label, no padding',
      })
      continue
    }
    findings.push({
      line,
      tag: m[1],
      kind: 'below-wcag-minimum',
      px: smallest?.px ?? NATIVE_INPUT_PX,
      token: smallest?.token ?? 'native default',
    })
  }
  return findings
}

/**
 * Every hand-written control the three rules can see: a fixed small box, a box made of padding
 * around an icon, and a native input or select (#3931). A `role="button|switch|checkbox|tab|
 * menuitem"` on an element that is not a control is measured the same way as one that is.
 */
export function findTouchTargets(source: string): TouchFinding[] {
  const findings = [...findSmallTouchTargets(source), ...findSmallNativeInputs(source)]
  const seen = new Set(findings.map((f) => f.line))
  for (const el of openedTags(source)) {
    const isControl = CONTROL_TAGS.includes(el.name) && (el.name !== 'a' || /\bhref\b/.test(el.tag))
    if (!isControl && !el.role) continue
    if (isControl && seen.has(source.slice(0, el.start).split('\n').length)) continue
    const line = source.slice(0, el.start).split('\n').length
    const { fine } = classTargetSize(el.classes)
    const dims = [fine.h, fine.w].filter((d): d is Dim => !!d)
    if (dims.length) {
      // A fixed box is the rule above's job; here only elements it cannot see are measured.
      if (isControl) continue
      const smallest = dims.reduce((a, b) => (b.px < a.px ? b : a))
      if (smallest.px < WCAG_MIN_TARGET_PX)
        findings.push({
          line,
          tag: el.role ? `${el.name}[role=${el.role}]` : el.name,
          kind: 'below-wcag-minimum',
          px: smallest.px,
          token: smallest.token,
        })
      else if (!reachesCoarseTarget(el.classes))
        findings.push({
          line,
          tag: el.role ? `${el.name}[role=${el.role}]` : el.name,
          kind: 'below-coarse-target',
          px: smallest.px,
          token: smallest.token,
        })
      continue
    }
    const pad = paddingOf(el.classes)
    if (pad.x === 0 && pad.y === 0) continue
    const icon = childIconPx(source, el.start, el.name)
    if (icon === null) continue
    const h = pad.y * 2 + icon
    const w = pad.x * 2 + icon
    const box = Math.min(h, w)
    const token = `${pad.y > 0 ? `py-${pad.y}px` : 'no py'}/${pad.x > 0 ? `px-${pad.x}px` : 'no px'} + icon ${icon}px`
    if (box < WCAG_MIN_TARGET_PX)
      findings.push({
        line,
        tag: el.role ? `${el.name}[role=${el.role}]` : el.name,
        kind: 'below-wcag-minimum',
        px: box,
        token,
      })
    else if (box < COARSE_TARGET_PX && !reachesCoarseTarget(el.classes))
      findings.push({
        line,
        tag: el.role ? `${el.name}[role=${el.role}]` : el.name,
        kind: 'below-coarse-target',
        px: box,
        token,
      })
  }
  return findings.sort((a, b) => a.line - b.line)
}
