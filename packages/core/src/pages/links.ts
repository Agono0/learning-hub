import type { Block } from '../blocks/tree'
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
}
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
      } else if (ref.kind === 'page') {
        const resolved = resolvePageTarget(pages, workspaceId, rawTarget, aliases)
        if (resolved.status === 'resolved') targetPageId = resolved.page.id
      }
      const targetBlockId =
        ref.kind === 'block' && targetBlock?.pageId === targetPageId ? targetBlock.id : null
      if (ref.kind === 'block' && targetBlockId === null) targetPageId = null
      rows.push({
        sourcePageId,
        sourceBlockId: block.id,
        occurrence: occurrence++,
        targetPageId,
        targetBlockId,
        kind: ref.kind,
        rawTarget,
      })
    }
  }
  return rows
}
