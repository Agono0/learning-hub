/**
 * /api/pages/[id]/surgery — note surgery on one page (spec 05.49 and 05.50, KNW-620 to KNW-631).
 *
 * GET  ?action=merge-preview&sourceId=...   what merging that page into this one would do
 * GET  ?action=split-plan&level=1|2|3       the pages a split would create
 * POST { action: 'merge', sourceId, keepStub? }
 * POST { action: 'split', level }
 * POST { action: 'extract', start, end, mode }
 * POST { action: 'passage', start, end, blockId?, spansBlocks? }
 *
 * The rules are the core's: `planMergePreview`, `rewriteLinks`, `planSourceFate`, `summarizeMerge`,
 * `planSplitByHeadings`, `applyExtract` and `passageFromSelection` decide everything and write
 * nothing. This route gathers the two bodies, the caller's role and the titles already taken, then
 * performs exactly the plan it was given. It is the one implementation behind both the page menu and
 * the note search panel, so the preview a person sees and the write that follows cannot disagree.
 */
import { z } from 'zod'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import {
  createStoredPage,
  listStoredPages,
  updateStoredPage,
  changeStoredPageTree,
} from '@learning-hub/db/repos/pages'
import { roleRank } from '@learning-hub/core/access'
import {
  planMergePreview,
  planSourceFate,
  rewriteLinks,
  summarizeMerge,
  type MergeNote,
} from '@learning-hub/core/knowledge/merge'
import { planSplitByHeadings, applyExtract } from '@learning-hub/core/knowledge/split'
import {
  passageFromSelection,
  passageUrl,
  passageWikiForm,
} from '@learning-hub/core/knowledge/passage'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('merge'),
      sourceId: z.string().min(1),
      keepStub: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('split'),
      level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    })
    .strict(),
  z
    .object({
      action: z.literal('extract'),
      start: z.number().int().nonnegative(),
      end: z.number().int().nonnegative(),
      mode: z.enum(['link', 'embed']),
    })
    .strict(),
  z
    .object({
      action: z.literal('passage'),
      start: z.number().int().nonnegative(),
      end: z.number().int().nonnegative(),
      blockId: z.string().max(200).nullable().optional(),
      spansBlocks: z.boolean().optional(),
      base: z.string().max(2000).optional(),
    })
    .strict(),
])

type Page = ReturnType<typeof scopedPage>['page']

/** A page as the merge rules need it: the body, the title, and what it carries. */
function mergeNote(page: Page, body: string): MergeNote {
  const tags = 'tags' in page && Array.isArray(page.tags) ? (page.tags as string[]) : []
  const aliases = 'aliases' in page && Array.isArray(page.aliases) ? (page.aliases as string[]) : []
  const properties: Record<string, string> = {}
  for (const [key, value] of Object.entries(page.properties ?? {})) {
    if (value === null || value === undefined) continue
    properties[key] = typeof value === 'string' ? value : JSON.stringify(value)
  }
  return {
    id: page.id,
    title: page.title,
    body,
    aliases,
    tags,
    properties,
    workspaceId: page.workspaceId,
    locked: page.locked === true,
  }
}

