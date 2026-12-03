/**
 * Part notes summary (spec 18/61 TKN-004).
 *
 * The summary is optional and prompted rather than demanded: a part with no summary is a normal part, and the list
 * shows nothing where the summary would be instead of an empty box. A summary is a private note, which is why the
 * export in `chunks/export` never carries it: the plan goes to other people, the summary stays with the reader.
 */

import { normalizeArabic } from '../i18n/arabic-text'
import type { PageRange } from './split'

export const SUMMARY_PROMPT_KEY = 'l6.chunks.summaryPrompt'
export const SUMMARY_PLACEHOLDER_KEY = 'l6.chunks.summaryPlaceholder'
export const SUMMARY_MAX_CHARS = 280

export interface PartSummary {
  id: string
  /** The reader's own words, or null when they chose not to write one. */
  text: string | null
}

/** The prompt a part offers. It names the part so the reader is writing about the part they are in. */
export function summaryPrompt(part: PageRange): { key: string; name: string } {
  return { key: SUMMARY_PROMPT_KEY, name: part.name }
}

/** Saving a summary trims it and refuses nothing: an empty box clears the summary instead of storing whitespace. */
export function setSummary(
  list: readonly PartSummary[],
  id: string,
  text: string | null,
): PartSummary[] {
  const clean = text === null ? null : text.replace(/\s+/g, ' ').trim()
  const value = clean === null || clean === '' ? null : clean.slice(0, SUMMARY_MAX_CHARS)
  return list.map((entry) => (entry.id === id ? { id: entry.id, text: value } : entry))
}

/** One line for the list: the first sentence, clipped, or null when there is nothing to show. */
export function summaryLine(summary: PartSummary | undefined, maxChars = 80): string | null {
  const text = summary?.text ?? null
  if (text === null) return null
  const first = text.split(/(?<=[.!?؟])\s/)[0] ?? text
  return first.length > maxChars ? `${first.slice(0, maxChars - 1).trimEnd()}…` : first
}

/** Search finds a summary under the same fold the rest of the app uses, so a search without marks finds it. */
export function searchSummaries(list: readonly PartSummary[], query: string): PartSummary[] {
  const key = normalizeArabic(query)
  if (key === '') return []
  return list.filter((entry) => entry.text !== null && normalizeArabic(entry.text).includes(key))
}

/** The summaries in list order, for the export that includes them when the reader asks for their own copy. */
export function summariesInOrder(
  parts: readonly PageRange[],
  list: readonly PartSummary[],
): Array<{ part: PageRange; text: string | null }> {
  return parts.map((part) => ({
    part,
    text: list.find((entry) => entry.id === part.id)?.text ?? null,
  }))
}

/**
 * The prompt template with the part's own name and pages filled in, so the same sentence works in
 * both languages: `{name}`, `{start}` and `{end}` are the only placeholders.
 */
export function fillTemplate(template: string, part: PageRange): string {
  return template
    .replaceAll('{name}', part.name)
    .replaceAll('{start}', String(part.start))
    .replaceAll('{end}', String(part.end))
}
