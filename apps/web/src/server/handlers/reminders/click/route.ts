/**
 * /api/reminders/click — Append-only record of user interactions with reminders.
 */
import { z } from 'zod'
import { recordReminderClick } from '@learning-hub/db/repos/reminders'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const clickReminderSchema = z.object({
  reminderLogId: z.number().int().positive().optional(),
  kind: z.string().max(80).optional(),
  actionUrl: z.string().max(500).optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, clickReminderSchema)
  const row = recordReminderClick({
    reminderLogId: body.reminderLogId,
    kind: body.kind,
    actionUrl: body.actionUrl,
  })

  return Response.json({ ok: true, clicked: row })
})
