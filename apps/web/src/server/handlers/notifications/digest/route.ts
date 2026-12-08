/**
 * Collaboration digest (spec 09 COL-039). POST runs the digest for the current period: it reads the
 * person's mentions, replies and resolutions, groups them with the core rules, records the run, marks
 * every event it carried as delivered, and writes the in-app entry. GET reads the newest runs and the
 * in-app entries, so a person with email off still sees the digest in the app.
 *
 * The scheduler calls POST; nothing here depends on how it is triggered. The in-app entry is the
 * recorded run itself (one row per period), which GET serves; it is not yet in the notification
 * center's history feed, whose channel catalog belongs to another lane.
 */
import { z } from 'zod'
import { runDigestFor } from '@learning-hub/db/repos/digest-runner'
import { latestDigestRun } from '@learning-hub/db/repos/digest-runs'
import { saveDigestSettings } from '@learning-hub/db/repos/digest-settings'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

const runSchema = z
  .object({
    /** 'hourly' or 'daily'; a person with neither set gets no digest. */
    frequency: z.enum(['hourly', 'daily']).nullable().optional(),
    emailEnabled: z.boolean().optional(),
    localHour: z.number().int().min(0).max(23).optional(),
    quietStart: z.number().int().min(0).max(1439).nullable().optional(),
    quietEnd: z.number().int().min(0).max(1439).nullable().optional(),
    /** Overrides for a test or a backfill; the default period is the last day. */
    since: z.number().int().min(0).optional(),
    until: z.number().int().min(0).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  pageScope(req, 'content.read')
  readQuery(req, querySchema)
  const run = latestDigestRun(principal.actorId)
  return Response.json({ ok: true, run })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, runSchema)
  const now = Date.now()
  if (
    input.frequency !== undefined ||
    input.emailEnabled !== undefined ||
    input.localHour !== undefined ||
    input.quietStart !== undefined ||
    input.quietEnd !== undefined
  )
    saveDigestSettings({
      userId: principal.actorId,
      ...(input.frequency === undefined ? {} : { frequency: input.frequency }),
      ...(input.emailEnabled === undefined ? {} : { emailEnabled: input.emailEnabled }),
      ...(input.localHour === undefined ? {} : { localHour: input.localHour }),
      ...(input.quietStart === undefined ? {} : { quietStart: input.quietStart }),
      ...(input.quietEnd === undefined ? {} : { quietEnd: input.quietEnd }),
    })
  const result = runDigestFor({
    userId: principal.actorId,
    workspaceId,
    now,
    ...(input.since === undefined ? {} : { since: input.since }),
    ...(input.until === undefined ? {} : { until: input.until }),
  })
  if (!result.sent)
    return Response.json({ ok: true, sent: false, reason: result.reason, digest: null })
  return Response.json({
    ok: true,
    sent: true,
    inApp: true,
    email: result.settings.emailEnabled,
    run: result.run,
    digest: result.digest,
    deliveredAt: result.deliveredAt,
    nextAt: result.nextAt,
  })
})
