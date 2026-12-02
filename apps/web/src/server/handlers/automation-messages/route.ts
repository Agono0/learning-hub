/**
 * /api/automation-messages: the owner's open in-app messages from rules that use the
 * send_notification action. GET lists them (newest first); POST dismisses one. Only the
 * message's owner can dismiss it.
 *
 * Known limit: the owner id arrives from the client and is not tied to a verified session
 * here, so this route is a single-user, local feature. It makes no claim of isolation between
 * people on a hosted server; that needs session-bound identity, which is not built in this lane.
 */
import { z } from 'zod'
import { automationMessagesRepo } from '@learning-hub/db'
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
  return Response.json({ messages: automationMessagesRepo.listMessages(ownerId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id, ownerId } = await readJson(req, postSchema)
  return Response.json({ dismissed: automationMessagesRepo.dismissMessage(id, ownerId) })
})
