/**
 * Parsing a page into index rows (spec 05 KNW-240, KNW-247).
 *
 * The index stores one row per link occurrence and nothing else, so this is the step that turns a
 * page body into rows. It is pure: the caller reads the blocks, this returns the rows and the
 * content hash the incremental pass compares next time. A parse that cannot read a page returns the
 * reason instead of throwing, because one bad page must not stop a build.
 */
import { extractPageLinks, type PageAlias } from '../pages/links'
import type { Page } from '../pages/types'
import type { Block } from '../blocks/tree'
import type { TargetKind } from './storage'
import type { ParsedPage } from './build'

/** FNV-1a over the canonical block text: cheap, stable, and enough to notice a change. */
export function contentHashOf(blocks: readonly Block[]): string {
  const text = JSON.stringify(blocks)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/** How a link was written decides what it targets: a block ref, a heading, or the page itself. */
export function targetKindOf(link: {
  kind: 'page' | 'block'
  targetHeading: string | null
}): TargetKind {
  if (link.kind === 'block') return 'block'
  if (link.targetHeading !== null) return 'heading'
  return 'page'
}

/**
 * The rows for one page. `context` is the block the link sits in, and `line` is the occurrence
 * within that block, so a row key stays stable when text moves around it. An unresolved link is
 * indexed under the target as typed, so it can be resolved later without reparsing the page.
 */
export function parsePageIndex(input: {
  workspaceId: string
  pageId: string
  blocks: readonly Block[]
  pages: ReadonlyMap<string, Page>
  aliases: readonly PageAlias[]
}): ParsedPage {
  const contentHash = contentHashOf(input.blocks)
  try {
    const links = extractPageLinks(
      input.blocks,
      input.pages,
      input.pageId,
      input.workspaceId,
      input.aliases,
    )
    const rows = links.map((link) => ({
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      targetKind: targetKindOf(link),
      targetId: link.targetPageId ?? link.targetBlockId ?? link.rawTarget,
      linkType: link.embed ? ('embed' as const) : ('link' as const),
      context: link.sourceBlockId,
      displayText: link.rawTarget,
      line: link.occurrence,
      contentHash,
    }))
    return { pageId: input.pageId, contentHash, rows }
  } catch (error) {
    return {
      pageId: input.pageId,
      contentHash,
      rows: [],
      error: error instanceof Error ? error.message : 'the page could not be parsed',
    }
  }
}
