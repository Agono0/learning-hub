/**
 * Parsing a page into index rows (spec 05 KNW-240, KNW-247).
 *
 * The index stores one row per link occurrence and nothing else, so this is the step that turns a
 * page body into rows. It is pure: the caller reads the blocks, this returns the rows and the
 * content hash the incremental pass compares next time. A parse that cannot read a page returns the
 * reason instead of throwing, because one bad page must not stop a build.
 */
import { extractPageLinks, type PageAlias } from '../pages/links'
import { findMentionsInPage } from '../pages/mentions'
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
      resolvedKind: link.resolvedBy,
      typedTarget: link.rawTarget,
      linkType: link.embed ? ('embed' as const) : ('link' as const),
      context: link.sourceBlockId,
      displayText: link.rawTarget,
      line: link.occurrence,
      contentHash,
    }))
    // Mentions are their own rows: a page that names another without linking to it is still a link
    // the reader wants to find, and the masked link runs keep it from counting the same text twice.
    const aliasesByPage = new Map<string, string[]>()
    for (const alias of input.aliases) {
      const list = aliasesByPage.get(alias.pageId) ?? []
      list.push(alias.alias)
      aliasesByPage.set(alias.pageId, list)
    }
    const mentionRows = findMentionsInPage({
      blocks: input.blocks,
      pages: input.pages,
      aliasesByPage,
    }).map((mention) => ({
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      targetKind: 'page' as const,
      targetId: mention.targetPageId,
      resolvedKind: 'title' as const,
      typedTarget: mention.match,
      linkType: 'mention' as const,
      context: mention.blockId,
      displayText: mention.match,
      line: mention.index,
      contentHash,
    }))
    // A card embed names its card by id, so it indexes as a card edge: the page points at the card,
    // which is what a card's own surface reads to say where it is referenced (KNW-320).
    const cardRows = input.blocks
      .filter(
        (block) =>
          block.deletedAt === null && block.pageId === input.pageId && block.type === 'card_embed',
      )
      .flatMap((block) => {
        const props = block.props as { cardId?: unknown; displayText?: unknown }
        const cardId = typeof props.cardId === 'string' ? props.cardId.trim() : ''
        if (cardId === '') return []
        return [
          {
            workspaceId: input.workspaceId,
            pageId: input.pageId,
            targetKind: 'card' as const,
            targetId: cardId,
            resolvedKind: 'card-id' as const,
            typedTarget: null,
            linkType: 'link' as const,
            context: block.id,
            displayText: typeof props.displayText === 'string' ? props.displayText : '',
            line: 0,
            contentHash,
          },
        ]
      })
    return {
      pageId: input.pageId,
      contentHash,
      rows: [...rows, ...mentionRows, ...cardRows],
    }
  } catch (error) {
    return {
      pageId: input.pageId,
      contentHash,
      rows: [],
      error: error instanceof Error ? error.message : 'the page could not be parsed',
    }
  }
}
