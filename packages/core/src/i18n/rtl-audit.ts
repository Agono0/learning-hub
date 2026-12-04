/**
 * Learning HUB: the direction rule set (spec 13 LAN-003, spec 22/06 REL-706).
 *
 * A physical utility (`ml-2`, `left-0`, `text-left`, `border-r`) pins a side to
 * the screen, so an Arabic (right-to-left) screen keeps the English layout. A
 * logical utility (`ms-2`, `start-0`, `text-start`, `border-e`) resolves to the
 * same side in English and mirrors by itself in Arabic, which is why new code
 * must use it.
 *
 * This module is the single rule set: `countPhysicalDirection` is the counter the
 * per-file ratchet uses, and `auditSource` / `rewriteClassList` report and repair
 * the same tokens with their line and column. Both read the same table, so a fix
 * can never drift from the check.
 */

export type DirectionUtilityKind =
  'spacing' | 'inset' | 'text-align' | 'border' | 'radius' | 'float' | 'clear'

export interface DirectionUtility {
  /** The utility as written, without variant prefixes or the negative sign. */
  physical: string
  /** The logical utility that replaces it, same suffix and sign. */
  logical: string
  kind: DirectionUtilityKind
}

export interface DirectionFinding extends DirectionUtility {
  /** The whole token, e.g. `md:-ml-2`. */
  token: string
  /** Variant prefixes, e.g. `md:hover:` (empty string when none). */
  variant: string
  negative: boolean
  /** Offset of the token in the audited source. */
  index: number
  line: number
  column: number
}

interface Rule {
  readonly physical: RegExp
  readonly logical: (m: RegExpMatchArray) => string
  readonly kind: DirectionUtilityKind
}

/** Corner suffixes, physical to logical: left/top-left in English is start in Arabic. */
const CORNERS: Readonly<Record<string, string>> = {
  l: 's',
  r: 'e',
  tl: 'ss',
  tr: 'se',
  bl: 'es',
  br: 'ee',
}

/** The one table. Order matters only where two patterns could match the same token. */
const RULES: readonly Rule[] = [
  { physical: /^ml-(.+)$/, logical: (m) => `ms-${m[1]}`, kind: 'spacing' },
  { physical: /^mr-(.+)$/, logical: (m) => `me-${m[1]}`, kind: 'spacing' },
  { physical: /^pl-(.+)$/, logical: (m) => `ps-${m[1]}`, kind: 'spacing' },
  { physical: /^pr-(.+)$/, logical: (m) => `pe-${m[1]}`, kind: 'spacing' },
  { physical: /^left-(.+)$/, logical: (m) => `start-${m[1]}`, kind: 'inset' },
  { physical: /^right-(.+)$/, logical: (m) => `end-${m[1]}`, kind: 'inset' },
  { physical: /^text-left$/, logical: () => 'text-start', kind: 'text-align' },
  { physical: /^text-right$/, logical: () => 'text-end', kind: 'text-align' },
  {
    physical: /^border-l(-.+)?$/,
    logical: (m) => `border-s${m[1] ?? ''}`,
    kind: 'border',
  },
  {
    physical: /^border-r(-.+)?$/,
    logical: (m) => `border-e${m[1] ?? ''}`,
    kind: 'border',
  },
  {
    physical: /^rounded-(l|r|tl|tr|bl|br)(-.+)?$/,
    logical: (m) => `rounded-${CORNERS[m[1]!]}${m[2] ?? ''}`,
    kind: 'radius',
  },
  { physical: /^float-left$/, logical: () => 'float-start', kind: 'float' },
  { physical: /^float-right$/, logical: () => 'float-end', kind: 'float' },
  { physical: /^clear-left$/, logical: () => 'clear-start', kind: 'clear' },
  { physical: /^clear-right$/, logical: () => 'clear-end', kind: 'clear' },
]

