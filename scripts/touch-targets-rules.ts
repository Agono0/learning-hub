/**
 * Touch-target rules for hand-written controls, as a source-text analyzer.
 *
 * The kit primitives (Button, IconButton, Toggle) already grow to 44px on a coarse pointer; an
 * IconButton call site that leaves the primitive's own sizing alone is credited for that (see
 * creditsPrimitive), and one that pins a box still has to prove itself. Raw
 * `<button>`, `<a>` and `<summary>` elements with a fixed small box do not. This module reads a
 * source file and reports those.
 *
 * Pure and string-based: no DOM, no filesystem. `scripts/check-touch-targets.mjs` does the file
 * walking. The floors it applies stay in product code, at `packages/core/src/touch-targets`, because
 * they are rules this app's own controls have to meet; the parsing that applies them is a lint rule
 * and lives here, beside its only caller.
 */
import { COARSE_TARGET_PX, WCAG_MIN_TARGET_PX } from '../packages/core/src/touch-targets/index.ts'

const CONTROL_TAGS = ['button', 'a', 'Link', 'summary', 'IconButton', 'input', 'select', 'textarea']

/**
 * Roles that make a plain element a control, so its box has to meet the same floor.
 *
 * A `div` with `role="button"` is a button to a person and to a screen reader. The tag scan cannot
 * see it, because the tag is not in `CONTROL_TAGS`, so until #3931 the gate measured five tags and
 * "0 small controls" meant "no small fixed box on a button, link, summary or IconButton" and
 * nothing more.
 */
const CONTROL_ROLES = [
  'button',
  'checkbox',
  'switch',
  'tab',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'slider',
  'spinbutton',
]

/**
 * Input types that draw no box a person can hit, so their size is not a touch target.
 *
 * `hidden` has no box at all; `range`, `color` and `file` draw the browser's own widget, whose hit
 * area is not the element's `h-*` class. Everything else - checkbox, radio, text, search, number -
 * is drawn by the page and is measured.
 */
const BOXLESS_INPUT_TYPES = ['hidden', 'file', 'range', 'color']
/** A line box at the repo's `text-sm`, for a label whose height comes from its text. */
const TEXT_LINE_PX = 20
/** The box a browser draws for a checkbox or radio that sets no size of its own. */
const NATIVE_INPUT_PX = 13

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
  min: { h?: Dim; w?: Dim }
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
  // A fine-pointer min-h lifts a smaller fixed h, and a floor beats a box derived from padding:
  // `min-h-11` says the control is at least 44px tall whatever its content measures.
  const min: { h?: Dim; w?: Dim } = {}
  for (const a of ['h', 'w'] as const) {
    const lift = minFine[a]
    if (lift === undefined) continue
    min[a] = { px: lift, token: `min-${a}-${lift / 4}` }
    if (fine[a] && fine[a]!.px < lift) fine[a] = { px: lift, token: fine[a]!.token }
  }
  return { fine, coarse, min }
}

const PADDING = /^(p|px|py|pt|pb|pl|pr|ps|pe)-(.+)$/

/**
 * The padding a class list gives on a fine pointer, per axis, in px.
 *
 * A control with no `h-`/`w-`/`size-` token still has a box when it has padding: the box is the
 * padding plus what it wraps. Without this the analyzer measured such a control as nothing at all,
 * and an icon-only button - `p-2` around a `size-3.5` glyph, 30x30 - read as no box, so
 * `findSmallTouchTargets` returned no finding for it and the ratchet reported zero (#3997's seven
 * controls left the baseline that way: the scanner stopped seeing them, so their entries looked
 * like slack and were dropped).
 */
