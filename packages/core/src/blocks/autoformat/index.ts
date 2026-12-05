/**
 * Autoformat input rules (spec 02.06 BLK-120 to BLK-130).
 *
 * Block rules fire on the space or character that completes the trigger and
 * inline rules fire on the closing delimiter. Only the text before the caret
 * takes part in a block match, and the text after the caret is preserved.
 * No rule fires inside a code block, inside inline code, or during IME
 * composition. Each family has an id and a preference boolean; every family
 * defaults on except smart punctuation. At most one rule fires per keystroke
 * and the fixed registry order decides a tie. Triggers are read in logical
 * text order, so they behave the same in a right-to-left block.
 *
 * Pure: no storage, no editor. The caller applies the transform.
 */

export const FAMILIES = [
  'heading',
  'list',
  'quote',
  'callout',
  'code-fence',
  'divider',
  'inline-marks',
  'equation',
  'smart-punctuation',
] as const

export type Family = (typeof FAMILIES)[number]

/** Every family except smart punctuation defaults on. */
export const DEFAULT_PREFS: Readonly<Record<Family, boolean>> = {
  heading: true,
  list: true,
  quote: true,
  callout: true,
  'code-fence': true,
  divider: true,
  'inline-marks': true,
  equation: true,
  'smart-punctuation': false,
}

/** The fixed order that decides a tie. Tested as a constant. */
export const RULE_ORDER: readonly Family[] = [
  'code-fence',
  'divider',
  'equation',
  'heading',
  'list',
  'callout',
  'quote',
  'inline-marks',
  'smart-punctuation',
]

export type EditContext = 'paragraph' | 'list-item' | 'code-block' | 'inline-code' | 'composing'

export interface RuleInput {
  /** The block text. */
  text: string
  /** Caret offset in code units. */
  caret: number
  /** True when the keystroke was Enter, which the fence rule needs. */
  enter?: boolean
  context?: EditContext
  prefs?: Partial<Record<Family, boolean>>
}

export interface Transform {
  family: Family
  kind: string
  /** Text after the trigger, kept as it was. */
  rest: string
  /** The literal characters to put back on reversal. */
  reverse: string
  meta?: Record<string, string | number | boolean>
}

const CALLOUT_TYPES = [
  'note',
  'tip',
  'warning',
  'danger',
  'info',
  'success',
  'question',
  'failure',
  'example',
  'quote',
] as const
export type CalloutType = (typeof CALLOUT_TYPES)[number]

const enabled = (family: Family, prefs: Partial<Record<Family, boolean>> | undefined): boolean =>
  prefs?.[family] ?? DEFAULT_PREFS[family]

/** Code, inline code and composition never fire any rule. */
export function blockedContext(context: EditContext | undefined): boolean {
  return context === 'code-block' || context === 'inline-code' || context === 'composing'
}

function headingMatch(before: string): Transform | null {
  const m = /^(#{1,6}) $/.exec(before)
  if (!m) return null
  const level = m[1]!.length
  return { family: 'heading', kind: 'heading', rest: '', reverse: `${m[1]} `, meta: { level } }
}

function listMatch(before: string): Transform | null {
  const bullet = /^([-*+]) $/.exec(before)
  if (bullet) return { family: 'list', kind: 'bullet', rest: '', reverse: `${bullet[1]} ` }
  const ordered = /^(\d{1,9})[.)] $/.exec(before)
  if (ordered)
    return {
      family: 'list',
      kind: 'ordered',
      rest: '',
      reverse: `${ordered[1]}. `,
      meta: { start: Number(ordered[1]) },
    }
  const todo = /^\[( |x|X)?\] $/.exec(before)
  if (todo)
    return {
      family: 'list',
      kind: 'todo',
      rest: '',
      reverse: `${todo[0]!.trim()} `,
      meta: { checked: (todo[1] ?? '').toLowerCase() === 'x' },
    }
  return null
}

function calloutMatch(before: string): Transform | null {
  const m = /^> \[!([A-Za-z]+)\] $/.exec(before)
  if (!m) return null
  const typed = m[1]!.toLowerCase()
  const known = (CALLOUT_TYPES as readonly string[]).includes(typed)
  if (!known) return null
  return {
    family: 'callout',
    kind: 'callout',
    rest: '',
    reverse: `> [!${m[1]}] `,
    meta: { type: typed as CalloutType },
  }
}

