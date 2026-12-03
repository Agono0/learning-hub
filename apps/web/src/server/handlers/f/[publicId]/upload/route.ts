/**
 * POST /api/f/:publicId/upload — stage one file for a form (FFM-006).
 *
 * The body is JSON with the file as base64 (an explicit, reviewed size
 * exception: 10 MiB of file is about 14 MiB of base64). Checks run in the
 * shared core: size and type limits from the file field's rules, mime vs
 * content signature, markup refused. The file is stored by hash, once, and
 * stays unclaimed until a submission names its id; a file that fails any
 * check writes nothing. Rules come from `settings.uploads` (owner opt-in). Public path (by link id), not by internal form id.
 */
import { z } from 'zod'
import { getFormByPublicId, storeUpload, countAbuseEvent, uploadBytesSince } from '@learning-hub/db'
import {
  checkUpload,
  effectiveDailyCap,
  uploadDayStart,
  UPLOAD_DEFAULTS,
  withinDailyCap,
  type UploadRules,
} from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { clientHashOf, notFound, publicIdParam, rateTracker } from '../../../forms/guard'
import { publicPhaseOf } from '../plain/questions'

const MAX_BODY_BYTES = 15 * 1024 * 1024

const bodySchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mime: z.string().min(1).max(100),
  dataBase64: z.string().min(1),
})

export const POST = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || form.state !== 'published') return notFound()
  // The same phase the public read and submit decide with: nothing is staged for a form that is not
  // open yet (it answers like an unknown link) or one already closed by date or count.
  const phase = publicPhaseOf(form)
  if (phase === 'scheduled') return notFound()
  if (phase === 'closed') return Response.json({ error: 'This form is closed' }, { status: 410 })
  const body = await readJson(req, bodySchema, { maxBytes: MAX_BODY_BYTES })
  // Uploads share the per-link window so a flood of files is also slowed.
  if (
    rateTracker.check(`up:${form.id}`, clientHashOf(req), `${Math.random()}`, Date.now()) !==
    'allow'
  ) {
    countAbuseEvent(form.id, 'rate', new Date().toISOString().slice(0, 10))
    return Response.json({ error: 'The upload could not be accepted' }, { status: 429 })
  }
  // The owner opts in with `settings.uploads` (limits and accepted types).
  // The database has no file property type yet, so file rules live on the
  // form, not on a field; moving them onto a field is a follow-up.
  const rules = (form.settings as { uploads?: UploadRules }).uploads
  if (!rules) return Response.json({ error: 'This form does not accept files' }, { status: 400 })
  const bytes = new Uint8Array(Buffer.from(body.dataBase64, 'base64'))
  const checked = checkUpload({ declaredMime: body.mime, bytes }, rules)
  if (!checked.ok) {
    // The refusal names the limit or the accepted list (rules 1 and 2), the
    // field prints it; nothing was stored.
    return Response.json(
      { error: 'The file was refused', ...checked, defaults: UPLOAD_DEFAULTS, detail: checked },
      { status: 400 },
    )
  }
  // FFM-006 rule 10: the day's cap. The refusal is generic on purpose, the
  // cap and the usage are shown to the builder only; the submitter just
  // learns that uploads are unavailable right now.
  const used = uploadBytesSince(form.id, uploadDayStart())
  if (!withinDailyCap(used, checked.bytes, effectiveDailyCap(rules))) {
    countAbuseEvent(form.id, 'storage_cap', new Date().toISOString().slice(0, 10))
    return Response.json(
      { error: 'Uploads are unavailable right now, try again later' },
      { status: 429 },
    )
  }
  const stored = storeUpload(form.id, body.filename, checked, body.dataBase64)
  return Response.json(
    { uploadId: stored.uploadId, hash: checked.hash, bytes: checked.bytes, mime: checked.mime },
    { status: 201 },
  )
})