/**
 * The counter behind the per-file ratchet. Kept byte-compatible with the
 * expression it replaces: it matches anywhere in a file, comments included,
 * because the ratchet's baseline was measured that way.
 */
export const PHYSICAL_DIRECTION =
  /(?<![\w-])(?:-?(?:ml|mr|pl|pr)-(?:\d|\[|px|auto)|text-(?:left|right)(?![\w-])|-?(?:left|right)-(?:\d|\[|px|full|1\/2)|rounded-(?:l|r|tl|tr|bl|br)(?:-|(?![\w-]))|border-(?:l|r)(?:-\d|(?![\w-])))/g

/** Number of physical-direction utilities in a source file (ratchet counter). */
export function countPhysicalDirection(source: string): number {
  return (source.match(PHYSICAL_DIRECTION) ?? []).length
}

/** Splits `md:hover:-ml-2` into its variant prefixes and the utility body. */
function splitVariants(token: string): { variant: string; body: string } {
  let depth = 0
  let lastColon = -1
  for (let i = 0; i < token.length; i++) {
    const ch = token[i]
    if (ch === '[' || ch === '(') depth++
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1)
    else if (ch === ':' && depth === 0) lastColon = i
  }
  return lastColon < 0
    ? { variant: '', body: token }
    : { variant: token.slice(0, lastColon + 1), body: token.slice(lastColon + 1) }
}

/** A Tailwind length: a number (with a fraction), an arbitrary value, or a keyword. */
const VALID_VALUE = /^(?:[0-9][\w./]*|\[[^\]]*\]|\([^)]*\)|px|auto|full)$/

/** Classifies one utility token, variant prefixes and a leading `-`/`!` allowed. */
export function classifyUtility(token: string): DirectionUtility | null {
  const { body: afterVariant } = splitVariants(token)
  let body = afterVariant.replace(/^!/, '')
  const negative = body.startsWith('-')
  if (negative) body = body.slice(1)
  for (const rule of RULES) {
    const m = body.match(rule.physical)
    if (!m) continue
    // `right-hand` and `left-nav` are words, not inset utilities: the suffix has to be a length.
    if ((rule.kind === 'spacing' || rule.kind === 'inset') && !VALID_VALUE.test(m[1] ?? ''))
      continue
    return { physical: body, logical: rule.logical(m), kind: rule.kind }
  }
  return null
}

/** The logical token that replaces a physical one, or the token unchanged. */
export function logicalToken(token: string): string {
  const { variant, body: afterVariant } = splitVariants(token)
  const bang = afterVariant.startsWith('!') ? '!' : ''
  const negative = afterVariant.replace(/^!/, '').startsWith('-') ? '-' : ''
  const utility = classifyUtility(token)
  return utility ? `${variant}${bang}${negative}${utility.logical}` : token
}

/** Rewrites one class list. Anything that is not a physical utility is untouched. */
export function rewriteClassList(text: string): string {
  return text
    .split(/(\s+)/)
    .map((chunk) => (/^\s+$/.test(chunk) || chunk === '' ? chunk : logicalToken(chunk)))
    .join('')
}

interface Span {
  start: number
  end: number
  text: string
}

/**
 * String literals in a source file, with comments skipped. A template literal is
 * split around its `${...}` holes, so the holes are audited as code, not as text.
 */
