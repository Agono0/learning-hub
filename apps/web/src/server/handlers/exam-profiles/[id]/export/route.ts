/**
 * GET /api/exam-profiles/[id]/export - download one profile as a portable
 * document (spec 24/01 ARE-009).
 *
 * The file is built from a whitelist in core, so it carries the format tag,
 * the version, the config and both names, and never the profile's id, its
 * archive stamp or any attempt data. The filename comes from the English name
 * and stays ASCII, because it goes into a `content-disposition` header.
 */
import { examProfilesRepo } from '@learning-hub/db'
import {
  examProfileFileName,
  serializeExamProfileDocument,
  toExamProfileDocument,
} from '@learning-hub/core/exam-profiles'
import { withRoute } from '@/lib/api'
import { examProfileId, examRequest, type IdContext } from '../../_shared'

/** GET /api/exam-profiles/[id]/export. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { workspaceId } = await examRequest(req)
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const profile = examProfilesRepo.getExamProfile(id, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  return new Response(serializeExamProfileDocument(toExamProfileDocument(profile)), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="${examProfileFileName(profile)}"`,
      'cache-control': 'no-store',
    },
  })
})
