/**
 * One question embedded alone (EMB-004, spec 14.10).
 *
 * A single-question embed is the same published form narrowed to one question:
 * the answer lands in the same form, the same validation runs, and the same
 * frame policy decides who may show it (rule 5). Three questions cannot be
 * asked alone, and each refusal has a reason the settings screen shows rather
 * than a silent absence:
 *
 * - A question with a conditional display rule, because the condition may
 *   never have been met, so the embed would sometimes have nothing to ask
 *   (rule 6).
 * - A file-upload question, for the reason EMB-001 rule 7 already gives: the
 *   permission prompt inside a cross-origin frame is unreliable (rule 7).
 * - A question that is no longer on the form, because a snippet outlives the
 *   question it was taken from; that answer is a stated page, never an empty
 *   form (rule 10).
 *
 * The decisions live here so the routes only read them, and so a test can pin
 * each refusal without a database.
 */

/** Why a question cannot be embedded alone, as a code; the words belong to the UI. */
export type SingleQuestionRefusal = 'question_gone' | 'file_upload' | 'conditional'

export interface SingleQuestionDecision {
  embeddable: boolean
  refusal: SingleQuestionRefusal | null
}

/** The least a question needs to be judged: its type and whether it is conditional. */
export interface SingleQuestionSubject {
  propertyType: string
  /** Set when the field carries a `visibleWhen` rule (FFM-005). */
  conditional: boolean
}

/**
 * Whether this question may be embedded alone. The order matters: a question
 * that is gone cannot be judged for anything else, and a file upload refuses
 * before the condition, because no condition fixes an unreliable prompt.
 */
export function singleQuestionDecision(input: {
  field: SingleQuestionSubject | null
  /** EMB-001 rule 7: the whole form refuses when it collects files at all. */
  hasFileUpload: boolean
}): SingleQuestionDecision {
  if (input.field === null) return { embeddable: false, refusal: 'question_gone' }
  if (input.hasFileUpload || input.field.propertyType.replace(/_/g, '-') === 'file')
    return { embeddable: false, refusal: 'file_upload' }
  if (input.field.conditional) return { embeddable: false, refusal: 'conditional' }
  return { embeddable: true, refusal: null }
}

/**
 * Which questions a response never asked (rule 3). A single-question answer
 * keeps the shape of a full one with the other answers empty, so the record
 * itself has to say what was skipped; this derives it from the form's
 * questions and the ids the response answered, in form order.
 */
export function notAskedQuestionIds(
  questions: readonly { id: string }[],
  answeredIds: readonly string[],
): string[] {
  const answered = new Set(answeredIds)
  return questions.filter((question) => !answered.has(question.id)).map((question) => question.id)
}
