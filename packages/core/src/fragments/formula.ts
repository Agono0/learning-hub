/**
 * FRG-004: a formula kept as text, with a readable description beside it.
 *
 * The text is the truth: it is what gets copied and what a note stores. The
 * description is what a screen reader says and what a person who does not read
 * notation can still use, so it is required rather than optional, and a note in
 * the reader's language rides along for the same reason.
 */
import { fragmentError, type Fragment, type FragmentResult, type FragmentSource } from './types'
import { saveFragment } from './save'

export interface FormulaInput {
  /** The formula in text form, e.g. `E = mc^2` or `\frac{a}{b}`. */
  text: string
  /** The formula in words, e.g. "energy equals mass times the speed of light squared". */
  description: string
  /** A note in Arabic (or the reader's language) explaining it. */
  note?: string
  source?: FragmentSource
  title?: string
  tags?: string[]
  now?: Date
  id?: string
}

/** True when the text looks like something a renderer could typeset. */
export function formulaLooksRenderable(text: string): boolean {
  return /[=^_√∑∫±≈≤≥]|\\[a-zA-Z]+/.test(text)
}

export function formulaFragment(input: FormulaInput): FragmentResult<{ fragment: Fragment }> {
  if (!input.text.trim()) return fragmentError('missing_text')
  if (!input.description.trim()) return fragmentError('missing_description')
  const saved = saveFragment({
    kind: 'text',
    text: input.text,
    title: input.title ?? input.description,
    tags: input.tags,
    source: input.source,
    description: input.description,
    now: input.now,
    id: input.id,
  })
  if (!saved.ok) return saved
  // The Arabic (or reader's language) note sits beside the description, never
  // inside it, so a translator can replace one without touching the other.
  const fragment: Fragment = input.note
    ? { ...saved.fragment, description: `${input.description.trim()}\n${input.note.trim()}` }
    : saved.fragment
  return { ok: true, fragment }
}

/**
 * What "copy" puts on the clipboard: the formula itself. Never the description
 * and never the note, because a formula pasted into a calculator has to be the
 * formula.
 */
export function formulaCopyText(fragment: Fragment): string {
  return fragment.text.trim()
}

/** What the reader hears or reads when the formula is spoken. */
export function formulaSpokenText(fragment: Fragment): string {
  const description = fragment.description?.trim() ?? ''
  return description || fragment.text.trim()
}
