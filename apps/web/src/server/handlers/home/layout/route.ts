/**
 * /api/home/layout?workspaceId= — the person's home arrangement (spec 04.44 PGS-550, PGS-551).
 *
 * GET  the stored layout (normalized: unknown or duplicate kinds dropped, missing ones appended)
 *      and the stored landing choice.
 * PUT  { layout?, landing? }  a whole new layout, or a single move / visibility change, or a new
 *      landing choice. The core's `normalizeHomeLayout`, `moveHomeSection`, `setHomeSectionVisible`
 *      and `resolveLanding`'s input shape decide what is legal; anything else is a 400, never
 *      stored.
 */
import { z } from 'zod'
import { getHomePrefs, setHomePrefs } from '@learning-hub/db/repos/home-prefs'
import {
  defaultHomeLayout,
  moveHomeSection,
  normalizeHomeLayout,
  setHomeSectionVisible,
  type LandingChoice,
} from '@learning-hub/core/pages/home-layout'
import { HOME_SECTION_ORDER, type HomeSectionKind } from '@learning-hub/core/pages/home'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const kinds = new Set<string>(HOME_SECTION_ORDER)

const putSchema = z
  .object({
    layout: z
      .array(z.object({ kind: z.string(), visible: z.boolean().optional() }).strict())
      .max(20)
      .optional(),
    move: z
      .object({ kind: z.string(), to: z.number().int().min(0).max(20) })
      .strict()
      .optional(),
    visible: z.object({ kind: z.string(), visible: z.boolean() }).strict().optional(),
    landing: z
      .discriminatedUnion('kind', [
        z.object({ kind: z.literal('home') }).strict(),
        z.object({ kind: z.literal('last') }).strict(),
        z.object({ kind: z.literal('daily') }).strict(),
        z.object({ kind: z.literal('page'), pageId: z.string().min(1).max(64) }).strict(),
      ])
      .optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const prefs = getHomePrefs(workspaceId, principal.actorId)
  return Response.json({
    layout: normalizeHomeLayout(
      Array.isArray(prefs?.layout) ? (prefs.layout as { kind: string }[]) : null,
    ),
    landing: (prefs?.landing as LandingChoice | null) ?? null,
  })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const body = await readJson(req, putSchema)
  const prefs = getHomePrefs(workspaceId, principal.actorId)
  let layout = normalizeHomeLayout(
    Array.isArray(prefs?.layout) ? (prefs.layout as { kind: string }[]) : null,
  )
  if (body.layout) layout = normalizeHomeLayout(body.layout)
  if (body.move) {
    if (!kinds.has(body.move.kind)) throw new ApiError(400, 'Unknown home section')
    layout = moveHomeSection(layout, body.move.kind as HomeSectionKind, body.move.to)
  }
  if (body.visible) {
    if (!kinds.has(body.visible.kind)) throw new ApiError(400, 'Unknown home section')
    layout = setHomeSectionVisible(
      layout,
      body.visible.kind as HomeSectionKind,
      body.visible.visible,
    )
  }
  const landing =
    body.landing !== undefined ? body.landing : ((prefs?.landing as LandingChoice | null) ?? null)
  setHomePrefs(workspaceId, principal.actorId, {
    layout,
    ...(landing === null ? {} : { landing }),
  })
  return Response.json({ layout: layout.length ? layout : defaultHomeLayout(), landing })
})
