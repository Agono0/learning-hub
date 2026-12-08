/**
 * GET /api/exam-profiles/[id]/export - download one profile as a portable
 * document (spec 24/01 ARE-009, 24/25 ARE-242).
 *
 * The file is built from a whitelist in core, so it carries the format tag,
 * the version, the config, both names and the profile's live questions and the
 * passages they read, and never the profile's id, its archive stamp, a row id or
 * any attempt data. The filename comes from the English name and stays ASCII,
 * because it goes into a `content-disposition` header.
 *
 * `?questions=0` exports the paper structure only (what a template carries).
 * `?scope=data` is the learner's own export: the same document plus their closed
 * sittings with results and answers. A sitting still open is left out, because its
 * stored paper holds the answer key.
 */
import { listExamQuestions } from '@learning-hub/db/repos/exam-corpus'
import { listExamPassages } from '@learning-hub/db/repos/exam-passages'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import {
  buildExamDataDocument,
  drillMark,
  examDataFileName,
  examProfileFileName,
  serializeExamProfileDocument,
  toExamProfileDocument,
} from '@learning-hub/core/exam-profiles'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examProfileId, examWorkspace, type IdContext } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.read' } as const

/** GET /api/exam-profiles/[id]/export. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const profile = examProfilesRepo.getExamProfile(id, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })

  const params = new URL(req.url).searchParams
  const withQuestions = params.get('questions') !== '0'
  const questions = withQuestions ? listExamQuestions(id) : []
  // A passage a live question reads from travels with it, retired or not, so the file imports whole.
  const wanted = new Set(questions.flatMap((q) => (q.passageStableId ? [q.passageStableId] : [])))
  const passages = withQuestions
    ? listExamPassages(id, { includeRetired: true }).filter((p) => wanted.has(p.stableId))
    : []
  const doc = toExamProfileDocument(profile, withQuestions ? { questions, passages } : {})

  const headers = (name: string) => ({
    'content-type': 'application/json; charset=utf-8',
    'content-disposition': `attachment; filename="${name}"`,
    'cache-control': 'no-store',
  })

  if (params.get('scope') === 'data') {
    const sittings = examProfilesRepo.listExamAttempts({ workspaceId }, id).map((a) => ({
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      drill: drillMark(a.configSnapshot) !== null,
      fraction: a.score?.fraction ?? null,
      passed: a.passed,
      bandNameEn: a.bandNameEn,
      bandNameAr: a.bandNameAr,
      answers: a.answers,
    }))
    const data = buildExamDataDocument({ profile: doc, sittings })
    return new Response(`${JSON.stringify(data, null, 2)}\n`, {
      headers: headers(examDataFileName(profile)),
    })
  }
  return new Response(serializeExamProfileDocument(doc), {
    headers: headers(examProfileFileName(profile)),
  })
})
