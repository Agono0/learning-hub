/**
 * Exam passages (spec 24/09 ARE-129). A passage is the text a set of questions
 * reads from: authored rich text with a declared language and direction, and
 * optional glossary footnotes that attach to a selected span.
 *
 * Two rules shape this module:
 * - the author declares the language and the direction follows, but may be
 *   overridden (LAN-003), so `direction` is stored rather than derived;
 * - a passage a running exam reads from is locked for edits until that attempt
 *   closes (rule 4), which is why a version freezes its passages as they stood.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamTextDirection } from './types'

/** The languages the regional exam profiles are authored in. */
export type ExamPassageLanguage = 'ar' | 'en'

/**
 * A glossary footnote: `anchor` is the exact span of the body it attaches to,
 * `text` is the glossary entry. In print the markers become endnotes (rule 2).
 */
export interface ExamPassageFootnote {
  id: string
  /** The selected span of the body the marker sits on. */
  anchor: string
  text: string
}

/** A passage as an author writes it, before it has an id. */
export interface ExamPassageDraft {
  /** Stable across every edit; statistics and questions refer to this (ARE-211). */
  stableId: string
  title: string
  body: string
  language: ExamPassageLanguage
  /** Derived from the language when the author leaves it `auto` (LAN-003). */
  direction: ExamTextDirection
  footnotes: readonly ExamPassageFootnote[]
  /**
   * Reading speed for this passage's estimate, in words per minute. Null falls
   * back to the profile's number; the estimate is a hint, never a gate.
   */
  wordsPerMinute: number | null
}

/** A stored passage, with the counts the editor shows. */
export interface ExamPassage extends ExamPassageDraft {
  id: number
  profileId: number
  /** Words in the body, counted the way Arabic and English both expect (rule 3). */
  wordCount: number
  /** Minutes at `wordsPerMinute`, or null when no speed is set. */
  readingMinutes: number | null
  retiredAt: string | null
  createdAt: string
  updatedAt: string
}

/** A passage pinned into a published version, exactly as it read then. */
export interface ExamPassageAtVersion {
  stableId: string
  title: string
  body: string
  language: ExamPassageLanguage
  direction: ExamTextDirection
  footnotes: readonly ExamPassageFootnote[]
  wordCount: number
}

/** Stable violation codes; the editor switches on these, never on text. */
export type ExamPassageViolationCode =
  | 'passage_stable_id_missing'
  | 'passage_title_missing'
  | 'passage_body_missing'
  | 'passage_language_invalid'
  | 'passage_direction_invalid'
  | 'passage_footnote_id_duplicate'
  | 'passage_footnote_anchor_missing'
  | 'passage_footnote_anchor_not_found'
  | 'passage_footnote_text_missing'
  | 'passage_words_per_minute_invalid'

/** One rejected passage rule: where it failed and what to tell the author. */
export interface ExamPassageViolation {
  code: ExamPassageViolationCode
  /** Dotted path inside the draft, e.g. `footnotes.0.anchor`. */
  path: string
  messageKey: string
  params?: Record<string, number | string>
}

const LANGUAGES: readonly ExamPassageLanguage[] = ['ar', 'en']
const DIRECTIONS: readonly ExamTextDirection[] = ['auto', 'ltr', 'rtl']

/**
 * Arabic diacritics (harakat, tanween, shadda, sukun, superscript alef and the
 * Quranic marks). Vowelled text must count the same as unvowelled text (rule 3
 * Arabic and RTL), so they are stripped before splitting.
 */
const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g

/** Strip the marks that must not change a word count. */
export function stripArabicMarks(text: string): string {
  return text.replace(ARABIC_MARKS, '')
}

/**
 * Words in a passage body. Splits on whitespace after stripping Arabic marks,
 * and counts only tokens that carry a letter or a digit, so a bare punctuation
 * mark between two spaces is not a word.
 */
export function countPassageWords(body: string): number {
  return stripArabicMarks(body)
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length
}

/**
 * Reading-time estimate in whole minutes, rounded up, or null when no speed is
 * set. One minute is the floor for a non-empty passage so the editor never
 * shows "0 min" for a one-line passage.
 */
export function passageReadingMinutes(
  wordCount: number,
  wordsPerMinute: number | null,
): number | null {
  if (wordsPerMinute === null || !Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    return null
  }
  if (wordCount <= 0) return 0
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute))
}

const violation = (
  code: ExamPassageViolationCode,
  path: string,
  params?: Record<string, number | string>,
): ExamPassageViolation => ({ code, path, messageKey: `exam.passage.error.${code}`, params })

/**
 * Validate one passage draft. Returns every violation, empty when the draft may
 * be saved. Footnote anchors must appear in the body, because a marker with no
 * span to sit on cannot render.
 */
export function validateExamPassage(draft: ExamPassageDraft): ExamPassageViolation[] {
  const out: ExamPassageViolation[] = []
  if (!draft.stableId || !draft.stableId.trim())
    out.push(violation('passage_stable_id_missing', 'stableId'))
  if (!draft.title || !draft.title.trim()) out.push(violation('passage_title_missing', 'title'))
  if (!draft.body || !draft.body.trim()) out.push(violation('passage_body_missing', 'body'))
  if (!LANGUAGES.includes(draft.language)) {
    out.push(
      violation('passage_language_invalid', 'language', { language: String(draft.language) }),
    )
  }
  if (!DIRECTIONS.includes(draft.direction)) {
    out.push(
      violation('passage_direction_invalid', 'direction', { direction: String(draft.direction) }),
    )
  }
  if (
    draft.wordsPerMinute !== null &&
    (!Number.isFinite(draft.wordsPerMinute) || draft.wordsPerMinute <= 0)
  ) {
    out.push(
      violation('passage_words_per_minute_invalid', 'wordsPerMinute', {
        wordsPerMinute: String(draft.wordsPerMinute),
      }),
    )
  }

  const body = stripArabicMarks(draft.body ?? '')
  const ids = new Set<string>()
  draft.footnotes.forEach((footnote, index) => {
    if (ids.has(footnote.id)) {
      out.push(
        violation('passage_footnote_id_duplicate', `footnotes.${index}.id`, { id: footnote.id }),
      )
    }
    ids.add(footnote.id)
    if (!footnote.anchor || !footnote.anchor.trim()) {
      out.push(violation('passage_footnote_anchor_missing', `footnotes.${index}.anchor`))
    } else if (!body.includes(stripArabicMarks(footnote.anchor))) {
      out.push(
        violation('passage_footnote_anchor_not_found', `footnotes.${index}.anchor`, {
          anchor: footnote.anchor,
        }),
      )
    }
    if (!footnote.text || !footnote.text.trim()) {
      out.push(violation('passage_footnote_text_missing', `footnotes.${index}.text`))
    }
  })

  return out
}

/** The frozen shape a published version stores for one passage. */
export function toPassageAtVersion(draft: ExamPassageDraft): ExamPassageAtVersion {
  return {
    stableId: draft.stableId,
    title: draft.title,
    body: draft.body,
    language: draft.language,
    direction: draft.direction,
    footnotes: draft.footnotes,
    wordCount: countPassageWords(draft.body),
  }
}
