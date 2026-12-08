/**
 * Digest settings (spec 09 COL-039 rule 1): how often the digest runs, the local hour a daily one
 * lands, whether email is on, and the quiet window it must not land in. GET reads them for the
 * settings screen; PUT saves any subset and leaves the rest alone.
 */
import { z } from 'zod'
import { getDigestSettings, saveDigestSettings } from '@learning-hub/db/repos/digest-settings'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

const settingsSchema = z
  .object({
    frequency: z.enum(['hourly', 'daily']).nullable().optional(),
    localHour: z.number().int().min(0).max(23).optional(),
    emailEnabled: z.boolean().optional(),
    quietStart: z.number().int().min(0).max(1439).nullable().optional(),
    quietEnd: z.number().int().min(0).max(1439).nullable().optional(),
  })
  .strict()

const view = (settings: ReturnType<typeof getDigestSettings>) => ({
  userId: settings.userId,
  frequency: settings.frequency,
  localHour: settings.localHour,
  emailEnabled: settings.emailEnabled,
  quietStart: settings.quietStart,
  quietEnd: settings.quietEnd,
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  pageScope(req, 'content.read')
  readQuery(req, querySchema)
  return Response.json({ ok: true, settings: view(getDigestSettings(principal.actorId)) })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  pageScope(req, 'content.read')
  const input = await readJson(req, settingsSchema)
  const settings = saveDigestSettings({ userId: principal.actorId, ...input })
  return Response.json({ ok: true, settings: view(settings) })
})
