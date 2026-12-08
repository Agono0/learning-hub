import { z } from 'zod'
import { listStoredTemplates, saveStoredTemplate } from '@learning-hub/db/repos/note-system'
import { MAX_TEMPLATE_LENGTH } from '@learning-hub/core/pages/index'
import { NOTE_TEMPLATE_VARIABLES } from '@learning-hub/core/note-system/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * /api/note-templates (workspace scoped): the template picker.
 * GET [?q=]                         template pages, filtered by title, with the variables each uses
 * POST { id?, title, markdown, properties? }  create a template page, or edit one by id
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const q = new URL(req.url).searchParams.get('q') ?? ''
    return Response.json({
      templates: listStoredTemplates(pageScope(req, 'content.read'), q.slice(0, 200)),
      variables: NOTE_TEMPLATE_VARIABLES,
    })
  })
})
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(
    req,
    z
      .object({
        id: z.string().optional(),
        title: z.string().max(4096),
        markdown: z.string().max(MAX_TEMPLATE_LENGTH),
        properties: z.record(z.string(), z.unknown()).optional(),
      })
      .strict(),
  )
  return pageAction(() => {
    const saved = saveStoredTemplate(pageScope(req, 'content.edit'), body)
    return Response.json(saved, { status: saved.created ? 201 : 200 })
  })
})
