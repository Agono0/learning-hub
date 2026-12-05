/**
 * Corpus health check (spec 24/09 ARE-131 rule 2, ARE-132 rule 4).
 *
 * Saving a question and shipping a good question are two different bars. The
 * validator in `./validate` is the save bar: break one of its rules and the
 * question is refused. This audit is the quality bar: it runs over a whole
 * corpus and reports what would make the paper worse without ever refusing an
 * edit, because an author mid-draft must be able to save.
 *
 * Two severities:
 * - `error` fails the health check. Today that is a media reference that would
 *   ship inaccessible (an image with no alt text, ARE-131 rule 2) or a question
 *   pointing at a passage that is not in the corpus;
 * - `hint` is quality only. A missing explanation (ARE-132 rule 4) and a choice
 *   question with no per-option feedback (ARE-132 rule 2) are hints by the
 *   spec's own wording, so they never block assembly or publish.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamPassageDraft } from './passages'
import type { ExamMediaRef, ExamQuestionDraft } from './types'

/** `error` fails the health check; `hint` is quality only. */
export type ExamCorpusIssueSeverity = 'error' | 'hint'

/** Stable issue codes; the UI switches on these, never on text. */
export type ExamCorpusIssueCode =
  | 'media_alt_missing'
  | 'passage_reference_unknown'
  | 'explanation_missing'
  | 'option_feedback_missing'

export interface ExamCorpusIssue {
  code: ExamCorpusIssueCode
  severity: ExamCorpusIssueSeverity
  /** Where it is, e.g. `questions.q-1.payload.media.0.alt`. */
  path: string
  messageKey: string
  params?: Record<string, number | string>
}

export interface ExamCorpusAuditInput {
  questions: readonly ExamQuestionDraft[]
  /** The corpus's passages. Omitted means passage references are not checked. */
  passages?: readonly ExamPassageDraft[]
}

const issue = (
  code: ExamCorpusIssueCode,
  severity: ExamCorpusIssueSeverity,
  path: string,
  params?: Record<string, number | string>,
): ExamCorpusIssue => ({ code, severity, path, messageKey: `exam.corpus.health.${code}`, params })

/**
 * Every media reference on a question, with the path the editor needs to point
 * at the exact field.
 */
function mediaOf(question: ExamQuestionDraft): { ref: ExamMediaRef; path: string }[] {
  const media = question.payload.media ?? []
  return media.map((ref, index) => ({
    ref,
    path: `questions.${question.stableId}.payload.media.${index}`,
  }))
}

/** Audit a whole corpus and return every issue, errors first. */
export function auditExamCorpus(input: ExamCorpusAuditInput): ExamCorpusIssue[] {
  const out: ExamCorpusIssue[] = []
  const passageIds =
    input.passages === undefined ? null : new Set(input.passages.map((p) => p.stableId))

  for (const question of input.questions) {
    for (const { ref, path } of mediaOf(question)) {
      // ARE-131 rule 2: an image must carry alt text. Audio carries a
      // transcript under ARE-125 rule 3, so it is not checked here.
      if (ref.kind === 'image' && (!ref.alt || !ref.alt.trim())) {
        out.push(issue('media_alt_missing', 'error', `${path}.alt`, { id: ref.id }))
      }
    }

    if (passageIds !== null && question.passageStableId) {
      if (!passageIds.has(question.passageStableId)) {
        out.push(
          issue(
            'passage_reference_unknown',
            'error',
            `questions.${question.stableId}.passageStableId`,
            {
              passageStableId: question.passageStableId,
            },
          ),
        )
      }
    }

    // ARE-132 rule 4: a missing explanation is a quality hint, not an error.
    if (!question.explanation || !question.explanation.trim()) {
      out.push(issue('explanation_missing', 'hint', `questions.${question.stableId}.explanation`))
    }

    // ARE-132 rule 2: per-option feedback is the quality signal for a choice
    // question, and its absence is never a reason to refuse the question.
    if (question.payload.kind === 'choice') {
      for (const option of question.payload.options) {
        if (!option.feedback || !option.feedback.trim()) {
          out.push(
            issue(
              'option_feedback_missing',
              'hint',
              `questions.${question.stableId}.payload.options.${option.id}.feedback`,
            ),
          )
        }
      }
    }
  }

  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))
}

/** True when the corpus passes the health check: no `error` issues at all. */
export function passesExamCorpusHealthCheck(issues: readonly ExamCorpusIssue[]): boolean {
  return !issues.some((i) => i.severity === 'error')
}
