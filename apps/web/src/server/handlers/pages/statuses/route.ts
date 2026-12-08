/**
 * /api/pages/statuses?workspaceId= (spec 04.35 PGS-460, PGS-465)
 *
 * GET -> { statuses, counts }: the workspace's status values (the defaults until it changes them)
 *      and how many pages hold each key, for the space home.
 * PUT { statuses: [{ key, label, color }] } -> { ok }: saves the list. Keys are fixed words, the
 *      five defaults stay, 8 values at most (400 with a code otherwise).
 */
import { z } from 'zod'
import {
  countPagesByStatus,
  listStatuses,
  saveStatuses,
} from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../route'
import { refusal } from '../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

const schema = z.object({
  statuses: z
    .array(
      z.object({
        key: z.string().min(1).max(24),
        label: z.string().max(80),
        color: z.string().max(16),
      }),
    )
    .max(20),
})

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  requirePrincipal(req, { workspaceId })
  return Response.json({
    statuses: listStatuses(workspaceId),
    counts: countPagesByStatus(workspaceId),
  })
})

export const PUT = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'settings.workspace')
  requirePrincipal(req, { workspaceId })
  const body = await readJson(req, schema)
  const result = saveStatuses(workspaceId, body.statuses)
  if (!result.ok) return refusal(result.problem, 400)
  return Response.json({ ok: true })
})
