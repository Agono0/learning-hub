/**
 * The workspace's new page rules (spec 04 PGS-122, PGS-870).
 *
 * GET /api/pages/new-settings?workspaceId=
 *   The stored rules, plus the pages a parent can be picked from and the templates a default can be
 *   picked from, so the settings section draws from one read.
 * PUT /api/pages/new-settings?workspaceId=  { defaultParentId?, titleTemplate?, defaultTemplateId?,
 *                                             autofocusTitle?, autoCards? }
 *   Writes only the keys sent. A parent or template that is not a live page of this workspace is
 *   refused rather than stored, because a rule that cannot apply is worse than no rule.
 */
import { z } from 'zod'
import { getNewPageSettings, setNewPageSettings } from '@learning-hub/db/repos/new-page-settings'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  readQuery(req, querySchema)
  const pages = listStoredPages(workspaceId)
  return Response.json({
    settings: getNewPageSettings(workspaceId),
    parents: pages
      .filter((page) => page.kind === 'doc')
      .map((page) => ({ id: page.id, title: page.title, parentId: page.parentId })),
    templates: pages
      .filter((page) => page.kind === 'template')
      .map((page) => ({ id: page.id, title: page.title })),
  })
})

const body = z
  .object({
    defaultParentId: z.string().nullable().optional(),
    titleTemplate: z.string().max(200).nullable().optional(),
    defaultTemplateId: z.string().nullable().optional(),
    autofocusTitle: z.boolean().optional(),
    autoCards: z.boolean().nullable().optional(),
  })
  .strict()

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'settings.workspace')
  readQuery(req, querySchema)
  const input = await readJson(req, body)
  const pages = listStoredPages(workspaceId)
  if (input.defaultParentId) {
    const parent = pages.find((page) => page.id === input.defaultParentId)
    if (!parent) throw new ApiError(404, 'That page is not in this workspace')
    if (parent.locked) throw new ApiError(400, 'That page cannot be edited')
  }
  if (input.defaultTemplateId) {
    const template = pages.find((page) => page.id === input.defaultTemplateId)
    if (!template) throw new ApiError(404, 'That template is not in this workspace')
    if (template.kind !== 'template') throw new ApiError(400, 'That page is not a template')
  }
  const settings = setNewPageSettings(workspaceId, {
    ...(input.defaultParentId !== undefined ? { defaultParentId: input.defaultParentId } : {}),
    ...(input.titleTemplate !== undefined ? { titleTemplate: input.titleTemplate ?? '' } : {}),
    ...(input.defaultTemplateId !== undefined
      ? { defaultTemplateId: input.defaultTemplateId }
      : {}),
    ...(input.autofocusTitle !== undefined ? { autofocusTitle: input.autofocusTitle } : {}),
    ...(input.autoCards !== undefined ? { autoCards: input.autoCards } : {}),
  })
  return Response.json({ settings })
})
