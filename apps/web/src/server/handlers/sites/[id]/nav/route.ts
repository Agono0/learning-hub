/**
 * GET/PATCH /api/sites/:id/nav — the owner-ordered public menu (spec 14.11 NAV-001).
 *
 * The GET returns every stored item plus the menu as the public renders it for one language, so
 * the editor and the preview cannot disagree. The PATCH replaces one language's menu and refuses
 * the whole save when the tree breaks a rule, leaving the stored menu untouched.
 */
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { buildNavMenu, type NavKind } from '@learning-hub/core/sites'
import { z } from 'zod'
import { withRoute, readJson } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

interface NavInput {
  id?: string
  parentId?: string | null
  kind?: NavKind
  target?: string | null
  label?: string
  position?: number
}

const navPatchSchema = z
  .object({
    language: z.string().optional(),
    items: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .passthrough()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const language = new URL(req.url).searchParams.get('language') ?? 'en'
  const items = siteNavRepo.listAllNavItems(id)
  const published = new Map(Object.entries(siteNavRepo.publishedSlugMap(id)))
  const menu = buildNavMenu(items, { language, publishedSlugs: published })
  const hidden = siteNavRepo
    .listNavItems(id, language)
    .filter((i) => i.kind === 'page' && i.target !== null && !published.has(i.target))
  return Response.json({ items, menu, language, hidden })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = (await readJson(req, navPatchSchema)) as { language?: string; items?: NavInput[] }
  const language = body.language ?? 'en'
  const items = body.items ?? []
  return guardSiteError(() => {
    const saved = siteNavRepo.setNavItems(
      id,
      language,
      items.map((item, index) => ({
        id: item.id ?? '',
        parentId: item.parentId ?? null,
        kind: item.kind ?? ('page' as NavKind),
        target: item.target ?? null,
        label: item.label ?? '',
        position: item.position ?? index,
      })),
    )
    void emitSiteEvent(
      'site.nav.changed',
      site.workspaceId,
      { siteId: id, language, count: saved.length },
      [new URL(req.url).hostname],
    )
    return Response.json({ items: saved, language })
  })
})
