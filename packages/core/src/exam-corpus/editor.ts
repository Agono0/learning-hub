/**
 * Editor state helpers for authored questions and passages (spec 24/09 ARE-128,
 * ARE-129, ARE-131, ARE-132).
 *
 * The editor screens are thin: every change a button makes is one of these pure
 * functions, so the rules about which option is correct, how a footnote is
 * removed and what the word count is live in one tested place instead of in a
 * component. Nothing here validates: the editor renders `validateExamQuestion`
 * and `validateExamPassage` beside these helpers, so a broken draft can be seen
 * and fixed rather than refused keystroke by keystroke.
 *
 * Every function returns a new draft and never mutates the one it is given, so
 * React state changes stay predictable and undo is a stored draft.
 *
 * Pure: no clock, no IO, no storage.
 */
import { countPassageWords, passageReadingMinutes } from './passages'
import type { ExamPassageDraft, ExamPassageFootnote } from './passages'
import type {
  ExamChoiceOption,
  ExamMediaRef,
  ExamQuestionDraft,
  ExamQuestionPayload,
} from './types'

/** A fresh choice option with a caller-chosen id. */
export function blankChoiceOption(id: string): ExamChoiceOption {
  return { id, text: '', correct: false }
}

/** A fresh question draft: one empty choice option, nothing claimed as correct. */
export function blankQuestionDraft(stableId: string): ExamQuestionDraft {
  return {
    stableId,
    type: 'choice',
    level: 'understand',
    prompt: '',
    promptDirection: 'auto',
    payload: { kind: 'choice', options: [blankChoiceOption('a')], media: [] },
    explanation: '',
    passageStableId: null,
    provenance: { source: 'authored', ref: null, licenseNote: '' },
  }
}

function withOptions(
  draft: ExamQuestionDraft,
  options: readonly ExamChoiceOption[],
): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  return { ...draft, payload: { ...draft.payload, options } }
}

/** Append one option with the given id. */
export function addChoiceOption(draft: ExamQuestionDraft, id: string): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  return withOptions(draft, [...draft.payload.options, blankChoiceOption(id)])
}

/**
 * Remove one option. The last option is kept: a choice question with no
 * options cannot be repaired in the editor, so the button does nothing there.
 */
export function removeChoiceOption(draft: ExamQuestionDraft, id: string): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  if (draft.payload.options.length <= 1) return draft
  return withOptions(
    draft,
    draft.payload.options.filter((option) => option.id !== id),
  )
}

/** Mark one option correct, clearing the others: a single-answer question. */
export function setOptionCorrect(draft: ExamQuestionDraft, id: string): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  return withOptions(
    draft,
    draft.payload.options.map((option) => ({ ...option, correct: option.id === id })),
  )
}

/** Rewrite one option's text. */
export function setOptionText(
  draft: ExamQuestionDraft,
  id: string,
  text: string,
): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  return withOptions(
    draft,
    draft.payload.options.map((option) => (option.id === id ? { ...option, text } : option)),
  )
}

/** Set or clear the per-option feedback (ARE-132 rule 2). */
export function setOptionFeedback(
  draft: ExamQuestionDraft,
  id: string,
  feedback: string,
): ExamQuestionDraft {
  if (draft.payload.kind !== 'choice') return draft
  return withOptions(
    draft,
    draft.payload.options.map((option) =>
      option.id === id ? { ...option, feedback: feedback === '' ? undefined : feedback } : option,
    ),
  )
}

function withMedia(draft: ExamQuestionDraft, media: readonly ExamMediaRef[]): ExamQuestionDraft {
  const payload: ExamQuestionPayload = { ...draft.payload, media }
  return { ...draft, payload }
}

/** Add one media reference (ARE-131); the id comes from the caller. */
export function addMediaRef(draft: ExamQuestionDraft, ref: ExamMediaRef): ExamQuestionDraft {
  return withMedia(draft, [...(draft.payload.media ?? []), ref])
}

/** Rewrite one media reference by id. */
export function updateMediaRef(
  draft: ExamQuestionDraft,
  id: string,
  patch: Partial<Omit<ExamMediaRef, 'id'>>,
): ExamQuestionDraft {
  return withMedia(
    draft,
    (draft.payload.media ?? []).map((ref) => (ref.id === id ? { ...ref, ...patch } : ref)),
  )
}

/** Remove one media reference by id. */
export function removeMediaRef(draft: ExamQuestionDraft, id: string): ExamQuestionDraft {
  return withMedia(
    draft,
    (draft.payload.media ?? []).filter((ref) => ref.id !== id),
  )
}

/** A fresh passage draft in the given language, direction following it. */
export function blankPassageDraft(
  stableId: string,
  language: 'ar' | 'en' = 'ar',
): ExamPassageDraft {
  return {
    stableId,
    title: '',
    body: '',
    language,
    direction: language === 'ar' ? 'rtl' : 'ltr',
    footnotes: [],
    wordsPerMinute: null,
  }
}

/** Append a footnote anchored to a span of the body. */
export function addFootnote(
  draft: ExamPassageDraft,
  footnote: ExamPassageFootnote,
): ExamPassageDraft {
  return { ...draft, footnotes: [...draft.footnotes, footnote] }
}

/** Rewrite one footnote by id. */
export function updateFootnote(
  draft: ExamPassageDraft,
  id: string,
  patch: Partial<Omit<ExamPassageFootnote, 'id'>>,
): ExamPassageDraft {
  return {
    ...draft,
    footnotes: draft.footnotes.map((note) => (note.id === id ? { ...note, ...patch } : note)),
  }
}

/** Remove one footnote by id. */
export function removeFootnote(draft: ExamPassageDraft, id: string): ExamPassageDraft {
  return { ...draft, footnotes: draft.footnotes.filter((note) => note.id !== id) }
}

/** The counts the passage editor shows live under the body (ARE-129 rule 3). */
export function passageStats(draft: ExamPassageDraft): {
  words: number
  readingMinutes: number | null
} {
  const words = countPassageWords(draft.body)
  return { words, readingMinutes: passageReadingMinutes(words, draft.wordsPerMinute) }
}
