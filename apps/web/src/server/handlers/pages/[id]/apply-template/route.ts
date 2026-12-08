/**
 * POST /api/pages/[id]/apply-template?workspaceId= { templateId, mode: 'insert' | 'replace', caret?, values? }
 * (spec 04 PGS-262). New-page mode is `create-page` on /api/templates.
 *
 * Insert puts the expanded template after the block holding `caret`. Replace is refused with 409
 * `not-empty` unless the page body is blank. A locked page is refused with 409 `locked` and the page
 * title, so the UI can name the lock. The body write is one transaction, so a failure leaves the page
 * unchanged. The applied template id, version and mode are recorded for tracing.
 */
import { z } from 'zod'
import { recordTemplateApplication } from '@learning-hub/db/repos/page-template-applications'
import { getPageTemplate } from '@learning-hub/db/repos/page-templates'
import { getStoredPage, updateStoredPage } from '@learning-hub/db/repos/pages'
import { applyRefusal, applyTemplateBody } from '@learning-hub/core/pages/template-apply'
import { renderTemplate, templateReady } from '@learning-hub/core/templates/variables'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const body = z
  .object({
    templateId: z.string().min(1),
    mode: z.enum(['insert', 'replace']),
    caret: z.number().int().min(0).max(500000).optional(),
    values: z.record(z.string(), z.string().max(4000)).optional(),
  })
  .strict()

type Context = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  requirePrincipal(req, { capability: 'content.edit', workspaceId, allowMember: true })
  const input = await readJson(req, body)
  return pageAction(() => {
    const stored = getStoredPage(id, workspaceId)
    const refusal = applyRefusal(input.mode, {
      locked: stored.page.locked,
      markdown: stored.markdown,
    })
    if (refusal)
      throw new ApiError(409, 'template cannot be applied here', {
        code: refusal,
        title: stored.page.title,
      })
    const template = getPageTemplate(input.templateId, workspaceId)
    if (!template) throw new ApiError(404, 'template not found')
    const render = renderTemplate(template.body, template.variables, input.values ?? {})
    if (!templateReady(render))
      throw new ApiError(400, 'a required variable is empty', {
        messageId: 'template.create.required',
        fields: render.problems.map((p) => p.name),
      })
    const next = applyTemplateBody(input.mode, stored.markdown, render.body, input.caret)
    const page = updateStoredPage(stored.page.id, workspaceId, { markdown: next.markdown })
    recordTemplateApplication({
      pageId: stored.page.id,
      workspaceId,
      templateId: template.id,
      templateVersion: template.version,
      mode: input.mode,
    })
    return Response.json({
      page,
      insertedAt: next.insertedAt,
      templateVersion: template.version,
      unfilled: render.unfilled,
    })
  })
})
