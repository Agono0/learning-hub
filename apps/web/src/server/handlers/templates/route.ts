/**
 * Page templates (spec 04 PGS-006, PGS-123).
 *
 * GET  /api/templates?workspaceId=&locale=   the templates of this workspace, then the built-in starters
 * POST /api/templates?workspaceId=  { action: 'save', title, body, category?, variables? }
 * POST /api/templates?workspaceId=  { action: 'save-from-page', pageId, title, category? }
 * POST /api/templates?workspaceId=  { action: 'create-page', templateId, values? }
 * POST /api/templates?workspaceId=  { action: 'fill', body, values?, escape? }
 *   Filling is the designer's preview path (DSG-401): a placeholder inside code is left alone, a
 *   placeholder with no value stays visible and is reported so the preview can flag it, a value is
 *   trimmed, capped and escaped as text, and the pass is single so a value containing `{{` is never
 *   re-expanded.
 *   Saving from a page copies its body into a template; a page with more than 200 descendants is
 *   refused with the count, because a template that large is a workspace. Creating a page renders
 *   the variables and refuses when a required one has no value, naming the field.
 *
 * The read lists the workspace's own templates first and the built-in starters after them (PGS-124
 * rule 1), and `create-page` accepts a starter id as well as a stored one, so the gallery's use
 * action works on both. A starter is package data, never a row: it cannot be saved over, deleted or
 * versioned, and the delete route says so instead of answering "not found".
 */
import { z } from 'zod'
import {
  deletePageTemplate,
  getPageTemplate,
  listPageTemplates,
  savePageTemplate,
} from '@learning-hub/db/repos/page-templates'
import { getStoredPage, listStoredPages, createStoredPage } from '@learning-hub/db/repos/pages'
import {
  renderTemplate,
  templateFormVariables,
  templateReady,
} from '@learning-hub/core/templates/variables'
import {
  builtInGalleryTemplates,
  builtInLocale,
  isBuiltInTemplateId,
  renderBuiltInTemplate,
} from '@learning-hub/core/templates/builtins/index'
import { dedupeTemplateName } from '@learning-hub/core/pages/template-apply'
import { fillTemplate } from '@learning-hub/core/templates/fill'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope, requirePageAccess } from '../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.delete', 'content.read'],
} as const

/** A template from a page with more descendants than this is refused with the count. */
export const MAX_TEMPLATE_DESCENDANTS = 200

const variable = z
  .object({
    name: z.string().min(1).max(60),
    type: z.enum(['text', 'date', 'number', 'person', 'page']),
    default: z.string().max(2000).optional(),
    prompt: z.string().max(200).optional(),
    required: z.boolean().optional(),
  })
  .strict()

const body = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('save'),
      title: z.string().min(1).max(200),
      body: z.string().max(200_000),
      category: z.string().max(60).optional(),
      variables: z.array(variable).max(50).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('save-from-page'),
      pageId: z.string().min(1),
      title: z.string().min(1).max(200),
      category: z.string().max(60).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('create-page'),
      templateId: z.string().min(1),
      values: z.record(z.string(), z.string().max(4000)).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('fill'),
      body: z.string().max(200_000),
      values: z.record(z.string(), z.string().max(4000)).optional(),
      escape: z.boolean().optional(),
    })
    .strict(),
])

const querySchema = z
  .object({ workspaceId: z.string().optional(), locale: z.string().max(35).optional() })
  .strict()

