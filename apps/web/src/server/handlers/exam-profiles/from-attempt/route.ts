import './from-attempt-lane-catalogs'
/**
 * POST /api/exam-profiles/from-attempt { attemptId } - a new profile built from
 * how a past sitting was assembled (spec 24/01 ARE-018 rule 2). The config is
 * the sitting's own snapshot; the new profile starts unshared.
 *
 * The copy's two names and its source note are worded by the catalog, not by
 * the rule module: `copyNames` applies one prefix rule per language, and the
 * prefix for each language is resolved here. That keeps the wording editable
 * and keeps a single implementation of the copy rule (`duplicate.ts`).
 *
 * A snapshot that no longer reads or no longer validates answers 422 with its
 * reason instead of producing a half-copied profile.
 */
import { z } from 'zod'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { readJson, withRoute } from '@/lib/api'
import { createAppTranslator } from '@/lib/app-translator'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.sit' } as const

const fromAttemptSchema = z.object({ attemptId: z.number().int().positive() })

/** The language the caller asked for, from the header the browser and the client already send. */
function localeFor(req: Request): string {
  return req.headers.get('accept-language')?.split(',')[0]?.trim() ?? 'en'
}

/**
 * The copy's prefix in one language. `isolate: false` because the result is a
 * stored name, not text on screen: bidi isolates belong to rendering, and one
 * written into a name would follow the name everywhere.
 */
function namePrefix(locale: 'en' | 'ar', attemptId: number): string {
  return createAppTranslator(locale, 'latn').t(
    'exam.profiles.fromAttempt.namePrefix',
    { id: attemptId },
    { isolate: false },
  )
}

/** POST /api/exam-profiles/from-attempt. */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const { attemptId } = await readJson(req, fromAttemptSchema)
  const { t } = createAppTranslator(localeFor(req), 'latn')
  const result = examProfilesRepo.createExamProfileFromAttempt(attemptId, {
    workspaceId,
    namePrefix: { en: namePrefix('en', attemptId), ar: namePrefix('ar', attemptId) },
    sourceNote: ({ attemptId: id, profileVersion }) =>
      t('exam.profiles.fromAttempt.sourceNote', { id, version: profileVersion }),
  })
  if (result.ok) return Response.json({ profile: result.profile }, { status: 201 })
  if (result.reason === 'not_found') {
    return Response.json({ error: 'Sitting not found' }, { status: 404 })
  }
  return Response.json(
    { error: 'This sitting was built from a paper that no longer validates', code: result.reason },
    { status: 422 },
  )
})
