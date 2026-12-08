/**
 * /api/curriculum/banks/:id — one question bank and the edits an author makes to it (LMS-210).
 *
 * GET  → { ok, bank }  the bank with its items, its versions and the reach list (which courses read
 *        it, at which version, with how many attempts already graded).
 * POST { action } one of:
 *   preview { key, exercise }  what an edit would reach, and whether it may be saved (rule 2). Reads
 *                              only, writes nothing, so the editor can show the list before saving.
 *   add     { exercise }       a new item under the next free key; the bank moves one version on.
 *   edit    { key, exercise }  the edit itself. 409 `marks_awarded` when it would rewrite a mark
 *                              already awarded (rule 3).
 *   remove  { key }            archive an item. 409 `referenced` while a pinned snapshot holds it
 *                              (rule 5). The row is archived, never deleted.
 *
 * Only the bank's owner may edit it; anyone else answers 404, so a bank's existence does not leak.
 */
import { z } from 'zod'
import {
  archiveBankItem,
  editBankItem,
  getBank,
  addBankItem,
  previewBankItemEdit,
  type BankError,
} from '@learning-hub/db/repos/question-banks'
import { exerciseSchema } from '@learning-hub/core/practice'
import { ApiError, withRoute } from '@/lib/api'
import { courseActor, readCourseJson } from '@/server/curriculum-identity'
import { routeId, type IdContext } from '../../_shared'
import { writeScope } from '@/server/write-scope'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'courses.staff' } as const

const exercise = exerciseSchema as unknown as z.ZodType<Record<string, unknown>>

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('preview'), key: z.string().min(1).max(80), exercise }),
  z.object({ action: z.literal('add'), exercise }),
  z.object({ action: z.literal('edit'), key: z.string().min(1).max(80), exercise }),
  z.object({ action: z.literal('remove'), key: z.string().min(1).max(80) }),
])

const STATUS: Record<string, number> = {
  unknown_bank: 404,
  unknown_item: 404,
  unknown_version: 404,
  unknown_course: 404,
  empty_item: 400,
  marks_awarded: 409,
  referenced: 409,
}

function refusal(error: BankError): ApiError {
  const status = STATUS[error.code] ?? 400
  const detail = 'courses' in error ? { courses: error.courses } : undefined
  return new ApiError(status, messageFor(error), detail, error.code)
}

function messageFor(error: BankError): string {
  if (error.code === 'marks_awarded') return 'An awarded mark would change'
  if (error.code === 'referenced') return 'A course still reads this item'
  if (error.code === 'empty_item') return 'The item is empty'
  return 'Not found'
}

async function ownBank(req: Request, ctx: IdContext) {
  const id = await routeId(ctx)
  const actor = await courseActor(req, 'courses.staff')
  const bank = id ? getBank(writeScope(actor.principal), id) : null
  if (!id || !bank || bank.ownerId !== actor.actorId) throw new ApiError(404, 'Not found')
  return { id, actor, bank }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { bank } = await ownBank(req, ctx)
  return Response.json({ ok: true, bank })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const { id, actor, bank } = await ownBank(req, ctx)
  const body = await readCourseJson(req, bodySchema, 'courses.staff')
  if (body.action === 'preview') {
    const res = previewBankItemEdit(writeScope(actor.principal), id, body.key, body.exercise)
    if (!res.ok) throw refusal(res.error)
    return Response.json({ ok: true, ...res.decision })
  }
  if (body.action === 'add') {
    const res = addBankItem(writeScope(actor.principal), id, body.exercise, actor.actorId)
    if (!res.ok) throw refusal(res.error)
    return Response.json({ ok: true, key: res.key, version: res.version }, { status: 201 })
  }
  if (body.action === 'edit') {
    const res = editBankItem(
      writeScope(actor.principal),
      id,
      body.key,
      body.exercise,
      actor.actorId,
    )
    if (!res.ok) throw refusal(res.error)
    return Response.json({ ok: true, version: res.version, reach: res.decision.reach })
  }
  const res = archiveBankItem(writeScope(actor.principal), id, body.key, actor.actorId)
  if (!res.ok) throw refusal(res.error)
  return Response.json({ ok: true, version: res.version, versionBefore: bank.version })
})