/** How many pages sit under `pageId`, so a template cannot swallow a workspace. */
function descendants(workspaceId: string, pageId: string): number {
  const pages = listStoredPages(workspaceId)
  let count = 0
  let frontier = [pageId]
  while (frontier.length > 0) {
    const next: string[] = []
    for (const page of pages) {
      if (page.parentId && frontier.includes(page.parentId)) {
        count += 1
        next.push(page.id)
      }
    }
    frontier = next
  }
  return count
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  return Response.json({
    // The workspace's own templates first, then the starters (PGS-124 rule 1). The gallery ranks a
    // personal template above a built-in one at equal score, so the order here only decides ties.
    templates: [
      ...listPageTemplates(workspaceId),
      ...builtInGalleryTemplates(builtInLocale(query.locale)),
    ],
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // `pageScope` takes the need and has no default on purpose, so a bare call is a type error rather
  // than a silent `content.read`. This call was bare: the type rule and
  // tests/page-scope-needs-a-capability.test.ts were both red on it (#5220). The need here is the read
  // one, because `fill` only renders a body and writes nothing; every other action is checked again
  // below for `content.create`.
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, body)
  // `fill` only renders a body and writes nothing, so it stays a read. Every other action saves a
  // template or creates a page, which is a create rather than the read the default need allowed.
  if (input.action !== 'fill') requirePageAccess(principal, workspaceId, null, 'content.create')

  if (input.action === 'fill') {
    // Pure: no row is written and no workspace state changes, so the designer's preview can call it
    // on every keystroke. The unknown list is what the preview flags, not an error.
    return Response.json({
      fill: fillTemplate(input.body, input.values ?? {}, { escape: input.escape }),
    })
  }

  if (input.action === 'save') {
    const template = savePageTemplate({
      id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      workspaceId,
      title: input.title,
      category: input.category,
      body: input.body,
      variables: input.variables,
    })
    return Response.json({ template }, { status: 201 })
  }

  if (input.action === 'save-from-page') {
    // The page is named in the body, so `pageScope` only proved a seat in the workspace. The caller must
    // be able to read THIS page (grants, deny rows, then the seat) before its text or its size is read.
    requirePageAccess(principal, workspaceId, input.pageId, 'content.read', 'read')
    const stored = getStoredPage(input.pageId, workspaceId)
    const under = descendants(workspaceId, input.pageId)
    if (under > MAX_TEMPLATE_DESCENDANTS) {
      throw new ApiError(400, 'template too large', {
        messageId: 'template.save.too-large',
        count: under,
        limit: MAX_TEMPLATE_DESCENDANTS,
      })
    }
    const template = savePageTemplate({
      id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      workspaceId,
      // A name that is already taken gets a numeric suffix and never overwrites (PGS-261 rule 4).
      title: dedupeTemplateName(
        input.title,
        listPageTemplates(workspaceId).map((t) => t.title),
      ),
      category: input.category,
      body: stored.markdown ?? '',
      variables: templateFormVariables(stored.markdown ?? ''),
    })
    return Response.json({ template }, { status: 201 })
  }

  // A starter is package data with no row, so it is resolved before the stored lookup rather than
  // after it: the gallery hands back whichever id it was shown.
  if (isBuiltInTemplateId(input.templateId)) {
    const starter = renderBuiltInTemplate(input.templateId, {
      locale: new URL(req.url).searchParams.get('locale'),
      values: input.values ?? {},
    })
    if (!starter) throw new ApiError(404, 'template not found')
    if (!templateReady(starter.render)) {
      throw new ApiError(400, 'a required variable is empty', {
        messageId: 'template.create.required',
        fields: starter.render.problems.map((p) => p.name),
      })
    }
    const page = createStoredPage({
      workspaceId,
      title: starter.title,
      markdown: starter.render.body,
    })
    return Response.json(
      { page, unfilled: starter.render.unfilled, builtIn: true },
      { status: 201 },
    )
  }

  const template = getPageTemplate(input.templateId, workspaceId)
  if (!template) throw new ApiError(404, 'template not found')
  const render = renderTemplate(template.body, template.variables, input.values ?? {})
  if (!templateReady(render)) {
    throw new ApiError(400, 'a required variable is empty', {
      messageId: 'template.create.required',
      fields: render.problems.map((p) => p.name),
    })
  }
  const page = createStoredPage({ workspaceId, title: template.title, markdown: render.body })
  return Response.json({ page, unfilled: render.unfilled }, { status: 201 })
})

const deleteQuery = z.object({ workspaceId: z.string().optional(), id: z.string().min(1) }).strict()

export const DELETE = withRoute(async (req: Request) => {
  // Deleting a template removes workspace content. Edit is not enough: a custom role can hold
  // content.edit without content.delete, and main's blanket edit gate let that seat delete.
  const workspaceId = pageScope(req, 'content.delete')
  const query = readQuery(req, deleteQuery)
  // A starter has no row to delete. Answering "not found" would read as a bug in the list the
  // caller was just shown, so the refusal names the reason instead (PGS-124 rule 3, no silent no-op).
  if (isBuiltInTemplateId(query.id))
    throw new ApiError(409, 'a built-in template cannot be deleted', undefined, 'built_in')
  if (!deletePageTemplate(query.id, workspaceId)) throw new ApiError(404, 'template not found')
  return Response.json({ deleted: true })
})
