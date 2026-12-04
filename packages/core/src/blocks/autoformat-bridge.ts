/**
 * The live editor's autoformat (spec 02.06 BLK-120 to BLK-130), on top of the rule engine in
 * `autoformat/index.ts`.
 *
 * The engine decides which family fires and what it matched; this module turns a match into what
 * the block surface applies: the block type and props to convert to (`liveAutoformat`), the text
 * and runs after an inline mark closes (`liveInlineMark`), and the text after smart punctuation
 * (`liveSmartPunctuation`). Every family honours the person's per-family switches from the editor
 * preferences, nothing fires in a code block, in inline code or during IME composition, and the
 * triggers are read in logical text order so they work the same in a right-to-left block.
 *
 * `+> ` (toggle) and `!> ` (callout) are older triggers the engine does not have; they stay, each
 * under the switch of the family it belongs to (quote and callout).
 *
 * Pure: no editor, no storage.
 */
import {
  applyBlockRule,
  applyInlineRule,
  smartPunctuation,
  type EditContext,
  type Family,
  type Transform,
} from './autoformat/index'
import { SOURCE_TYPES, detectAutoformat, type Autoformat } from './autoformat'
import { CALLOUT_KINDS } from './specs'
import { applyMark, editRuns, type MarkKey, type Runs } from './text'

export type FamilyPrefs = Partial<Record<Family, boolean>>

const HEADING_MAX_LEVEL = 3

function contextFor(blockType: string, composing: boolean | undefined): EditContext {
  if (composing) return 'composing'
  if (blockType === 'code') return 'code-block'
  if (
    blockType === 'bulleted_list_item' ||
    blockType === 'numbered_list_item' ||
    blockType === 'to_do'
  )
    return 'list-item'
  return 'paragraph'
}

function toAutoformat(transform: Transform, blockType: string): Autoformat | null {
  const text = transform.rest
  switch (transform.kind) {
    case 'heading': {
      const level = Number(transform.meta?.level ?? 1)
      if (level > HEADING_MAX_LEVEL) return null
      return { type: 'heading', props: { level }, text }
    }
    case 'bullet':
      return blockType === 'bulleted_list_item'
        ? null
        : { type: 'bulleted_list_item', props: {}, text }
    case 'ordered':
      return blockType === 'numbered_list_item'
        ? null
        : { type: 'numbered_list_item', props: {}, text }
    case 'todo':
      return {
        type: 'to_do',
        props: { checked: transform.meta?.checked === true },
        text,
      }
    case 'quote':
      return blockType === 'quote' ? null : { type: 'quote', props: {}, text }
    case 'callout': {
      const typed = String(transform.meta?.type ?? 'note')
      const kind = (CALLOUT_KINDS as readonly string[]).includes(typed) ? typed : 'note'
      return { type: 'callout', props: { kind, icon: '', color: '' }, text }
    }
    case 'code':
      return {
        type: 'code',
        props: { language: String(transform.meta?.language ?? ''), wrap: false },
        text: '',
      }
    case 'divider':
      return { type: 'divider', props: {}, text: '', followWithParagraph: true }
    case 'equation':
      return { type: 'equation', props: { tex: '' }, text: '' }
    default:
      return null
  }
}

/**
 * What typing at `caret` turns the block into, or null. A block rule fires on the completing
 * character; the code fence fires on Enter (`enter`). Divider, equation and fence only fire from a
 * plain paragraph, so a list item that happens to read `---` stays text.
 */
export function liveAutoformat(input: {
  blockType: string
  text: string
  caret: number
  enter?: boolean
  composing?: boolean
  prefs?: FamilyPrefs
}): Autoformat | null {
  if (!SOURCE_TYPES.has(input.blockType)) return null
  const context = contextFor(input.blockType, input.composing)
  const hit = applyBlockRule({
    text: input.text,
    caret: input.caret,
    enter: input.enter,
    context,
    prefs: input.prefs,
  })
  if (hit) {
    const out = toAutoformat(hit, input.blockType)
    if (out === null) return null
    const paragraphOnly = out.type === 'divider' || out.type === 'equation' || out.type === 'code'
    if (paragraphOnly && input.blockType !== 'paragraph') return null
    return out
  }
  if (input.enter || context === 'composing') return null
  const older = detectAutoformat(input.blockType, input.text, input.caret)
  if (older === null) return null
  const family: Family | null =
    older.type === 'toggle' ? 'quote' : older.type === 'callout' ? 'callout' : null
  if (family === null) return null
  return (input.prefs?.[family] ?? true) ? older : null
}

const MARK_FOR: Record<string, MarkKey> = { bold: 'b', italic: 'i', strike: 's', code: 'code' }

export interface InlineApplied {
  text: string
  runs: Runs
  /** The caret after the delimiters are gone, in UTF-16 units. */
  caret: number
}

/**
 * A closing delimiter turns the span between the delimiters into a mark and removes the
 * delimiters. The text outside the span keeps its own marks; offsets are UTF-16 plain offsets, the
 * unit the runs use.
 */
export function liveInlineMark(input: {
  blockType: string
  text: string
  caret: number
  runs: Runs
  composing?: boolean
  prefs?: FamilyPrefs
}): InlineApplied | null {
  if (!SOURCE_TYPES.has(input.blockType)) return null
  const hit = applyInlineRule({
    text: input.text,
    caret: input.caret,
    context: contextFor(input.blockType, input.composing),
    prefs: input.prefs,
  })
  if (hit === null) return null
  const key = MARK_FOR[hit.kind]
  const inner = String(hit.meta?.text ?? '')
  if (key === undefined || inner === '') return null
  const start = input.caret - hit.reverse.length
  const text = input.text.slice(0, start) + inner + hit.rest
  const edited = editRuns(input.runs, text)
  return {
    text,
    runs: applyMark(edited, start, start + inner.length, key),
    caret: start + inner.length,
  }
}

/** Smart punctuation applied to the text before the caret, only when the person turned it on. */
export function liveSmartPunctuation(input: {
  blockType: string
  text: string
  caret: number
  composing?: boolean
  prefs?: FamilyPrefs
}): { text: string; caret: number } | null {
  if (input.prefs?.['smart-punctuation'] !== true) return null
  if (contextFor(input.blockType, input.composing) === 'composing') return null
  if (input.blockType === 'code') return null
  const before = input.text.slice(0, input.caret)
  if (!/["'.]$/.test(before)) return null
  const next = smartPunctuation(before)
  if (next === before) return null
  return { text: next + input.text.slice(input.caret), caret: next.length }
}
