/**
 * Ambiguous links (spec 05 KNW-247, 70 OLG-002 baseline). A link written by title resolves to a page
 * only when exactly one live page answers to that title. When two do, the index stores the link with
 * no target and `ambiguityOptions` names the candidates, but until now nothing listed those links or
 * let the author pick. This module finds them and binds one to a chosen page.
 *
 * The fixed resolution order stays: an alias wins over a title, so a title that is also an alias is
 * not ambiguous. Binding sets `pageId` on the link and leaves its title, alias and heading as typed,
 * so the visible words do not change and a later rename still reads the typed text.
 */
import type { Block } from '../blocks/tree'
import type { Run } from '../blocks/text'
import { normalizePageTarget } from '../pages/links'

export interface AmbiguityPage {
  id: string
  title: string
  deletedAt: number | null
}

export interface AmbiguityAlias {
  pageId: string
  alias: string
}

export interface AmbiguousLink {
  sourcePageId: string
  blockId: string
  /** Index of the link run in the block's runs. */
  runIndex: number
  /** The title as typed. */
  title: string
  heading: string | null
  embed: boolean
  candidates: { pageId: string; title: string }[]
}

export function findAmbiguousLinks(
  blocks: readonly Block[],
  pages: readonly AmbiguityPage[],
  aliases: readonly AmbiguityAlias[] = [],
): AmbiguousLink[] {
  const aliasKeys = new Set(aliases.map((a) => normalizePageTarget(a.alias)))
  const byTitle = new Map<string, { pageId: string; title: string }[]>()
  for (const page of pages) {
    if (page.deletedAt !== null) continue
    const key = normalizePageTarget(page.title)
    if (!key) continue
    const list = byTitle.get(key) ?? []
    list.push({ pageId: page.id, title: page.title })
    byTitle.set(key, list)
  }
  const out: AmbiguousLink[] = []
  for (const block of blocks) {
    if (block.deletedAt !== null) continue
    block.text.forEach((run, runIndex) => {
      const ref = run.ref
      if (!ref || ref.kind !== 'page' || ref.pageId || !ref.title) return
      const key = normalizePageTarget(ref.title)
      if (!key || aliasKeys.has(key)) return
      const candidates = byTitle.get(key)
      if (!candidates || candidates.length < 2) return
      out.push({
        sourcePageId: block.pageId,
        blockId: block.id,
        runIndex,
        title: ref.title,
        heading: ref.heading ?? null,
        embed: ref.embed === true,
        candidates: [...candidates].sort((a, b) => a.pageId.localeCompare(b.pageId)),
      })
    })
  }
  return out.sort(
    (a, b) =>
      a.sourcePageId.localeCompare(b.sourcePageId) ||
      a.blockId.localeCompare(b.blockId) ||
      a.runIndex - b.runIndex,
  )
}

/**
 * Bind the link run at `runIndex` to `targetPageId`. Returns null when the run is no longer the
 * same unbound page link with that title (the block changed since the list was loaded).
 */
export function bindAmbiguousLink(
  runs: readonly Run[],
  runIndex: number,
  title: string,
  targetPageId: string,
): Run[] | null {
  const run = runs[runIndex]
  const ref = run?.ref
  if (!run || !ref || ref.kind !== 'page' || ref.pageId) return null
  if (normalizePageTarget(ref.title ?? '') !== normalizePageTarget(title)) return null
  return runs.map((r, i) => (i === runIndex ? { ...r, ref: { ...ref, pageId: targetPageId } } : r))
}
