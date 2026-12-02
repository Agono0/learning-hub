/**
 * /api/automation-notices (spec 14.108 AFN-001): the owner's open failing-rule notices.
 * GET lists them; POST dismisses one. A notice carries a rule, an error class and an action
 * type, never a response body or an action payload.
 */
import { z } from 'zod'
import { automationHealthRepo } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const getSchema = z.object({ ownerId: z.string().trim().min(1).max(200) })
const postSchema = z.object({
  id: z.string().trim().min(1).max(200),
  ownerId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { ownerId } = readQuery(req, getSchema)
  return Response.json({ notices: automationHealthRepo.listNotices(ownerId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id, ownerId } = await readJson(req, postSchema)
  return Response.json({ dismissed: automationHealthRepo.dismissNotice(id, ownerId) })
})
