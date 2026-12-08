/**
 * POST /api/dashboard/agenda-skip  { kind }  hide a soft agenda row for the rest of the agenda day.
 * DELETE /api/dashboard/agenda-skip { kind }  undo that skip (the card offers it for a few seconds).
 *
 * Only lesson, focus, quest and journal rows can be skipped: an exam or a due-card row would hide a
 * deadline, so those kinds answer 400. The day is the server's UTC agenda day (the same key the
 * dashboard uses), so a skip ends by itself when the day changes. Device-local (spec 35, AGD-114).
 */
import { z } from 'zod'
import { skipAgendaKind, unskipAgendaKind } from '@learning-hub/db/repos/agenda-skips'
import { dayKey } from '@learning-hub/core/streaks'
import { isSkippableAgendaKind } from '@learning-hub/core/agenda'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const body = z.object({ kind: z.string().min(1).max(32) }).strict()

function skippableKind(kind: string): string {
  if (!isSkippableAgendaKind(kind)) {
    throw new ApiError(400, 'This agenda row cannot be skipped', { kind })
  }
  return kind
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { kind } = await readJson(req, body)
  const day = dayKey(new Date())
  skipAgendaKind(day, skippableKind(kind))
  return Response.json({ skipped: kind, dayKey: day })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { kind } = await readJson(req, body)
  const day = dayKey(new Date())
  const removed = unskipAgendaKind(day, skippableKind(kind))
  return Response.json({ restored: removed, kind, dayKey: day })
})