/** The role the caller holds on a page, refusing anyone who cannot read it at all. */
function readableRole(req: Request, pageId: string, workspaceId: string) {
  const principal = requirePrincipal(req)
  const role = pageAccessFor({ pageId, workspaceId, principalId: principal.actorId })
  if (typeof role === 'string')
    throw new ApiError(409, 'This page is nested too deeply to resolve access')
  if (role.role === null || roleRank(role.role) < roleRank('viewer'))
    throw new ApiError(403, 'Permission denied')
  return role
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const url = new URL(req.url)
  const action = url.searchParams.get('action')

  return pageAction(() => {
    readableRole(req, pageId, workspaceId)
    const { page, markdown } = scopedPage(pageId, workspaceId)

    if (action === 'merge-preview') {
      const sourceId = url.searchParams.get('sourceId') ?? ''
      if (!sourceId) throw new ApiError(400, 'A page to merge is required')
      readableRole(req, sourceId, workspaceId)
      const source = scopedPage(sourceId, workspaceId)
      const target = mergeNote(page, markdown)
      const from = mergeNote(source.page, source.markdown)
      const preview = planMergePreview(target, from)
      if (!preview.ok) return Response.json({ ok: false, code: preview.code })
      const rewrite = rewriteLinks(target.body, {
        from: from.title,
        to: target.title,
        sameWorkspace: from.workspaceId === target.workspaceId,
      })
      return Response.json({
        ok: true,
        combinedText: preview.combinedText,
        tags: preview.tags,
        aliases: preview.aliases,
        propertyConflicts: preview.propertyConflicts,
        report: summarizeMerge(preview, rewrite, target),
        sourceFate: planSourceFate(target, {}),
      })
    }

    if (action === 'split-plan') {
      const raw = Number(url.searchParams.get('level') ?? 2)
      const level = raw === 1 || raw === 3 ? raw : 2
      const taken = listStoredPages(workspaceId).map((p) => p.title)
      const plan = planSplitByHeadings({ doc: markdown, level, existingTitles: taken })
      if (!plan.ok) return Response.json({ ok: false, code: plan.code })
      return Response.json({ ok: true, notes: plan.notes, preamble: plan.preamble })
    }

    throw new ApiError(400, 'Unknown surgery action')
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, postSchema)

  return pageAction(() => {
    const principal = requirePrincipal(req)
    readableRole(req, pageId, workspaceId)
    const { page, markdown } = scopedPage(pageId, workspaceId)

    if (body.action === 'merge') {
      readableRole(req, body.sourceId, workspaceId)
      const source = scopedPage(body.sourceId, workspaceId)
      const target = mergeNote(page, markdown)
      const from = mergeNote(source.page, source.markdown)
      const preview = planMergePreview(target, from)
      if (!preview.ok) return Response.json({ ok: false, code: preview.code }, { status: 409 })
      const rewrite = rewriteLinks(target.body, {
        from: from.title,
        to: target.title,
        sameWorkspace: from.workspaceId === target.workspaceId,
      })
      updateStoredPage(page.id, workspaceId, { markdown: preview.combinedText })
      const fate = planSourceFate(target, { keepStub: body.keepStub === true })
      if (fate.action === 'stub')
        updateStoredPage(source.page.id, workspaceId, { markdown: fate.stubText })
      else changeStoredPageTree(source.page.id, workspaceId, { kind: 'trash' })
      return Response.json({
        ok: true,
        targetId: page.id,
        sourceId: source.page.id,
        sourceFate: fate.action,
        report: summarizeMerge(preview, rewrite, target),
      })
    }

    if (body.action === 'split') {
      const taken = listStoredPages(workspaceId).map((p) => p.title)
      const plan = planSplitByHeadings({ doc: markdown, level: body.level, existingTitles: taken })
      if (!plan.ok)
        return Response.json({ ok: false, code: plan.code, params: plan.params }, { status: 409 })
      const created = plan.notes.map((note) =>
        createStoredPage({
          workspaceId,
          parentId: page.parentId,
          title: note.title,
          markdown: note.body,
          ownerPrincipalId: principal.actorId,
        }),
      )
      const index = [plan.preamble, ...created.map((child) => `- [[${child.title}]]`)]
        .filter((part) => part.trim() !== '')
        .join('\n\n')
      updateStoredPage(page.id, workspaceId, { markdown: `${index}\n` })
      return Response.json({
        ok: true,
        created: created.map((child) => ({ id: child.id, title: child.title })),
      })
    }

    if (body.action === 'extract') {
      const plan = applyExtract(
        { doc: markdown, start: body.start, end: body.end },
        { mode: body.mode },
      )
      if (!plan.ok) return Response.json({ ok: false, code: plan.code }, { status: 409 })
      const created = createStoredPage({
        workspaceId,
        parentId: page.parentId,
        title: plan.title,
        markdown: plan.body,
        ownerPrincipalId: principal.actorId,
      })
      updateStoredPage(page.id, workspaceId, { markdown: plan.sourceText })
      return Response.json({
        ok: true,
        created: { id: created.id, title: created.title },
        replacement: plan.replacement,
      })
    }

    // A passage link is never stored: it is built from the selection and the page title.
    const result = passageFromSelection({
      noteId: page.id,
      blockId: body.blockId ?? null,
      start: body.start,
      end: body.end,
      text: markdown.slice(body.start, body.end),
      spansBlocks: body.spansBlocks === true,
    })
    if (!result.ok || !result.passage)
      return Response.json({ ok: false, code: result.reason }, { status: 400 })
    const base = body.base ?? new URL(req.url).origin
    return Response.json({
      ok: true,
      wiki: passageWikiForm(result.passage, page.title),
      url: passageUrl(result.passage, base),
    })
  })
})