function quoteMatch(before: string): Transform | null {
  return /^> $/.test(before) ? { family: 'quote', kind: 'quote', rest: '', reverse: '> ' } : null
}

/** Three or more of one character, alone in the block, fires on the third character. */
function dividerMatch(before: string): Transform | null {
  const m = /^(-{3,}|\*{3,}|_{3,})$/.exec(before)
  if (!m) return null
  return { family: 'divider', kind: 'divider', rest: '', reverse: m[1]! }
}

function fenceMatch(before: string, enter: boolean | undefined): Transform | null {
  if (!enter) return null
  const m = /^```([A-Za-z0-9+#._-]*)$/.exec(before)
  if (!m) return null
  const language = m[1] ?? ''
  return {
    family: 'code-fence',
    kind: 'code',
    rest: '',
    reverse: `\`\`\`${language}`,
    meta: { language },
  }
}

function equationMatch(before: string): Transform | null {
  return /^\$\$ $/.test(before)
    ? { family: 'equation', kind: 'equation', rest: '', reverse: '$$ ' }
    : null
}

const BLOCK_MATCHERS: Readonly<
  Record<string, (before: string, enter: boolean | undefined) => Transform | null>
> = {
  'code-fence': (before, enter) => fenceMatch(before, enter),
  divider: (before) => dividerMatch(before),
  equation: (before) => equationMatch(before),
  heading: (before) => headingMatch(before),
  list: (before) => listMatch(before),
  callout: (before) => calloutMatch(before),
  quote: (before) => quoteMatch(before),
}

/** Applies at most one block rule, in the fixed registry order. */
export function applyBlockRule(input: RuleInput): Transform | null {
  if (blockedContext(input.context)) return null
  const before = input.text.slice(0, input.caret)
  for (const family of RULE_ORDER) {
    const matcher = BLOCK_MATCHERS[family]
    if (!matcher || !enabled(family, input.prefs)) continue
    const hit = matcher(before, input.enter)
    if (hit) return { ...hit, rest: input.text.slice(input.caret) }
  }
  return null
}

const INLINE = [
  { delim: '**', kind: 'bold' },
  { delim: '~~', kind: 'strike' },
  { delim: '`', kind: 'code' },
  { delim: '*', kind: 'italic' },
  { delim: '_', kind: 'italic' },
] as const

const isSpace = (ch: string | undefined): boolean => ch === undefined || /\s/.test(ch)

/** Inline marks fire on the closing delimiter only, with text between and the flanking rule applied. */
export function applyInlineRule(input: RuleInput): Transform | null {
  if (blockedContext(input.context)) return null
  if (!enabled('inline-marks', input.prefs)) return null
  const before = input.text.slice(0, input.caret)
  for (const rule of INLINE) {
    if (!before.endsWith(rule.delim)) continue
    const closeStart = before.length - rule.delim.length
    const openStart = before.lastIndexOf(rule.delim, closeStart - rule.delim.length)
    if (openStart < 0) continue
    const inner = before.slice(openStart + rule.delim.length, closeStart)
    if (inner.trim() === '') continue
    const charBeforeOpen = before[openStart - 1]
    const charAfterClose = input.text[closeStart + rule.delim.length]
    // Intra-word letters on both sides never fire.
    if (charBeforeOpen && charAfterClose && !isSpace(charBeforeOpen) && !isSpace(charAfterClose))
      continue
    return {
      family: 'inline-marks',
      kind: rule.kind,
      rest: input.text.slice(input.caret),
      reverse: `${rule.delim}${inner}${rule.delim}`,
      meta: { text: inner },
    }
  }
  return null
}

/** Smart punctuation replaces typed ASCII with typographic characters. Off by default. */
export function smartPunctuation(before: string): string {
  return before
    .replace(/(^|[\s([{])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/(^|[\s([{])'/g, '$1\u2018')
    .replace(/'/g, '\u2019')
    .replace(/\.\.\./g, '\u2026')
}

/** The literal characters that come back when the transform is reversed inside the undo window. */
export function reverseText(transform: Transform, kept: string): string {
  return `${transform.reverse}${kept}`
}
