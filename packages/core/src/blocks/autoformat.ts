/**
 * Autoformat input rules (spec 02, BLK-060 to BLK-066). Typing a Markdown prefix at the start of a
 * text block turns the block into what the prefix names: `## ` a level 2 heading, `- ` a bullet,
 * `[] ` a to-do. The editor calls `detectAutoformat` after each input with the block's text and the
 * caret; a result says which type and props to convert to and how much of the text the prefix was.
 * Undoing right after (Backspace at the start of the converted block) turns it back to text
 * through `revertAutoformat`.
 *
 * Prefixes that begin with `> ` are not free (that is the quote), so toggle is `+> ` and callout is
 * `!> `.
 */
import type { BlockProps } from './registry'

export interface Autoformat {
  type: string
  props: BlockProps
  /** The text that stays in the block once the prefix is gone. */
  text: string
  /** A divider or equation has no text row: the editor adds an empty paragraph after it. */
  followWithParagraph?: boolean
}

/** Block types that autoformat may convert from. Code and the rest keep what is typed in them literally. */
export const SOURCE_TYPES: ReadonlySet<string> = new Set([
  'paragraph',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'quote',
  'heading',
  'toggle',
])

interface SpaceRule {
  match: RegExp
  build: (m: RegExpMatchArray) => Omit<Autoformat, 'text'>
}

const SPACE_RULES: readonly SpaceRule[] = [
  { match: /^(#{1,3})$/, build: (m) => ({ type: 'heading', props: { level: m[1]!.length } }) },
  { match: /^[-*+]$/, build: () => ({ type: 'bulleted_list_item', props: {} }) },
  { match: /^\d{1,4}[.)]$/, build: () => ({ type: 'numbered_list_item', props: {} }) },
  { match: /^\[\s?\]$/, build: () => ({ type: 'to_do', props: { checked: false } }) },
  { match: /^\[[xX]\]$/, build: () => ({ type: 'to_do', props: { checked: true } }) },
  { match: /^>$/, build: () => ({ type: 'quote', props: {} }) },
  { match: /^\+>$/, build: () => ({ type: 'toggle', props: { open: false } }) },
  {
    match: /^!>$/,
    build: () => ({ type: 'callout', props: { kind: 'note', icon: '', color: '' } }),
  },
]

/**
 * Check a block's text with the caret at `caret`. The rules fire when the caret sits right after
 * the trigger: the space that completes a prefix, the third backtick of a fence, the third dash of
 * a rule, the second dollar of an equation.
 */
export function detectAutoformat(
  blockType: string,
  text: string,
  caret: number,
): Autoformat | null {
  if (!SOURCE_TYPES.has(blockType)) return null
  const before = text.slice(0, caret)
  const after = text.slice(caret)

  if (before.endsWith(' ')) {
    const prefix = before.slice(0, -1)
    // A numbered list item already numbered stays a list: typing `1. ` again would flatten it.
    for (const rule of SPACE_RULES) {
      const m = prefix.match(rule.match)
      if (!m) continue
      const built = rule.build(m)
      if (built.type === blockType && built.type !== 'heading') return null
      return { ...built, text: after }
    }
    return null
  }

  const fence = before.match(/^```([a-z0-9+#-]{0,20})$/i)
  if (fence && blockType === 'paragraph' && before.length >= 3 && after === '') {
    // The third backtick alone opens a fence; a language typed after it waits for Enter in the editor.
    if (before === '```') {
      return { type: 'code', props: { language: '', wrap: false }, text: '' }
    }
  }
  if (before === '---' && after === '' && blockType === 'paragraph') {
    return { type: 'divider', props: {}, text: '', followWithParagraph: true }
  }
  if (before === '$$' && after === '' && blockType === 'paragraph') {
    return { type: 'equation', props: { tex: '' }, text: '', followWithParagraph: false }
  }
  return null
}

/**
 * What Backspace at the start of a just autoformatted block gives back: the same block as plain
 * text with the prefix restored, so the conversion can be undone without the undo stack.
 */
export function revertAutoformat(applied: Autoformat, original: string): { text: string } {
  return { text: original + applied.text }
}
