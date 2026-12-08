/**
 * POST /api/capture/attachments (spec 17.05 OCR-001 rule 2, CAP-16): the image a capture keeps.
 *
 * `/api/hud/capture` takes text; the photo a scan was read from goes here, tied to the capture by
 * the client id the capture was sent with (`captureClientId`). The attachment has its own
 * `clientId`, the outbox key, so a retried upload answers with the row it already made.
 *
 * - the capture must exist: a `captureClientId` with no stored capture is a 409, and the outbox
 *   sends the capture first and holds the attachment until it has gone;
 * - the type and the size come from the CAP-012 table for images, and the body is capped so a
 *   base64 photo cannot hold the server;
 * - GET ?id=<attachmentId> returns the bytes, GET ?captureId=<id> lists the capture's attachments.
 */
import { z } from 'zod'
import * as captureAttachmentsRepo from '@learning-hub/db/repos/capture-attachments'
import * as captureIntakeRepo from '@learning-hub/db/repos/capture-intake'
import { rejectionMessage, typeAccepted } from '@learning-hub/core/capture/policy'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../owner-guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.organize', 'capture.read'],
} as const

/** The JSON body cap: 8 MB of image as base64 (about 10.7 MB) plus the envelope. */
export const MAX_ATTACHMENT_BODY_BYTES = 11 * 1024 * 1024

const attachSchema = z.object({
  captureClientId: z.string().min(1).max(80),
  clientId: z.string().min(1).max(80),
  mimeType: z.string().min(1).max(120),
  dataBase64: z.string().min(1),
})

const refuse = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  Response.json({ ok: false, error, ...extra }, { status })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const body = await readJson(req, attachSchema, { maxBytes: MAX_ATTACHMENT_BODY_BYTES })
  if (!typeAccepted('image', body.mimeType))
    return refuse(415, 'That image type is not accepted.', { mimeType: body.mimeType })
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(body.dataBase64)) return refuse(400, 'The image is not valid.')
  const byteSize = Buffer.byteLength(body.dataBase64, 'base64')
  const size = rejectionMessage('image', byteSize)
  if (size?.over === true)
    return refuse(413, 'That image is too large.', { capBytes: size.capBytes })

  // A repeat of the same attachment answers before the capture is looked up again.
  const record = captureIntakeRepo.findInputRecord(body.captureClientId)
  const capture = record === null ? null : captureIntakeRepo.findCapture(Number(record.itemId))
  if (capture === null)
    return refuse(409, 'The capture this image belongs to is not saved yet.', {
      code: 'capture_not_found',
    })
  const postRefusal = captureOwnerGuard(principal, capture.id)
  if (postRefusal !== null) return postRefusal
  const { attachment, created } = captureAttachmentsRepo.addAttachment({
    captureId: capture.id,
    ownerId: principal.actorId,
    clientId: body.clientId,
    mimeType: body.mimeType,
    dataBase64: body.dataBase64,
  })
  return Response.json({ ok: true, attachment, ...(created ? {} : { duplicate: true }) })
})

const querySchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  captureId: z.coerce.number().int().positive().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.read' })
  const q = readQuery(req, querySchema)
  if (q.id !== undefined) {
    const row = captureAttachmentsRepo.getAttachment(q.id)
    if (row === null) return refuse(404, 'No such attachment.')
    const refusal = captureOwnerGuard(principal, row.captureId, { error: 'No such attachment.' })
    if (refusal !== null) return refusal
    return new Response(Buffer.from(row.dataBase64, 'base64'), {
      headers: {
        'content-type': row.mimeType,
        'content-length': String(row.byteSize),
        'cache-control': 'private, max-age=0',
      },
    })
  }
  if (q.captureId === undefined) return refuse(400, 'Give an id or a captureId.')
  const refusal = captureOwnerGuard(principal, q.captureId)
  if (refusal !== null) return refusal
  return Response.json({ attachments: captureAttachmentsRepo.listAttachments(q.captureId) })
})
