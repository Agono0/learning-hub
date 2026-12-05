import { and, eq, isNull } from 'drizzle-orm'
import { between } from '@learning-hub/core/blocks/order'
import { newBlockId, serializeBlock } from '@learning-hub/core/blocks/index'
import {
  DUPLICATE_PAGE_LIMIT,
  copyTitle,
  planDuplicateIds,
  remapBlock,
  subtreeOrder,
} from '@learning-hub/core/pages/duplicate'
import { MAX_PAGE_DEPTH } from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import { workspacePageBodies, workspacePages } from '../schema'
import { withTransaction } from '../transaction'
import { appendPageAudit } from './page-audit'
import { invalidatePageBlocks } from './blocks'
import { readStoredPageBlocks } from './page-body'
import { rebuildWorkspacePageLinks } from './page-links'
import { reindexPageTags } from './note-tag-index'

/**
 * Duplicate a page, with its children when asked (spec 04.40 PGS-510, PGS-514). One transaction, so a
 * failure part way leaves no page behind. The source is read only. Block ids and page ids are new,
 * links among the copied pages point at the copies, attachments stay shared because the copy keeps
 * the same file references. Owner is the person duplicating. Comments, suggestions, history,
 * shares, publish state, the lock, bookmarks, reminders, favorites and viewers live in other
 * tables and are never read here, so none of them is copied.
 */

export type DuplicateProblem = 'not-found' | 'target-not-found' | 'too-large' | 'too-deep'

export type DuplicateResult =
  | { ok: true; pageId: string; title: string; copied: number }
  | { ok: false; problem: DuplicateProblem }

export function duplicateStoredPage(
  input: {
    workspaceId: string
    pageId: string
    actorId: string
    withChildren?: boolean
    /** A different parent for the copy; null is the top level. Omit to go after the original. */
    targetParentId?: string | null
    copyWord?: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): DuplicateResult {
  const now = input.now ?? Date.now()
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const all = handle
      .select()
      .from(workspacePages)
      .where(
        and(eq(workspacePages.workspaceId, input.workspaceId), isNull(workspacePages.deletedAt)),
      )
      .all()
    const byId = new Map(all.map((p) => [p.id, p]))
    const source = byId.get(input.pageId)
    if (!source) return { ok: false, problem: 'not-found' } as const

    const targetGiven = input.targetParentId !== undefined
    const targetParent = targetGiven ? (input.targetParentId ?? null) : source.parentId
    if (targetParent !== null && !byId.has(targetParent))
      return { ok: false, problem: 'target-not-found' } as const

    const order = input.withChildren ? subtreeOrder(all, source.id) : [source.id]
    if (order.length > DUPLICATE_PAGE_LIMIT) return { ok: false, problem: 'too-large' } as const

    let depth = 0
    for (let p = targetParent; p !== null; p = byId.get(p)?.parentId ?? null) depth++
    const height = (id: string): number =>
      1 +
      Math.max(
        0,
        ...all.filter((p) => p.parentId === id && order.includes(p.id)).map((p) => height(p.id)),
      )
    if (depth + (input.withChildren ? height(source.id) : 1) > MAX_PAGE_DEPTH)
      return { ok: false, problem: 'too-deep' } as const

    const blocksByPage = new Map(
      order.map((id) => [id, readStoredPageBlocks(handle, id).filter((b) => b.deletedAt === null)]),
    )
    const ids = planDuplicateIds(
      order,
      blocksByPage,
      () => newBlockId(now),
      new Map(order.map((id) => [id, byId.get(id)!.title])),
    )

    const siblings = all
      .filter((p) => p.parentId === targetParent)
      .sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))
    const afterIndex = siblings.findIndex((p) => p.id === source.id)
    const rootPosition = targetGiven
      ? between(siblings.at(-1)?.position ?? null, null)
      : between(source.position, siblings[afterIndex + 1]?.position ?? null)
    const title = copyTitle(
      source.title,
      input.copyWord?.trim() || 'Copy',
      siblings.map((p) => p.title),
    )

    for (const id of order) {
      const page = byId.get(id)!
      const isRoot = id === source.id
      const newId = ids.pages.get(id)!
      handle
        .insert(workspacePages)
        .values({
          id: newId,
          workspaceId: input.workspaceId,
          parentId: isRoot ? targetParent : (ids.pages.get(page.parentId!) ?? targetParent),
          kind: page.kind,
          title: isRoot ? title : page.title,
          icon: page.icon,
          cover: page.cover ? structuredClone(page.cover) : null,
          properties: structuredClone(page.properties),
          position: isRoot ? rootPosition : page.position,
          locked: false,
          width: page.width,
          footer: page.footer ?? null,
          headerDate: page.headerDate ?? null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          deletedRootId: null,
        })
        .run()
      const copies = (blocksByPage.get(id) ?? []).map((b) =>
        serializeBlock({ ...remapBlock(b, newId, ids), createdAt: now, updatedAt: now }),
      )
      handle
        .insert(workspacePageBodies)
        .values({ pageId: newId, blocks: copies, updatedAt: now })
        .run()
      invalidatePageBlocks(handle, newId)
    }
    rebuildWorkspacePageLinks(handle, input.workspaceId)
    for (const id of order) reindexPageTags(handle, input.workspaceId, ids.pages.get(id)!)

    const newRoot = ids.pages.get(source.id)!
    appendPageAudit({
      workspaceId: input.workspaceId,
      pageId: source.id,
      action: 'edit',
      actorId: input.actorId,
      detail: `page.duplicated:${newRoot}`,
      now,
      db: handle,
    })
    appendPageAudit({
      workspaceId: input.workspaceId,
      pageId: newRoot,
      action: 'edit',
      actorId: input.actorId,
      detail: `page.duplicated-from:${source.id}`,
      now,
      db: handle,
    })
    return { ok: true, pageId: newRoot, title, copied: order.length } as const
  }, db)
}
