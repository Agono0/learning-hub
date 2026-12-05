/**
 * Rename refactor: when a page's title changes, links written by title
 * (`[[Old]]`, `[[Old#Heading]]`, `![[Old]]`) follow it, so nothing silently
 * breaks. Links bound to a page id already follow and are left alone. When the
 * link had no alias, the visible text changes with the title; an alias is kept.
 */
import type { Block } from '../blocks/tree'
import type { Run } from '../blocks/text'
import { normalizePageTarget } from './links'

export interface RenameResult {
  blocks: Block[]
  /** Blocks whose text changed. */
  changed: string[]
  links: number
}

export function rewriteLinksForRename(
  blocks: readonly Block[],
  oldNames: readonly string[],
  newTitle: string,
  now: number,
): RenameResult {
  const olds = new Set(oldNames.map(normalizePageTarget).filter(Boolean))
  const changed: string[] = []
  let links = 0
  const next = blocks.map((block) => {
    if (block.deletedAt !== null) return block
    let touched = false
    const text: Run[] = block.text.map((run) => {
      const ref = run.ref
      if (!ref || ref.kind !== 'page' || ref.pageId || !ref.title) return run
      if (!olds.has(normalizePageTarget(ref.title))) return run
      // An alias is a name the author chose; only the target moves.
      touched = true
      links++
      return { ...run, ref: { ...ref, title: newTitle } }
    })
    if (!touched) return block
    changed.push(block.id)
    return { ...block, text, updatedAt: now }
  })
  return { blocks: next, changed, links }
}
