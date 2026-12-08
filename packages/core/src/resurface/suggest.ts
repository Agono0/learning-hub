/**
 * Suggested highlights from a text (spec 18.68 HLX-003).
 *
 * The candidates come from `extractHighlightCandidates` in `reading.ts`. This
 * module is the checklist around them: nothing is saved until the reader ticks
 * it and presses Save, and the label says plainly that the rules, not a model,
 * chose the sentences.
 */

export interface Suggestion {
  text: string
  checked: boolean
}

/** Rule 4: every candidate starts unchecked, because a tick is the reader's decision. */
export function suggestions(candidates: string[]): Suggestion[] {
  return candidates.map((text) => ({ text, checked: false }))
}

export function toggle(list: Suggestion[], index: number): Suggestion[] {
  return list.map((item, i) => (i === index ? { ...item, checked: !item.checked } : item))
}

/** Rule 4: what Save would store. */
export function selected(list: Suggestion[]): string[] {
  return list.filter((item) => item.checked).map((item) => item.text)
}

/** Rule 4: Save with nothing ticked saves nothing, rather than saving everything. */
export function toSave(list: Suggestion[]): string[] {
  return selected(list)
}

/** Rule 5: the honest label. */
export function label(): { key: string } {
  return { key: 'l7d.resurface.suggestLabel' }
}

export function countText(list: Suggestion[]): {
  key: string
  params: Record<string, string | number>
} {
  return { key: 'l7d.resurface.suggestCount', params: { n: list.length } }
}

/** The strength a saved suggestion starts at, so an accepted suggestion is not treated as a strong highlight. */
export function initialStrength(): number {
  return 0.5
}
