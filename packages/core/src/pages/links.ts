import { buildTree, toBlockMap, type Block, type TreeNode } from '../blocks/tree'
import { sortSiblings } from '../blocks/order'
import { toPlainText } from '../blocks/text'
import type { Page, PageMap } from './types'

/** One row per inline occurrence. Target titles are never copied into the index. */
export interface PageLink {
  sourcePageId: string
  sourceBlockId: string
  occurrence: number
  targetPageId: string | null
  targetBlockId: string | null
  kind: 'page' | 'block'
  rawTarget: string
  /** Heading text from `[[Page#Heading]]`, as written; null for plain links. */
  targetHeading: string | null
  /** True for `![[Page]]` embeds. */
  embed: boolean
  /**
   * Which step of the fixed order matched this link (spec 05 KNW-247), or null when nothing did.
   * The order is page id, block id, heading id, alias, then exact title.
   */
  resolvedBy?: LinkResolvedBy | null
}

export type LinkResolvedBy = 'page-id' | 'block-id' | 'heading-id' | 'alias' | 'title'
export interface PageAlias {
  workspaceId: string
  pageId: string
  alias: string
}
export function normalizePageTarget(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('en')
}
export type TargetResolution =
  { status: 'resolved'; page: Page } | { status: 'ambiguous' | 'unresolved' }
/** Ambiguous titles never pick an arbitrary page. Cross-workspace pages are invisible. */
export function resolvePageTarget(
  pages: PageMap,
  workspaceId: string,
  target: string,
  aliases: readonly PageAlias[] = [],
): TargetResolution {
  const candidates = [...pages.values()].filter(
    (p) => p.workspaceId === workspaceId && p.deletedAt === null,
  )
  const exact = candidates.find((p) => p.id === target)
  if (exact) return { status: 'resolved', page: exact }
  const normalized = normalizePageTarget(target)
  if (!normalized) return { status: 'unresolved' }
  const aliasIds = new Set(
    aliases
      .filter((a) => a.workspaceId === workspaceId && normalizePageTarget(a.alias) === normalized)
      .map((a) => a.pageId),
  )
  const matched = candidates.filter(
    (p) => aliasIds.has(p.id) || normalizePageTarget(p.title) === normalized,
  )
  return matched.length === 1
    ? { status: 'resolved', page: matched[0] }
    : { status: matched.length ? 'ambiguous' : 'unresolved' }
}
/**
 * Live blocks in document order: parents before children, siblings by position. The stored body
 * array has no order guarantee after block edits and moves, and "first heading wins" must mean first
 * in the page. A block whose parent is missing is kept, after the tree, in position order.
 */
export function documentOrderBlocks(blocks: readonly Block[]): Block[] {
  const out: Block[] = []
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      out.push(n.block)
      walk(n.children)
    }
  }
  walk(buildTree(toBlockMap(blocks)))
  if (out.length < blocks.length) {
    const seen = new Set(out.map((b) => b.id))
    out.push(...sortSiblings(blocks.filter((b) => !seen.has(b.id))))
  }
  return out
}

/** The block a `#Heading` or `#^anchor` fragment points at on a page, or null when it is not there (a broken fragment keeps the page link). */
export function resolveFragment(
  blocks: readonly Block[],
  pageId: string,
  fragment: { heading?: string; blockId?: string },
): Block | null {
  const live = documentOrderBlocks(
    blocks.filter((b) => b.pageId === pageId && b.deletedAt === null),
  )
  if (fragment.blockId) {
    const want = fragment.blockId.toUpperCase()
    return live.find((b) => b.id.toUpperCase() === want) ?? null
  }
  if (fragment.heading) {
    const want = normalizePageTarget(fragment.heading)
    return (
      live.find((b) => b.type === 'heading' && normalizePageTarget(toPlainText(b.text)) === want) ??
      null
    )
  }
  return null
}

export function extractPageLinks(
  blocks: readonly Block[],
  pages: PageMap,
  sourcePageId: string,
  workspaceId: string,
  aliases: readonly PageAlias[] = [],
): PageLink[] {
  const source = pages.get(sourcePageId)
  if (!source || source.workspaceId !== workspaceId || source.deletedAt !== null) return []
  const rows: PageLink[] = []
  const liveBlocks = new Map(blocks.filter((b) => b.deletedAt === null).map((b) => [b.id, b]))
  for (const block of blocks) {
    if (block.pageId !== sourcePageId || block.deletedAt !== null) continue
    let occurrence = 0
    for (const run of block.text) {
      const ref = run.ref
      if (!ref || (ref.kind !== 'page' && ref.kind !== 'block')) continue
      let targetPageId: string | null = null
      const rawTarget = ref.kind === 'page' ? (ref.pageId ?? ref.title ?? '') : ref.blockId
      const targetBlock = ref.kind === 'block' ? liveBlocks.get(ref.blockId) : undefined
      const authoritativeId = ref.pageId ?? targetBlock?.pageId
      if (authoritativeId) {
        const page = pages.get(authoritativeId)
        if (page?.workspaceId === workspaceId && page.deletedAt === null) targetPageId = page.id
      } else if (ref.kind === 'page' && rawTarget === '' && (ref.heading || ref.blockId)) {
        targetPageId = sourcePageId
      } else if (ref.kind === 'page') {
        const resolved = resolvePageTarget(pages, workspaceId, rawTarget, aliases)
        if (resolved.status === 'resolved') targetPageId = resolved.page.id
      }
      const targetBlockId =
        ref.kind === 'block' && targetBlock?.pageId === targetPageId ? targetBlock.id : null
      if (ref.kind === 'block' && targetBlockId === null) targetPageId = null
      const fragment = ref.kind === 'page' ? { heading: ref.heading, blockId: ref.blockId } : {}
      const fragmentBlock =
        ref.kind === 'page' && targetPageId && (ref.heading || ref.blockId)
          ? resolveFragment(blocks, targetPageId, fragment)
          : null
      // The kind that matched, in the order KNW-247 fixes, so a later rename can be explained.
      let resolvedBy: LinkResolvedBy | null = null
      if (ref.kind === 'block') resolvedBy = targetBlockId ? 'block-id' : null
      else if (ref.blockId) resolvedBy = fragmentBlock ? 'block-id' : null
      else if (ref.heading) resolvedBy = fragmentBlock ? 'heading-id' : null
      else if (ref.pageId) resolvedBy = targetPageId ? 'page-id' : null
      else if (rawTarget === '') resolvedBy = targetPageId ? 'page-id' : null
      else if (targetPageId) {
        const normalized = normalizePageTarget(rawTarget)
        resolvedBy = aliases.some(
          (a) =>
            a.workspaceId === workspaceId &&
            a.pageId === targetPageId &&
            normalizePageTarget(a.alias) === normalized,
        )
          ? 'alias'
          : 'title'
      }
      rows.push({
        sourcePageId,
        sourceBlockId: block.id,
        occurrence: occurrence++,
        targetPageId,
        targetBlockId: fragmentBlock ? fragmentBlock.id : targetBlockId,
        kind: ref.kind,
        rawTarget,
        targetHeading: ref.kind === 'page' ? (ref.heading ?? null) : null,
        embed: ref.kind === 'page' && ref.embed === true,
        resolvedBy,
      })
    }
  }
  return rows
}
