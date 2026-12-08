/**
 * /api/online/raids — party boss raids against the REAL Cloudflare worker
 * (Durable Object). Mirrors the rooms route: proxy create → worker, return the
 * DO WebSocket URL, and fall back to an explicit offline flag so the UI can
 * label its local simulation honestly.
 */
import { z } from 'zod'
import { getDefaultOnlineServer, getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { remoteFetch } from '@/server/net'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const createRaidSchema = z.object({
  bossKey: z.string().min(1).max(40).optional().default('chronos'),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  // A member creates a raid with a seat in the workspace they joined; the owner already has one
  // everywhere. Same shape as `online/rooms/route.ts`, which the join-side raid routes already
  // follow: without this the list and the create call answered `not_owner` to the member who can
  // open and leave a raid by id (#2832).
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  const body = await readJson(req, createRaidSchema)
  const server = getDefaultOnlineServer()
  const identity = getOnlineIdentity()

  try {
    // remoteFetch → native HTTP bridge under Tauri (webview CORS-free).
    const res = await remoteFetch(`${server}/api/v1/raids/create`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bossKey: body.bossKey }),
      signal: AbortSignal.timeout(5000),
    })
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; raidId: string; raid?: unknown }
      return Response.json({
        ok: true,
        offline: false,
        raidId: data.raidId,
        raid: data.raid ?? null,
        wsUrl: `${server.replace(/^http/, 'ws')}/api/v1/raids/${data.raidId}/ws`,
        userId: identity.userId,
        alias: identity.alias,
      })
    }
  } catch {
    // Worker unreachable — fall through to the honest offline response.
  }

  return Response.json({
    ok: true,
    offline: true,
    reason: 'worker-unreachable',
    alias: identity.alias,
  })
})
