/**
 * POST /api/exam-profiles/import - read a portable profile document back in
 * (spec 24/01 ARE-009).
 *
 * The body is the file itself. `importExamProfileDocument` decides, in core:
 * a wrong tag or a newer `formatVersion` is a refusal (422 for the newer one,
 * so the caller can say "written by a newer version" instead of "invalid"),
 * a bad paper is a 400 that lists every violation with its path, and a
 * document that names a bundled preset is created as that preset's copy
 * rather than as a hand-built profile.
 *
 * Nothing is written unless the whole document is accepted.
 */
import { z } from 'zod'
import { examProfilesRepo } from '@learning-hub/db'
import { importExamProfileDocument } from '@learning-hub/core/exam-profiles'
import { readJson, withRoute } from '@/lib/api'
import { examRequest } from '../_shared'

/** A profile document is a few kilobytes; this leaves room for a long source note. */
const MAX_IMPORT_BYTES = 256 * 1024

/** POST /api/exam-profiles/import. */
export const POST = withRoute(async (req: Request) => {
  const { workspaceId } = await examRequest(req)
  const raw = await readJson(req, z.unknown(), { maxBytes: MAX_IMPORT_BYTES })
  const result = importExamProfileDocument(raw)
  if (!result.ok) {
    const newer = result.refusal === 'format_version_newer'
    return Response.json(
      {
        error: newer
          ? 'This profile file was written by a newer version'
          : 'Invalid exam profile file',
        code: result.refusal,
        messageKey: result.messageKey,
        params: result.params ?? null,
        violations: result.violations,
      },
      { status: newer ? 422 : 400 },
    )
  }
  const profile = result.presetLink
    ? examProfilesRepo.createExamProfile(result.draft, {
        workspaceId,
        origin: 'preset',
        presetId: result.presetLink,
      })
    : examProfilesRepo.createExamProfile(result.draft, { workspaceId })
  return Response.json(
    {
      profile,
      presetLink: result.presetLink,
      presetLinkDropped: result.presetLinkDropped,
    },
    { status: 201 },
  )
})
