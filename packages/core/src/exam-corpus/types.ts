/**
 * Exam corpus: authored questions and the versions they publish under
 * (spec 24/09 ARE-128, 24/20 ARE-210 and ARE-211).
 *
 * A profile (see `../exam-profiles`) describes the format of a paper: its
 * sections, clocks, mix and pass rule. The corpus is the content a teacher
 * writes for that format, so an exam can be sat without a card deck behind it.
 *
 * Two identities matter and they are different on purpose:
 * - `stableId` is the question's identity for its whole life, so statistics
 *   keep tracking the same question across edits (ARE-211 rule 1);
 * - `revision` counts the edits of that question, and every revision is kept,
 *   because an attempt must always be able to read the wording it saw
 *   (ARE-210 rule 1).
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamQuestionProvenance } from '../exam-attribution'
import type { ExamPassageAtVersion } from './passages'

/** Question types the first slice of the corpus supports (ARE-128 rule 1). */
export type ExamQuestionType = 'choice' | 'typed'

/** The three levels the simulator already records on a graded question. */
export type ExamQuestionLevel = 'remember' | 'understand' | 'apply'

/** Writing direction of one piece of authored text (LAN-003). */
export type ExamTextDirection = 'auto' | 'ltr' | 'rtl'

/** One option of a choice question. `id` is stable inside the question. */
export interface ExamChoiceOption {
  id: string
  text: string
  /** Exactly one option is correct on a single-answer question. */
  correct: boolean
  /**
   * Shown only when the learner picked this option (ARE-132 rule 2). Missing
   * feedback is a quality hint, never a reason to refuse the question.
   */
  feedback?: string
}

/**
 * One image or audio reference on a question or passage (ARE-131). The bytes
 * live in the app's existing attachment path, so its size limits apply here
 * unchanged (rule 1); this is only the reference and its accessibility text.
 */
export interface ExamMediaRef {
  /** Stable inside the question or passage, so an edit keeps the same media. */
  id: string
  kind: 'image' | 'audio'
  /** Attachment id or path from the attachment path (ARE-131 rule 1). */
  source: string
  /**
   * Required on images and checked by the corpus health check (ARE-131 rule 2);
   * audio carries a transcript instead (ARE-125 rule 3). Keeps its own content
   * language, which is why `language` is separate from the profile's.
   */
  alt: string
  /** Content language of the alt text or the audio transcript (ARE-131 RTL). */
  language: string
}

/** A question answered by picking one option (ARE-128 rule 4). */
export interface ExamChoicePayload {
  kind: 'choice'
  options: readonly ExamChoiceOption[]
  /** Images and audio shown with the question (ARE-131); none by default. */
  media?: readonly ExamMediaRef[]
}

/** A question answered by typing, with every accepted answer listed. */
export interface ExamTypedPayload {
  kind: 'typed'
  /** At least one accepted answer; matching rules live in ARE-056. */
  accepted: readonly string[]
  /** Off by default: an Arabic answer should not fail on case (ARE-040). */
  caseSensitive: boolean
  /** Images and audio shown with the question (ARE-131); none by default. */
  media?: readonly ExamMediaRef[]
}

export type ExamQuestionPayload = ExamChoicePayload | ExamTypedPayload

/** A question as an author writes it, before it has an id or a revision. */
export interface ExamQuestionDraft {
  /** Stable across every revision; chosen once and never reused (ARE-211 rule 4). */
  stableId: string
  type: ExamQuestionType
  level: ExamQuestionLevel
  prompt: string
  promptDirection: ExamTextDirection
  payload: ExamQuestionPayload
  /** Shown after grading, never before (ARE-128 rule 1). */
  explanation: string
  /**
   * The passage this question reads from, by its stable id (ARE-129). Null on a
   * standalone question; a reference to a retired passage is refused.
   */
  passageStableId?: string | null
  /** Where it came from (ARE-186); absent is stored and shown as `unknown`. */
  provenance?: Partial<ExamQuestionProvenance> | null
}

/** A stored question, at its newest revision. */
export interface ExamQuestion extends ExamQuestionDraft {
  id: number
  profileId: number
  /** Always complete once stored; absent input is stored as `unknown` (ARE-186). */
  provenance: ExamQuestionProvenance
  /** Newest revision number; matches the last row in `exam_question_revisions`. */
  revision: number
  /** Retired questions keep their history and are omitted from new versions. */
  retiredAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * One saved revision of a question. Append-only: editing writes the next
 * revision and never rewrites an older one.
 */
export interface ExamQuestionRevision {
  questionId: number
  revision: number
  prompt: string
  promptDirection: ExamTextDirection
  payload: ExamQuestionPayload
  explanation: string
  /** FNV-1a of the canonical answer key, so a key change is detectable. */
  keyHash: string
  /** True when this revision changed the answer key, not only the wording. */
  keyChange: boolean
  /** One line from the author; empty is allowed and shown as such (ARE-210 rule 2). */
  changelog: string
  createdAt: string
}

/** A published version of a profile's corpus: the questions as they stood. */
export interface ExamCorpusVersion {
  profileId: number
  version: number
  /** The question revisions this version was published with, in author order. */
  questions: readonly ExamQuestionAtVersion[]
  /** The passages those questions read from, as they stood (ARE-129 rule 4). */
  passages: readonly ExamPassageAtVersion[]
  /** Author's line for this publish; empty is allowed (ARE-210 rule 2). */
  changelog: string
  createdAt: string
}

/** A question pinned to the exact revision a version published. */
export interface ExamQuestionAtVersion {
  stableId: string
  revision: number
  type: ExamQuestionType
  level: ExamQuestionLevel
  prompt: string
  promptDirection: ExamTextDirection
  payload: ExamQuestionPayload
  explanation: string
  /**
   * The passage the question read from when this version was published
   * (ARE-129). Kept on the snapshot so a past attempt resolves the passage it
   * actually showed, even after the question is re-pointed at another one.
   */
  passageStableId?: string | null
  /** Its provenance as it stood at publish, so exports state it (ARE-186). */
  provenance?: ExamQuestionProvenance
}
