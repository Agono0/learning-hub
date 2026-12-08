/**
 * /api/automation-messages: the owner's open in-app messages from rules that use the
 * send_notification action. GET lists them (newest first); POST dismisses one. Only the
 * message's owner can dismiss it.
 *
 * The owner is the verified principal. A client-sent ownerId is only a claim and must equal it (403).
 */
import { z } from 'zod'
import * as automationMessagesRepo from '@learning-hub/db/repos/automation-messages'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const getSchema = z.object({ ownerId: z.string().trim().min(1).max(200).optional() })
const postSchema = z.object({
  id: z.string().trim().min(1).max(200),
  ownerId: z.string().trim().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { ownerId: claimed } = readQuery(req, getSchema)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, claimed)
  const ownerId = principal.actorId
  return Response.json({ messages: automationMessagesRepo.listMessages(ownerId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const { id, ownerId: claimed } = await readJson(req, postSchema)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, claimed)
  const ownerId = principal.actorId
  return Response.json({ dismissed: automationMessagesRepo.dismissMessage(id, ownerId) })
})
