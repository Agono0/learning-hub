/**
 * The template preview (spec 17.04, TPL-006).
 *
 * The sample values are a fixed set, not a generator, so a screenshot taken today matches the test
 * run tomorrow. The preview updates as the person types, debounced at 200 ms, renders in the
 * interface direction with a toggle for the content direction, and cuts a long template at 2,000
 * characters with a note.
 */

import { renderTemplate } from './template-vars'

/** The fixed samples, one per known variable. */
export const SAMPLE_VALUES: Record<string, string> = {
  title: 'Chapter 3 notes',
  url: 'https://example.com/a',
  site: 'example.com',
  date: '2026-03-04',
  time: '14:05',
  selection: 'the quoted sentence',
  source_app: 'Safari',
  course: 'Biology 101',
}

export const PREVIEW_DEBOUNCE_MS = 200
export const PREVIEW_CHAR_LIMIT = 2000

/** The values the cut note names, so the limit is not written into the sentence. */
export function previewCutParams(): { count: number } {
  return { count: PREVIEW_CHAR_LIMIT }
}

/** The preview body: samples for the known variables, the name in brackets for anything else. */
export function previewBody(body: string): { text: string; cut: boolean; note: string | null } {
  const rendered = renderTemplate(body, SAMPLE_VALUES)
  const withBrackets = rendered.text.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, '[$1]')
  if (withBrackets.length <= PREVIEW_CHAR_LIMIT) {
    return { text: withBrackets, cut: false, note: null }
  }
  return {
    text: withBrackets.slice(0, PREVIEW_CHAR_LIMIT),
    cut: true,
    note: 'capture.template.previewCut',
  }
}

/** A preview is rebuilt at most every 200 ms while the person types (rule 2). */
export function previewDebounce(lastAt: number, now: number): { render: boolean; waitMs: number } {
  const elapsed = now - lastAt
  if (elapsed >= PREVIEW_DEBOUNCE_MS) return { render: true, waitMs: 0 }
  return { render: false, waitMs: PREVIEW_DEBOUNCE_MS - elapsed }
}

/** The interface direction is the default; the content direction is a toggle (rule 4). */
export function previewDirection(
  interfaceDirection: 'rtl' | 'ltr',
  contentOverride: 'rtl' | 'ltr' | null,
): { direction: 'rtl' | 'ltr'; overridden: boolean } {
  if (contentOverride !== null) return { direction: contentOverride, overridden: true }
  return { direction: interfaceDirection, overridden: false }
}
