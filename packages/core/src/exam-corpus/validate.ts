/**
 * Corpus validation and answer-key hashing (spec 24/09 ARE-128, 24/20 ARE-211).
 *
 * Pure and total, like the profile validator: every rule that can reject a
 * question returns a named violation with the path that failed, so the editor
 * points at the exact field instead of showing one generic error. A question
 * that fails here is never saved.
 *
 * The answer key is hashed separately from the wording. A revision that only
 * rewrites a prompt keeps the same key hash, so statistics can aggregate it
 * (ARE-211 rule 2) and a revision that changes the key is flagged instead of
 * silently mixing two different questions (ARE-211 rule 1).
 */
import type {
  ExamMediaRef,
  ExamQuestionDraft,
  ExamQuestionLevel,
  ExamQuestionPayload,
  ExamQuestionType,
} from './types'

/** Stable violation codes. Tests and the UI switch on these, never on text. */
export type ExamCorpusViolationCode =
  | 'stable_id_missing'
  | 'question_type_invalid'
  | 'question_level_invalid'
  | 'question_prompt_missing'
  | 'choice_options_too_few'
  | 'choice_option_text_missing'
  | 'choice_option_id_duplicate'
  | 'choice_correct_count'
  | 'typed_answers_empty'
  | 'typed_answer_blank'
  | 'payload_kind_mismatch'
  | 'option_feedback_blank'
  | 'media_id_duplicate'
  | 'media_kind_invalid'
  | 'media_source_missing'

/** One rejected rule: where it failed, what to tell the author. */
export interface ExamCorpusViolation {
  code: ExamCorpusViolationCode
  /** Dotted path inside the draft, e.g. `payload.options.1.text`. */
  path: string
  /** Message key in the lane catalog, e.g. `exam.corpus.error.choice_correct_count`. */
  messageKey: string
  /** Params the message needs, already counted. */
  params?: Record<string, number | string>
}

const LEVELS: readonly ExamQuestionLevel[] = ['remember', 'understand', 'apply']
const TYPES: readonly ExamQuestionType[] = ['choice', 'typed']

const violation = (
  code: ExamCorpusViolationCode,
  path: string,
  params?: Record<string, number | string>,
): ExamCorpusViolation => ({ code, path, messageKey: `exam.corpus.error.${code}`, params })

/**
 * Validate one question draft against ARE-128 rule 4 and the type rules.
 * Returns every violation, empty when the draft may be saved.
 */
export function validateExamQuestion(draft: ExamQuestionDraft): ExamCorpusViolation[] {
  const out: ExamCorpusViolation[] = []

  if (!draft.stableId || !draft.stableId.trim())
    out.push(violation('stable_id_missing', 'stableId'))
  if (!TYPES.includes(draft.type)) {
    out.push(violation('question_type_invalid', 'type', { type: String(draft.type) }))
  }
  if (!LEVELS.includes(draft.level)) {
    out.push(violation('question_level_invalid', 'level', { level: String(draft.level) }))
  }
  if (!draft.prompt || !draft.prompt.trim()) {
    out.push(violation('question_prompt_missing', 'prompt'))
  }

  out.push(...validatePayload(draft.type, draft.payload))
  return out
}

function validatePayload(
  type: ExamQuestionType,
  payload: ExamQuestionPayload,
): ExamCorpusViolation[] {
  const out: ExamCorpusViolation[] = []
  const kindMatches =
    (type === 'choice' && payload.kind === 'choice') ||
    (type === 'typed' && payload.kind === 'typed')
  if (!kindMatches) {
    out.push(violation('payload_kind_mismatch', 'payload.kind', { type, kind: payload.kind }))
    return out
  }

  if (payload.kind === 'choice') {
    // ARE-128 rule 4: at least two options, and exactly one marked correct.
    if (payload.options.length < 2) {
      out.push(
        violation('choice_options_too_few', 'payload.options', { count: payload.options.length }),
      )
    }
    const ids = new Set<string>()
    payload.options.forEach((option, index) => {
      if (!option.text || !option.text.trim()) {
        out.push(violation('choice_option_text_missing', `payload.options.${index}.text`))
      }
      if (ids.has(option.id)) {
        out.push(
          violation('choice_option_id_duplicate', `payload.options.${index}.id`, { id: option.id }),
        )
      }
      ids.add(option.id)
      // ARE-132 rule 2: feedback is optional, but a blank one would render as
      // an empty panel, so it is refused instead of stored.
      if (option.feedback !== undefined && !option.feedback.trim()) {
        out.push(violation('option_feedback_blank', `payload.options.${index}.feedback`))
      }
    })
    const correct = payload.options.filter((o) => o.correct).length
    if (correct !== 1) {
      out.push(violation('choice_correct_count', 'payload.options', { correct }))
    }
  }

  out.push(...validateMedia(payload.media ?? []))

  if (payload.kind === 'typed') {
    // ARE-128 rule 4: at least one accepted answer, none of them blank.
    if (payload.accepted.length === 0) {
      out.push(violation('typed_answers_empty', 'payload.accepted'))
    }
    payload.accepted.forEach((answer, index) => {
      if (!answer || !answer.trim()) {
        out.push(violation('typed_answer_blank', `payload.accepted.${index}`))
      }
    })
  }

  return out
}

/**
 * Media references on one payload (ARE-131). A reference needs an id, a known
 * kind and a source; alt text is deliberately not enforced here, because a
 * missing alt is a health-check failure rather than a reason to refuse a save
 * (ARE-131 rule 2, `auditExamCorpus`).
 */
function validateMedia(media: readonly ExamMediaRef[]): ExamCorpusViolation[] {
  const out: ExamCorpusViolation[] = []
  const ids = new Set<string>()
  media.forEach((item, index) => {
    if (ids.has(item.id)) {
      out.push(violation('media_id_duplicate', `payload.media.${index}.id`, { id: item.id }))
    }
    ids.add(item.id)
    if (item.kind !== 'image' && item.kind !== 'audio') {
      out.push(
        violation('media_kind_invalid', `payload.media.${index}.kind`, { kind: String(item.kind) }),
      )
    }
    if (!item.source || !item.source.trim()) {
      out.push(violation('media_source_missing', `payload.media.${index}.source`))
    }
  })
  return out
}

/**
 * FNV-1a over the canonical answer key: the correct option ids in order, or
 * the accepted answers normalised the way grading compares them. Wording,
 * explanation and level are deliberately not part of the hash.
 */
export function questionKeyHash(payload: ExamQuestionPayload): string {
  const canonical =
    payload.kind === 'choice'
      ? `choice:${payload.options
          .filter((o) => o.correct)
          .map((o) => o.id)
          .sort()
          .join(',')}`
      : `typed:${payload.accepted
          .map((a) => (payload.caseSensitive ? a.trim() : a.trim().toLowerCase()))
          .sort()
          .join('\u0000')}`
  return fnv1a(canonical)
}

/** 32-bit FNV-1a as 8 hex characters, matching the profile config hash style. */
export function fnv1a(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/**
 * True when a revision changed the answer key rather than only the wording
 * (ARE-211 rule 1). A first revision never counts as a key change.
 */
export function isKeyChange(previousKeyHash: string | null, nextKeyHash: string): boolean {
  return previousKeyHash !== null && previousKeyHash !== nextKeyHash
}
