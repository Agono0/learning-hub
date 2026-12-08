/**
 * The one place an exam import writes. A profile, its passages and its questions go in
 * together or not at all: a question that the corpus refuses rolls the profile back, so a
 * failed import never leaves a half-built paper behind.
 */
import { db, type LearningHubDB } from '@learning-hub/db/client'
import { withTransaction } from '@learning-hub/db/transaction'
import { createExamQuestion } from '@learning-hub/db/repos/exam-corpus'
import { createExamPassage } from '@learning-hub/db/repos/exam-passages'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import type {
  ExamProfileDraft,
  PortablePassage,
  PortableQuestion,
} from '@learning-hub/core/exam-profiles'
import { portableQuestionToDraft } from '@learning-hub/core/exam-profiles'
import type { ExamQuestionDraft } from '@learning-hub/core/exam-corpus'

export function writeImportedProfile(
  input: {
    draft: ExamProfileDraft
    questions: readonly PortableQuestion[]
    passages: readonly PortablePassage[]
    presetLink: string | null
  },
  workspaceId: string | null,
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const profile = input.presetLink
      ? examProfilesRepo.createExamProfile(input.draft, {
          db: handle,
          workspaceId,
          origin: 'preset',
          presetId: input.presetLink,
        })
      : examProfilesRepo.createExamProfile(input.draft, { db: handle, workspaceId })
    for (const passage of input.passages) {
      createExamPassage(profile.id, passage, { db: handle })
    }
    for (const question of input.questions) {
      createExamQuestion(profile.id, portableQuestionToDraft(question), { db: handle })
    }
    return profile
  }, db)
}

/** Add confirmed question drafts to a profile that already exists, all or none. */
export function writeImportedQuestions(
  profileId: number,
  drafts: readonly ExamQuestionDraft[],
): number {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    for (const draft of drafts) createExamQuestion(profileId, draft, { db: handle })
    return drafts.length
  }, db)
}
