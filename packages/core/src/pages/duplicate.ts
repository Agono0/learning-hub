import type { Block } from '../blocks/tree'
import type { Run } from '../blocks/text'

/**
 * What duplicating a page does, item by item (spec 04.40 PGS-510, PGS-514, PGS-515). Pure rules:
 * the lists the dialog shows, the copy name, and how a copied body gets new block ids and points
 * its page links at the copies. The repository applies them in one transaction.
 */

/** Items a duplicate copies (PGS-510 rule 1). The dialog lists these; a test pins the list. */
export const DUPLICATE_COPIED = [
  'title',
  'blocks',
  'properties',
  'icon',
  'cover',
  'width',
  'footer',
  'header-date',
  'attachments',
] as const

/** Items a duplicate never copies (rule 3). */
export const DUPLICATE_NOT_COPIED = [
  'comments',
  'suggestions',
  'history',
  'sharing',
  'publish',
  'lock',
  'bookmarks',
  'reminders',
  'favorites',
  'viewers',
] as const

/** A deep copy stops at this many pages; more would run as a job (PGS-514 rule 1). */
export const DUPLICATE_PAGE_LIMIT = 500

/** The copy name: "Title Copy", then "Title Copy 2", "Title Copy 3" on a clash (rule 8). */
export function copyTitle(title: string, copyWord: string, existing: readonly string[]): string {
  const base = `${title.trim() === '' ? '' : `${title.trim()} `}${copyWord}`
  const taken = new Set(existing.map((t) => t.trim().toLowerCase()))
  if (!taken.has(base.toLowerCase())) return base
  for (let n = 2; ; n++) {
    const next = `${base} ${n}`
    if (!taken.has(next.toLowerCase())) return next
  }
}

export interface DuplicateIds {
  pages: ReadonlyMap<string, string>
  blocks: ReadonlyMap<string, string>
  /** Lowercase title of a copied page to the id of its copy, for links written by title only. */
  titles: ReadonlyMap<string, string>
}

/** New ids for every copied page and every block on them (rule 5). */
export function planDuplicateIds(
  pageIds: readonly string[],
  blocksByPage: ReadonlyMap<string, readonly Pick<Block, 'id'>[]>,
  newId: () => string,
  titleOf: ReadonlyMap<string, string> = new Map(),
): DuplicateIds {
  const pages = new Map<string, string>()
  const blocks = new Map<string, string>()
  const titles = new Map<string, string>()
  for (const id of pageIds) {
    pages.set(id, newId())
    const title = titleOf.get(id)?.trim().toLowerCase()
    if (title && !titles.has(title)) titles.set(title, pages.get(id)!)
    for (const b of blocksByPage.get(id) ?? []) blocks.set(b.id, newId())
  }
  return { pages, blocks, titles }
}

function remapRun(run: Run, ids: DuplicateIds): Run {
  const ref = run.ref
  if (!ref || ref.kind !== 'page') return run
  // A link written by title alone points at the copy when its target was copied, so the copy does
  // not quietly resolve to the original now that both share a title.
  const byTitle =
    ref.pageId === undefined && ref.title !== undefined
      ? ids.titles.get(ref.title.trim().toLowerCase())
      : undefined
  const pageId = ref.pageId !== undefined ? (ids.pages.get(ref.pageId) ?? ref.pageId) : byTitle
  const blockId =
    ref.blockId !== undefined ? (ids.blocks.get(ref.blockId) ?? ref.blockId) : undefined
  const next = { ...ref }
  if (pageId !== undefined) next.pageId = pageId
  if (blockId !== undefined) next.blockId = blockId
  return { ...run, ref: next }
}

/**
 * One copied block: a new id and page, parent and page links pointed at the copies when the target
 * was copied too (a link to a page left behind keeps pointing at it, rule 5).
 */
export function remapBlock(block: Block, newPageId: string, ids: DuplicateIds): Block {
  return {
    ...block,
    id: ids.blocks.get(block.id) ?? block.id,
    pageId: newPageId,
    parentId: block.parentId === null ? null : (ids.blocks.get(block.parentId) ?? block.parentId),
    text: block.text.map((run) => remapRun(run, ids)),
  }
}

/** Whole-page copy of a subtree in order: the root first, then each child after its parent. */
export function subtreeOrder(
  pages: readonly { id: string; parentId: string | null }[],
  rootId: string,
): string[] {
  const children = new Map<string | null, string[]>()
  for (const p of pages) children.set(p.parentId, [...(children.get(p.parentId) ?? []), p.id])
  const out: string[] = []
  const walk = (id: string) => {
    out.push(id)
    for (const c of children.get(id) ?? []) walk(c)
  }
  walk(rootId)
  return out
}

/** What a template differs by from a duplicate (PGS-515): the key of the one-sentence explanation. */
export function duplicateHelpKey(kind: string): string {
  return kind === 'template' ? 'duplicate.help.template' : 'duplicate.help.page'
}