export function classPadding(classes: string[]): { x?: Dim; y?: Dim } {
  const side = { l: 0, r: 0, t: 0, b: 0 }
  const token: Record<'l' | 'r' | 't' | 'b', string | undefined> = {
    l: undefined,
    r: undefined,
    t: undefined,
    b: undefined,
  }
  const add = (s: 'l' | 'r' | 't' | 'b', px: number, raw: string) => {
    if (px > side[s]) {
      side[s] = px
      token[s] = raw
    }
  }
  for (const raw of classes) {
    // A variant (hover:, md:, pointer-coarse:) does not set the base box.
    if (raw.includes(':')) continue
    const m = PADDING.exec(raw)
    if (!m) continue
    const px = sizeTokenPx(m[2])
    if (px === null) continue
    const edges = m[1]
    if (edges === 'p') for (const s of ['l', 'r', 't', 'b'] as const) add(s, px, raw)
    else if (edges === 'px') for (const s of ['l', 'r'] as const) add(s, px, raw)
    else if (edges === 'py') for (const s of ['t', 'b'] as const) add(s, px, raw)
    else if (edges === 'pl' || edges === 'ps') add('l', px, raw)
    else if (edges === 'pr' || edges === 'pe') add('r', px, raw)
    else if (edges === 'pt') add('t', px, raw)
    else add('b', px, raw)
  }
  const out: { x?: Dim; y?: Dim } = {}
  const x = side.l + side.r
  const y = side.t + side.b
  const join = (a: string | undefined, b: string | undefined) =>
    a === b ? (a ?? '') : [a, b].filter(Boolean).join('+')
  if (x) out.x = { px: x, token: join(token.l, token.r) }
  if (y) out.y = { px: y, token: join(token.t, token.b) }
  return out
}

/**
 * Same-file `const NAME = 'literal'` declarations, so a class that is interpolated can be read.
 *
 * A control that takes its coarse override from a constant - ``className={`h-8 ${COARSE}`}`` - used
 * to read as a small control: the class scan stopped at the interpolation and never saw the token
 * that grows it, so a control that reaches 44px was reported as if it did not. Reading the constant
 * is reading the same text the page renders. Only a plain string-literal initialiser is resolved;
 * an expression is left alone, because guessing it would invent a box.
 */
export function constStrings(source: string): Map<string, string> {
  const out = new Map<string, string>()
  const re = /\bconst\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=\n]+)?=\s*(['"])((?:\\.|[^\\'"\n])*)\2/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) out.set(m[1], m[3])
  return out
}

/** Substitute `${NAME}` for a same-file constant, inside a longer class string too. */
function expandConsts(text: string, consts: Map<string, string>): string {
  if (consts.size === 0) return text
  let out = text
  // A constant may itself name another one; four passes is more than any real file needs.
  for (let pass = 0; pass < 4; pass++) {
    const next = out.replace(
      /\$\{\s*([A-Za-z_$][\w$]*)\s*\}/g,
      (all, name: string) => consts.get(name) ?? all,
    )
    if (next === out) break
    out = next
  }
  return out
}

/** The children of the element whose opening tag ends at `from`, or null when it has none. */
function innerOf(source: string, from: number, tag: string): string | null {
  const re = new RegExp(`<${tag}(?=[\\s>/])|</${tag}\\s*>`, 'g')
  re.lastIndex = from
  let depth = 1
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    if (m[0].startsWith('</')) {
      depth--
      if (depth === 0) return source.slice(from, m.index)
    } else depth++
  }
  return null
}

/**
 * The fixed box of a control's single element child, when that is all it wraps.
 *
 * An icon-only control's size lives on the glyph (`size-3.5`, `h-4 w-4`), never on the button, so
 * the button's own class list says nothing about its box. Only a single element child counts: with
 * more than one the content, not the icon, sets the height.
 */
