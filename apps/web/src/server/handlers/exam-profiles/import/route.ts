/**
 * POST /api/exam-profiles/import - bring exam content in (spec 24/01 ARE-009, 24/16 ARE-182+).
 *
 * Three formats, one route, and a preview before any write:
 *
 * - `format=profile` (the default): the body is a portable profile document, now with its
 *   questions and passages. `importExamProfileDocument` decides in core: a wrong tag or a newer
 *   `formatVersion` is a refusal (422 for the newer one), a bad paper or a bad question is a
 *   400 that lists every violation with its path.
 * - `format=anki-txt` and `format=hub-deck`: the body is deck text, `profileId` names the
 *   profile the questions are added to. Rows are classified (new, duplicate, invalid,
 *   unsupported) and each refused row says why.
 *
 * `preview=1` returns what would happen and writes nothing. For deck text the preview carries
 * a fingerprint of the exact input; the confirming request sends it back as `fingerprint`, and a
 * file that changed in between is refused with 409 instead of being written under the old report.
 * Nothing is written unless the whole request is accepted.
 */
import { z } from 'zod'
import { listExamQuestions } from '@learning-hub/db/repos/exam-corpus'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import {
  EXAM_PROFILE_FORMAT_VERSION,
  ExamImportFormatError,
  configHash,
  examCorpusHash,
  importExamProfileDocument,
  importFingerprint,
  previewExamQuestionImport,
  previewNewDrafts,
  type ExamQuestionTextFormat,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readBoundedBodyText, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../_shared'
import { writeImportedProfile, writeImportedQuestions } from './_write'

export const access = { public: false, scope: 'actor', capability: 'exam.sit' } as const

/** A profile document with questions is larger than a bare paper; 1 MiB is a few thousand questions. */
const MAX_IMPORT_BYTES = 1024 * 1024
/** Deck text is read as one string; this is the same ceiling the deck import route allows. */
const MAX_DECK_TEXT_BYTES = 2 * 1024 * 1024

const TEXT_FORMATS = new Set<string>(['anki-txt', 'hub-deck'])

/** POST /api/exam-profiles/import. */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const params = new URL(req.url).searchParams
  const format = params.get('format') ?? 'profile'
  const preview = params.get('preview') === '1'

  if (TEXT_FORMATS.has(format)) {
    return importDeckText(req, params, format as ExamQuestionTextFormat, preview, workspaceId)
  }
  if (format !== 'profile') {
    throw new ApiError(400, 'Unknown import format', { format }, 'unknown_format')
  }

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
  if (preview) {
    return Response.json({
      preview: true,
      formatVersion: EXAM_PROFILE_FORMAT_VERSION,
      profile: {
        nameEn: result.draft.nameEn,
        nameAr: result.draft.nameAr,
        regionTag: result.draft.regionTag,
        language: result.draft.language,
        sections: result.draft.config.sections.length,
      },
      questions: result.questions.length,
      passages: result.passages.length,
      configHash: configHash(result.draft.config),
      corpusHash: examCorpusHash(result.questions, result.passages),
      presetLink: result.presetLink,
      presetLinkDropped: result.presetLinkDropped,
    })
  }
  const profile = writeImportedProfile(result, workspaceId)
  return Response.json(
    {
      profile,
      presetLink: result.presetLink,
      presetLinkDropped: result.presetLinkDropped,
      questions: result.questions.length,
      passages: result.passages.length,
      configHash: configHash(result.draft.config),
      corpusHash: examCorpusHash(result.questions, result.passages),
    },
    { status: 201 },
  )
})

async function importDeckText(
  req: Request,
  params: URLSearchParams,
  format: ExamQuestionTextFormat,
  preview: boolean,
  workspaceId: string | null,
): Promise<Response> {
  const profileId = Number(params.get('profileId'))
  if (!Number.isInteger(profileId) || profileId <= 0) {
    throw new ApiError(
      400,
      'Choose the profile these questions go into',
      undefined,
      'profile_required',
    )
  }
  const profile = examProfilesRepo.getExamProfile(profileId, { workspaceId })
  if (!profile) throw new ApiError(404, 'Exam profile not found', undefined, 'profile_not_found')

  const text = deckTextFrom(
    await readBoundedBodyText(req, MAX_DECK_TEXT_BYTES),
    req.headers.get('content-type') ?? '',
  )
  const options = {
    existingStableIds: listExamQuestions(profileId, { includeRetired: true }).map(
      (q) => q.stableId,
    ),
    licenseNote: params.get('licenseNote') ?? '',
    ...(params.get('sourceRef') ? { sourceRef: params.get('sourceRef') as string } : {}),
  }
  let report: ReturnType<typeof previewExamQuestionImport>
  try {
    report = previewExamQuestionImport(format, text, options)
  } catch (err) {
    if (err instanceof ExamImportFormatError) {
      throw new ApiError(
        400,
        'That file is not a deck this import reads',
        undefined,
        'invalid_deck_file',
      )
    }
    throw err
  }
  const { rows, ...summary } = report
  if (preview) {
    // The drafts stay on the server: the confirm step re-reads the file and writes what it finds.
    return Response.json({
      preview: true,
      ...summary,
      rows: rows.map(({ draft: _draft, ...row }) => row),
    })
  }

  const sent = params.get('fingerprint')
  if (!sent) {
    throw new ApiError(
      400,
      'Preview the file before confirming it',
      undefined,
      'fingerprint_required',
    )
  }
  if (sent !== importFingerprint(format, text, options) || sent !== report.fingerprint) {
    throw new ApiError(
      409,
      'The file or the profile changed since the preview. Preview it again.',
      undefined,
      'preview_stale',
    )
  }
  const written = writeImportedQuestions(profileId, previewNewDrafts(report))
  return Response.json(
    { imported: written, skipped: report.counts.total - written, counts: report.counts },
    { status: 201 },
  )
}

/**
 * The deck text of a request. A browser sends `{ "text": "..." }` as JSON; a script can post the
 * file itself. A hub deck is itself JSON, but it has no `text` key, so the two never collide.
 */
function deckTextFrom(body: string, contentType: string): string {
  if (!contentType.includes('json')) return body
  try {
    const parsed: unknown = JSON.parse(body)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed) &&
      typeof (parsed as { text?: unknown }).text === 'string'
    ) {
      return (parsed as { text: string }).text
    }
  } catch {
    // Not JSON: it is deck text sent with a JSON content type. Read it as is.
  }
  return body
}