function stringSpans(source: string, base = 0): Span[] {
  const spans: Span[] = []
  const push = (start: number, end: number) =>
    spans.push({ start: base + start, end: base + end, text: source.slice(start, end) })
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (ch === '/' && source[i + 1] === '/') {
      const nl = source.indexOf('\n', i)
      i = nl < 0 ? source.length : nl
      continue
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2)
      i = end < 0 ? source.length : end + 2
      continue
    }
    if (ch === "'" || ch === '"') {
      const quote = ch
      // A JSX attribute value (`className="a b\n c"`) may legally span lines, and a long class
      // list usually does. So may a quoted list someone pastes on its own, or after `(`, `,`, `:`
      // or `[`. A quote that follows a word is prose (an apostrophe), where a newline still ends
      // it, so a stray apostrophe cannot swallow the lines after it.
      let before = i - 1
      while (before >= 0 && /[ \t\r\n]/.test(source[before] as string)) before--
      const multiline = before < 0 || '=(,:['.includes(source[before] as string)
      let j = i + 1
      while (j < source.length) {
        if (source[j] === '\\') j += 2
        else if (source[j] === quote) break
        else if (source[j] === '\n' && !multiline) break
        else j++
      }
      push(i + 1, j)
      i = j + 1
      continue
    }
    if (ch === '`') {
      let j = i + 1
      let segmentStart = j
      while (j < source.length) {
        if (source[j] === '\\') {
          j += 2
          continue
        }
        if (source[j] === '$' && source[j + 1] === '{') {
          push(segmentStart, j)
          const holeStart = j + 2
          let depth = 1
          j += 2
          while (j < source.length && depth > 0) {
            if (source[j] === '{') depth++
            else if (source[j] === '}') depth--
            j++
          }
          // A hole is code: its own string literals are audited, not the hole's text.
          spans.push(...stringSpans(source.slice(holeStart, j - 1), base + holeStart))
          segmentStart = j
          continue
        }
        if (source[j] === '`') break
        j++
      }
      push(segmentStart, j)
      i = j + 1
      continue
    }
    i++
  }
  return spans
}

/** 1-based line and column for an offset in the source. */
function positionOf(source: string, index: number): { line: number; column: number } {
  let line = 1
  let lineStart = 0
  for (let i = 0; i < index && i < source.length; i++) {
    if (source[i] === '\n') {
      line++
      lineStart = i + 1
    }
  }
  return { line, column: index - lineStart + 1 }
}

/** Every physical-direction utility in a source file, with line and column. */
export function auditSource(source: string): DirectionFinding[] {
  const findings: DirectionFinding[] = []
  const spans = stringSpans(source)
  // A pasted class list has no string literal to find, so the text is audited as
  // it stands: the direction page's whole input is a class list.
  if (!spans.length && source.trim() !== '')
    spans.push({ start: 0, end: source.length, text: source })
  for (const span of spans) {
    const re = /\S+/g
    let m: RegExpExecArray | null
    while ((m = re.exec(span.text))) {
      const utility = classifyUtility(m[0])
      if (!utility) continue
      const index = span.start + m.index
      const { variant } = splitVariants(m[0])
      findings.push({
        ...utility,
        token: m[0],
        variant,
        negative: m[0].includes('-') && m[0].replace(/^.*?:/, '').replace(/^!/, '').startsWith('-'),
        index,
        ...positionOf(source, index),
      })
    }
  }
  return findings.sort((a, b) => a.index - b.index)
}

/**
 * Rewrites every physical-direction utility in a source file, keeping variants,
 * the negative sign and arbitrary values. The codemod and the audit therefore
 * read the same table: a fix cannot differ from what the report counted.
 */
export function rewriteSource(source: string): { source: string; changed: number } {
  const findings = auditSource(source)
  if (!findings.length) return { source, changed: 0 }
  let out = source
  for (const finding of [...findings].reverse()) {
    const replacement = logicalToken(finding.token)
    out =
      out.slice(0, finding.index) + replacement + out.slice(finding.index + finding.token.length)
  }
  return { source: out, changed: findings.length }
}

/** Counts by kind, for a report line. */
export function countFindingsByKind(findings: readonly DirectionFinding[]): Record<
  DirectionUtilityKind,
  number
> & {
  total: number
} {
  const out = {
    total: findings.length,
    spacing: 0,
    inset: 0,
    'text-align': 0,
    border: 0,
    radius: 0,
    float: 0,
    clear: 0,
  }
  for (const f of findings) out[f.kind]++
  return out
}