function singleChildSize(
  inner: string | null,
  consts: Map<string, string> = new Map(),
): { h?: Dim; w?: Dim } | null {
  if (!inner) return null
  const opens = [...inner.matchAll(/<([A-Za-z][\w.]*)(?=[\s>/])/g)]
  if (opens.length !== 1) return null
  const at = opens[0].index!
  const close = tagEnd(inner, at + opens[0][0].length)
  if (close < 0) return null
  // Words or a child expression make the control as wide as its content, so the padding box is a
  // floor for the height and says nothing about the width. `<button className="p-1"><X /></button>`
  // is measured; `<button className="p-1"><X /> {label}</button>` is not (#3931).
  const rest = (inner.slice(0, at) + inner.slice(close + 1)).replace(/<\/[A-Za-z][\w.]*\s*>/g, '')
  if (rest.trim() !== '' || /[{}]/.test(rest)) return null
  const opening = inner.slice(at, close + 1)
  const classes = stringLiterals(opening)
    .flatMap((s) => expandConsts(s, consts).split(/\s+/))
    .filter(Boolean)
  const { fine } = classTargetSize(classes)
  if (fine.h || fine.w) return { h: fine.h, w: fine.w }
  // An icon can carry its size as a prop instead of a class: `<GripVertical size={16} />` reads as
  // no box at all, which is how a 24px grip stayed invisible to this rule (#3931).
  const prop = /\bsize\s*=\s*\{\s*(\d+(?:\.\d+)?)\s*\}/.exec(opening)
  if (prop) {
    const px = Number(prop[1])
    return { h: { px, token: `size={${prop[1]}}` }, w: { px, token: `size={${prop[1]}}` } }
  }
  return null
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

/**
 * Does an IconButton call site leave the primitive's own coarse sizing in charge?
 *
 * True only when the call site passes no `size` prop and no class that fixes a box (`h-*`, `w-*`,
 * `min-h-*`, `min-w-*`, `size-*`). Anything else falls through to the ordinary check, so a call site
 * that pins a box - or that asks for a size the primitive does not grow - still has to prove itself.
 */
export function creditsPrimitive(tag: string, classes: string[]): boolean {
  if (/(?:^|\s)size\s*=/.test(tag)) return false
  return !classes.some((c) => /^(?:min-)?[hw]-/.test(c) || /^size-/.test(c))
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
/**
 * Ranges of `<label ...>...</label>`, so a native input that sets no box of its own is measured by
 * the label it sits in: the label is the hit area.
 */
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

export function findSmallTouchTargets(source: string): TouchFinding[] {
  const findings: TouchFinding[] = []
  const consts = constStrings(source)

  /** Measure one opening tag and record a finding when its box misses the floor. */
  const inspect = (index: number, tagName: string, tag: string, end: number) => {
    // Elements that are not interactive on their own (no href, no onClick) are skipped for <a>.
    if (tagName === 'a' && !/\bhref\b/.test(tag)) return
    if (tagName === 'input') {
      const type = /\btype\s*=\s*["'`]([a-zA-Z]+)["'`]/.exec(tag)?.[1]?.toLowerCase()
      if (type && BOXLESS_INPUT_TYPES.includes(type)) return
    }
    const classes = stringLiterals(tag)
      .flatMap((s) => expandConsts(s, consts).split(/\s+/))
      .filter(Boolean)
    // The kit primitive grows itself: IconButton emits [@media(pointer:coarse)]:h-11 and w-11 for
    // every size but lg, so a call site that passes no size prop and no box class already reaches
    // the coarse floor. Those classes are written inside the primitive, never at the call site, so
    // reading the call site alone reported controls that had been 44px all along - and a baseline
    // row for a control that can never be fixed is a lie in a ratchet.
    if (tagName === 'IconButton' && creditsPrimitive(tag, classes)) return
    const { fine, coarse, min } = classTargetSize(classes)
    // A box that is not fixed on both axes is padding plus what it wraps: `p-2` around a single
    // `size-3.5` glyph is 30x30, not nothing.
    let h = fine.h
    let w = fine.w
    if (!h || !w) {
      const pad = classPadding(classes)
      const child = /\/\s*>$/.test(tag)
        ? null
        : singleChildSize(innerOf(source, end + 1, tagName), consts)
      if (child && (pad.x || pad.y)) {
        if (!h && child.h && pad.y)
          h = { px: child.h.px + pad.y.px, token: `${pad.y.token}+${child.h.token}` }
        if (!w && child.w && pad.x)
          w = { px: child.w.px + pad.x.px, token: `${pad.x.token}+${child.w.token}` }
      }
    }
    // A floor beats a derived box on either axis.
    if (h && min.h && min.h.px > h.px) h = min.h
    if (w && min.w && min.w.px > w.px) w = min.w
    const dims: Array<Dim & { axis: 'h' | 'w' }> = []
    if (h) dims.push({ ...h, axis: 'h' })
    if (w) dims.push({ ...w, axis: 'w' })
    if (dims.length === 0) {
      // A checkbox or radio draws its own box at about 13px and sets no class to say so, so the
      // fixed-box and padding paths above see nothing at all. What makes it hittable is the label it
      // sits in: a padded label is the hit area, and a label with no padding leaves the browser's
      // 13px box as the target (#3931).
      const type = /\btype\s*=\s*["'`]([a-zA-Z]+)["'`]/.exec(tag)?.[1]?.toLowerCase()
      if (tagName === 'input' && (type === 'checkbox' || type === 'radio')) {
        const line = source.slice(0, index).split('\n').length
        const label = labelRanges(source).find((r) => index > r.start && index < r.end)
        if (!label) {
          findings.push({
            line,
            tag: tagName,
            kind: 'below-wcag-minimum',
            px: NATIVE_INPUT_PX,
            token: 'native default',
          })
          return
        }
        const { fine: labelFine } = classTargetSize(label.classes)
        const pad = classPadding(label.classes)
        const height = Math.max(labelFine.h?.px ?? 0, (pad.y?.px ?? 0) * 2 + TEXT_LINE_PX)
        if (height >= WCAG_MIN_TARGET_PX) return
        findings.push({
          line,
          tag: tagName,
          kind: 'below-wcag-minimum',
          px: height,
          token: (pad.y?.px ?? 0) > 0 ? `label p-y ${pad.y?.px}px` : 'label, no padding',
        })
      }
      return
    }
    // Inline links in running text are exempt under WCAG 2.5.8; only boxed controls count.
    const smallest = dims.reduce((a, b) => (b.px < a.px ? b : a))
    const line = source.slice(0, index).split('\n').length
    if (smallest.px < WCAG_MIN_TARGET_PX) {
      findings.push({
        line,
        tag: tagName,
        kind: 'below-wcag-minimum',
        px: smallest.px,
        token: smallest.token,
      })
    } else if (
      // Every dimension the control has, not only the smallest: an icon button that grows to 44 tall
      // on a coarse pointer and stays 26 wide is still a 26px target (#3931).
      dims.some((d) => Math.max(d.px, coarse[d.axis]?.px ?? 0) < COARSE_TARGET_PX) ||
      !reachesCoarseTarget(classes)
    ) {
      findings.push({
        line,
        tag: tagName,
        kind: 'below-coarse-target',
        px: smallest.px,
        token: smallest.token,
      })
    }
  }

  const open = new RegExp(`<(${CONTROL_TAGS.join('|')})(?=[\\s>/])`, 'g')
  let m: RegExpExecArray | null
  while ((m = open.exec(source))) {
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    inspect(m.index, m[1], source.slice(m.index, end + 1), end)
  }

  // The role pass: an element whose tag is not a control tag but whose opening tag declares a
  // control role gets the same measurement. A separate scan because the role lives inside the
  // opening tag, where a tag-name pattern cannot see it (#3931).
  const anyOpen = /<([A-Za-z][\w.]*)(?=[\s>/])/g
  while ((m = anyOpen.exec(source))) {
    if (CONTROL_TAGS.includes(m[1])) continue
    const end = tagEnd(source, m.index + m[0].length)
    if (end < 0) continue
    const tag = source.slice(m.index, end + 1)
    const role = /\brole\s*=\s*["'`]([a-zA-Z]+)["'`]/.exec(tag)?.[1]?.toLowerCase()
    if (!role || !CONTROL_ROLES.includes(role)) continue
    inspect(m.index, m[1], tag, end)
  }

  return findings
}
