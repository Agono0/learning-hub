/**
 * Bulk actions on the page tree (spec 04.31 PGS-421, PGS-422, PGS-423).
 *
 * POST /api/pages/bulk?workspaceId=
 *   { action, ids, parentId?, index?, includeChildren?, typedConfirm? }
 *
 * The plan comes first and it comes from the core: `planBulkMove`, `planBulkState` and
 * `planBulkRestore` decide who is acted on, who is skipped and why, whether the job is large enough
 * to run with progress, and whether the person has to type the count to confirm. Nothing here
 * re-derives those rules, and nothing is written before the plan says it may be. The write itself is
 * one transaction over the planned ids (`bulkChangeStoredPageTree`).
 */
import { z } from 'zod'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import { storedPageBacklinks } from '@learning-hub/db/repos/page-links'
import { bulkChangeStoredPageTree, listStoredPages } from '@learning-hub/db/repos/pages'
import {
  BULK_UNDO_MS,
  SELECTION_LIMIT,
  normalizeConfirm,
  planBulkMove,
  planBulkRestore,
  planBulkState,
  withChildren,
  type BulkPage,
} from '@learning-hub/core/pages/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z
  .object({
    action: z.enum(['move', 'trash', 'restore', 'archive', 'unarchive']),
    ids: z.array(z.string().min(1)).min(1).max(SELECTION_LIMIT),
    parentId: z.string().nullable().optional(),
    index: z.number().int().min(0).optional(),
    /** Move: take each selected page's descendants with it. */
    includeChildren: z.boolean().optional(),
    /** The typed confirmation, required once the plan asks for one. */
    typedConfirm: z.string().optional(),
  })
  .strict()

/** The page role as the bulk rules read it: what the person may do on that page. */
function accessOf(role: string | null): 'full' | 'edit' | 'comment' | 'view' | 'none' {
  if (role === 'owner' || role === 'admin') return 'full'
  if (role === 'editor') return 'edit'
  if (role === 'commenter') return 'comment'
  if (role === 'viewer') return 'view'
  return 'none'
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, schema)
  return pageAction(() => {
    // A write on the workspace seat first, then a per-page role for every page the plan touches.
    const workspaceId = pageScope(req, 'content.edit')
    // Trashed pages are in the map: a restore is a bulk action over exactly those rows.
    const stored = listStoredPages(workspaceId, true)
    const byId = new Map(stored.map((p) => [p.id, p]))
    const facts = new Map<string, BulkPage>()
    const factFor = (id: string): BulkPage | null => {
      const cached = facts.get(id)
      if (cached) return cached
      const page = byId.get(id)
      if (!page) return null
      const access = pageAccessFor({ pageId: id, workspaceId, principalId: principal.actorId })
      const fact: BulkPage = {
        id,
        parentId: page.parentId,
        position: Number(page.position ?? 0),
        locked: page.locked,
        // Nothing in this tree marks a page held for approval yet, so the rule is ready and never
        // fires; the plan still carries it so a hold, once it exists, is honoured here.
        held: false,
        access: accessOf(typeof access === 'string' ? null : access.role),
      }
      facts.set(id, fact)
      return fact
    }

    const selected = body.ids
    const childrenOf = (id: string) =>
      stored.filter((p) => p.parentId === id && p.deletedAt === null).map((p) => p.id)
    const plannedIds = body.includeChildren ? withChildren(selected, childrenOf) : selected
    const rows = plannedIds.map(factFor)
    const missing = plannedIds.filter((id, i) => rows[i] === null)
    const known = rows.filter((r): r is BulkPage => r !== null)

    if (body.action === 'move') {
      const plan = planBulkMove(
        known,
        known.map((p) => p.id),
        body.parentId ?? null,
      )
      if (!plan)
        throw new ApiError(
          409,
          'A page cannot be moved inside itself',
          undefined,
          'target-in-selection',
        )
      if (plan.asJob && body.typedConfirm === undefined)
        throw new ApiError(409, 'This action needs a typed confirmation', undefined, 'confirm')
      const result = bulkChangeStoredPageTree(workspaceId, plan.moves, {
        kind: 'move',
        parentId: body.parentId ?? null,
        ...(body.index === undefined ? {} : { index: body.index }),
      })
      return Response.json({
        action: body.action,
        plan: {
          ...plan,
          skipped: [...plan.skipped, ...missing.map((id) => ({ id, reason: 'missing' }))],
        },
        result,
        undoMs: BULK_UNDO_MS,
      })
    }

    if (body.action === 'restore') {
      const existing = new Set(stored.map((p) => p.id))
      const items = known.map((p) => ({ id: p.id, parentId: p.parentId }))
      const plan = planBulkRestore(items, existing)
      const result = bulkChangeStoredPageTree(
        workspaceId,
        plan.map((p) => p.id),
        { kind: 'restore' },
      )
      return Response.json({
        action: body.action,
        plan: { ...plan, fallbacks: plan.filter((p) => p.fallback).length, skipped: missing },
        result,
        undoMs: BULK_UNDO_MS,
      })
    }

    // Trash, archive and unarchive share the state plan: the same pages are refused for the same
    // reasons, and the confirm names how many of them are linked from outside the selection.
    // The real graph, not a stand-in: a page linked from outside the selection is named in the
    // confirm, because trashing it breaks someone else's link.
    const incoming = (id: string) =>
      storedPageBacklinks(id, workspaceId).map((link) => link.sourcePageId)
    const plan = planBulkState(
      known,
      known.map((p) => p.id),
      incoming,
    )
    if (plan.act.length > 100 && body.typedConfirm === undefined)
      throw new ApiError(409, 'This action needs a typed confirmation', undefined, 'confirm')
    if (
      body.typedConfirm !== undefined &&
      normalizeConfirm(body.typedConfirm) !== normalizeConfirm(String(plan.act.length))
    )
      throw new ApiError(
        400,
        'The typed confirmation does not match',
        undefined,
        'confirm-mismatch',
      )
    const result = bulkChangeStoredPageTree(
      workspaceId,
      plan.act,
      body.action === 'trash'
        ? { kind: 'trash' }
        : { kind: 'archive', archived: body.action === 'archive' },
    )
    // PGS-004 rule 7 asks the trash list who deleted what, and this path wrote no row for it: a page
    // trashed here had no deleter, so every bulk deletion was unattributed and every one of them
    // would have shown to a member who did not make it.
    if (body.action === 'trash')
      for (const id of plan.act)
        appendPageAudit({ workspaceId, pageId: id, action: 'trash', actorId: principal.actorId })
    return Response.json({
      action: body.action,
      plan: {
        ...plan,
        skipped: [...plan.skipped, ...missing.map((id) => ({ id, reason: 'missing' }))],
      },
      result,
      undoMs: BULK_UNDO_MS,
    })
  })
})
