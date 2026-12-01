/**
 * The provenance statement an export carries (spec 24/16 ARE-186 rule 3).
 *
 * An export states provenance per question, or as one batch statement when
 * every question in it shares the same source and note. Nothing here asserts a
 * license: the note is quoted as the author wrote it, and a question with no
 * provenance is exported as `unknown` rather than left blank (rule 4).
 *
 * Pure: no clock, no IO, no storage.
 */
import { normaliseProvenance } from './validate'
import type { ExamQuestionProvenance } from './types'

/** The minimum a question needs for its provenance to be exported. */
export interface AttributedQuestion {
  stableId: string
  provenance?: Partial<ExamQuestionProvenance> | null
}

/** One line of an export's provenance block. */
export interface ProvenanceStatementLine {
  stableId: string
  source: ExamQuestionProvenance['source']
  ref: string | null
  licenseNote: string
}

/** Per-question provenance lines, in the order the questions are exported. */
export function provenanceStatement(
  questions: readonly AttributedQuestion[],
): ProvenanceStatementLine[] {
  return questions.map((question) => {
    const provenance = normaliseProvenance(question.provenance)
    return {
      stableId: question.stableId,
      source: provenance.source,
      ref: provenance.ref,
      licenseNote: provenance.licenseNote,
    }
  })
}

/**
 * True when every question shares one source and one license note, which is
 * what lets an export collapse the per-question lines into one batch statement
 * (rule 3). An empty export is not a batch.
 */
export function canCollapseProvenance(questions: readonly AttributedQuestion[]): boolean {
  if (questions.length === 0) return false
  const [first] = provenanceStatement(questions)
  return provenanceStatement(questions).every(
    (line) => line.source === first!.source && line.licenseNote === first!.licenseNote,
  )
}

/**
 * The block an export writes: a batch line when the whole export shares one
 * provenance, otherwise the per-question lines. Empty for an empty export.
 */
export function exportProvenanceBlock(questions: readonly AttributedQuestion[]): string[] {
  const lines = provenanceStatement(questions)
  if (lines.length === 0) return []
  if (canCollapseProvenance(questions)) {
    const [first] = lines
    return [formatLine(first!)]
  }
  return lines.map(formatLine)
}

function formatLine(line: ProvenanceStatementLine): string {
  const ref = line.ref ? ` (${line.ref})` : ''
  const note = line.licenseNote ? ` - ${line.licenseNote}` : ''
  return `${line.stableId}: ${line.source}${ref}${note}`
}
