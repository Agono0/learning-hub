/**
 * /api/exam-attempts/question-analysis - question-level analysis for one exam (spec 20.04 LMS-052).
 *
 * GET ?profileId=N
 *   Per choice question: how many closed sittings chose each option, the distractor that caught the
 *   most people, and the two flags the analysis module owns (a likely misconception above 30 percent
 *   on one distractor, a question under 20 percent correct worth a review). A question with fewer
 *   than five attempts shows counts and no flags, because the sample is too small.
 *
 * The point is to fix a question, never to name a person, so the response carries counts only: no
 * sitting id, no learner and no per-person answer. It reads the same stored sittings as
 * /api/exam-attempts/statistics, running sittings are left out, and nothing here changes a grade.
 * A question edited after sittings exist is analysed against the paper each sitting stored, so the
 * option text is the one the learner saw (`editedAfterAttempts` is set when the prompts differ).
 */
import { z } from 'zod'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { analyseQuestion, totalAnswered } from '@learning-hub/core/teaching/analysis'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examWorkspace } from '../../exam-profiles/_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.read' } as const

const query = z.object({ profileId: z.coerce.number().int().positive() })

interface Collected {
  prompt: string
  prompts: Set<string>
  options: string[]
  correct: string
  answers: string[]
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const { profileId } = readQuery(req, query)
  const profile = examProfilesRepo.getExamProfile(profileId, { workspaceId })
  if (!profile) {
    throw new ApiError(404, 'That exam is not here any more.', undefined, 'profile_not_found')
  }
  const sittings = examProfilesRepo
    .listExamAttempts({ workspaceId }, profileId)
    .filter((a) => a.status !== 'running')

  const byQuestion = new Map<number, Collected>()
  for (const sitting of sittings) {
    const answered = new Map(sitting.answers.map((a) => [a.cardId, a.value]))
    for (const section of sitting.paper.sections) {
      for (const q of section.questions) {
        if (!q.options || q.options.length === 0 || typeof q.answerIndex !== 'number') continue
        const entry = byQuestion.get(q.cardId) ?? {
          prompt: q.prompt,
          prompts: new Set<string>(),
          options: q.options.map((_, i) => String(i)),
          correct: String(q.answerIndex),
          answers: [],
        }
        entry.prompts.add(q.prompt)
        const value = answered.get(q.cardId)
        // An unanswered question is not a choice, so it is not counted as an attempt at an option.
        if (typeof value === 'number') entry.answers.push(String(value))
        byQuestion.set(q.cardId, entry)
      }
    }
  }

  const questions = [...byQuestion.entries()].map(([cardId, c]) => {
    const analysis = analyseQuestion({
      questionId: String(cardId),
      options: c.options,
      correct: c.correct,
      answers: c.answers,
      editedAfterAttempts: c.prompts.size > 1,
    })
    return { cardId, prompt: c.prompt, answered: totalAnswered(analysis), analysis }
  })
  return Response.json({
    profile: { id: profile.id, nameEn: profile.nameEn, nameAr: profile.nameAr },
    sittings: sittings.length,
    questions,
  })
})
