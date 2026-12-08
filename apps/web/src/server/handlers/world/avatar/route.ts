/**
 * /api/world/avatar — Equip and customize the 3D low-poly character avatar.
 */
import { z } from 'zod'
import { getMarketCatalog, getUserAvatar, updateUserAvatar } from '@learning-hub/db/repos/world'
import { avatarPatchError } from '@learning-hub/core/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const avatarUpdateSchema = z.object({
  characterId: z.string().optional(),
  equippedHead: z.string().nullable().optional(),
  equippedHand: z.string().nullable().optional(),
  equippedCompanion: z.string().nullable().optional(),
  equippedSkin: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const avatar = getUserAvatar(worldUserId(principal))
  return Response.json({
    ok: true,
    avatar,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, avatarUpdateSchema)
  const current = getUserAvatar(worldUserId(principal))

  // One rule set in core: unlocked, slot fit, no empty strings, skin must be owned (spec 07/MKT-390).
  // Checked before any write, so a refusal changes nothing.
  const refusal = avatarPatchError(body, current, getMarketCatalog())
  if (refusal) {
    return Response.json({ ok: false, error: refusal }, { status: 400 })
  }

  const updated = updateUserAvatar(worldUserId(principal), {
    ...(body.characterId ? { characterId: body.characterId } : {}),
    ...(body.equippedHead !== undefined ? { equippedHead: body.equippedHead } : {}),
    ...(body.equippedHand !== undefined ? { equippedHand: body.equippedHand } : {}),
    ...(body.equippedCompanion !== undefined ? { equippedCompanion: body.equippedCompanion } : {}),
    ...(body.equippedSkin ? { equippedSkin: body.equippedSkin } : {}),
  })

  return Response.json({
    ok: true,
    avatar: updated,
  })
})
