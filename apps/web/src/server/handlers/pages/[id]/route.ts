import { z } from 'zod'
import { logDeletion } from '@learning-hub/db/deletion-log'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import { changeStoredPageTree, getStoredPage, updateStoredPage } from '@learning-hub/db/repos/pages'
import { auditActionFor } from '@learning-hub/core/pages/audit'
import {
  COVER_KINDS,
  PAGE_ICON_MAX,
  parsePageCover,
  parsePageIcon,
} from '@learning-hub/core/pages/identity'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patch = z
  .object({
    title: z.string().max(4096).optional(),
    icon: z.string().max(PAGE_ICON_MAX).nullable().optional(),
    // A cover is a small record, so a bad one is refused instead of stored and guessed at later.
    cover: z
      .object({ kind: z.enum(COVER_KINDS), value: z.string().min(1).max(500) })
      .strict()
      .nullable()
      .optional(),
    locked: z.boolean().optional(),
    width: z.number().int().min(480).max(1200).nullable().optional(),
    // The footer is cut to the app's limit in the core patch; the schema only bounds what is read.
    footer: z.string().max(2000).nullable().optional(),
    // A header day is YYYY-MM-DD or null; the core patch refuses a day that is not a real one.
    headerDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    markdown: z.string().max(500000).optional(),
  })
  .strict()
type Context = { params: Promise<{ id: string }> }
export const GET = withRoute(async (req: Request, ctx: Context) => {
  // The reader is named, not just admitted: the backlink list is filtered to the source pages this
  // person may open, so a page shared with a guest cannot be used to read the titles of the pages
  // that link to it (PRM-037 rule 1).
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() =>
    Response.json(
      getStoredPage(id, pageScope(req, 'content.read'), undefined, { readerId: principal.actorId }),
    ),
  )
})
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    body = await readJson(req, patch)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.edit')
    // An icon or a cover that cannot be painted is refused, never quietly stored as nothing.
    if (body.icon != null && parsePageIcon(body.icon) === null)
      return Response.json({ error: 'invalid-icon' }, { status: 400 })
    if (body.cover != null && parsePageCover(body.cover) === null)
      return Response.json({ error: 'invalid-cover' }, { status: 400 })
    const page = updateStoredPage(id, workspaceId, body)
    // The log records what the change was, not what a later diff guesses it was.
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: auditActionFor(body),
      actorId: principal.actorId,
      detail: body.title ?? Object.keys(body).join(', '),
    })
    return Response.json({ page })
  })
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.delete')
    const result = changeStoredPageTree(id, workspaceId, { kind: 'trash' })
    appendPageAudit({ workspaceId, pageId: id, action: 'trash', actorId: principal.actorId })
    // HIS-073: a trashed page stays restorable, so the log row points at it and is not permanent.
    logDeletion({
      itemType: 'page',
      itemId: id,
      title: result.page.title,
      trashEntryId: id,
      permanent: false,
    })
    return Response.json(result)
  })
})
