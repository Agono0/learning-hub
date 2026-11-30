/** Copy a live block tree to a page without changing its source (DSG-9400/9401). */
import {
  BlockOpError,
  childrenOf,
  insertBlock,
  type Block,
  type BlockMap,
  type OpResult,
} from './tree'
import type { BlockRegistry } from './registry'

export function copyBlockTree(
  registry: BlockRegistry,
  source: BlockMap,
  target: BlockMap,
  input: { rootId: string; targetPageId: string; newId: () => string; now?: number },
): OpResult & { rootId: string } {
  const root = source.get(input.rootId)
  if (!root || root.deletedAt !== null) throw new BlockOpError('not-found', 'Block not found')
  let blocks = new Map(target)
  const changed = new Map<string, Block>()
  const visited = new Set<string>()
  const now = input.now ?? Date.now()
  function copy(original: Block, parentId: string | null): string {
    if (visited.has(original.id)) throw new BlockOpError('cycle', 'Block tree contains a cycle')
    visited.add(original.id)
    const id = input.newId()
    // Copy content and appearance only. Comments/history live outside these fields, and
    // identifiers/timestamps/parent links always belong to the new tree.
    const result = insertBlock(registry, blocks, {
      id,
      pageId: input.targetPageId,
      type: original.type,
      parentId,
      text: structuredClone(original.text),
      // A copy of a locked block lands unlocked (DSG-15001.6).
      props: unlockedProps(original.props),
      now,
    })
    blocks = result.blocks
    for (const block of result.changed) changed.set(block.id, block)
    for (const child of childrenOf(source, original.id)) copy(child, id)
    return id
  }
  const rootId = copy(root, null)
  return { blocks, changed: [...changed.values()], rootId }
}

export interface CopyPageChoice {
  id: string
  title: string
  editable: boolean
  lastOpenedAt: number
}
/** No contents search, locked/read-only targets absent, eight recents until search is used. */
export function copyPageChoices<T extends CopyPageChoice>(pages: readonly T[], query: string): T[] {
  const term = query.trim().toLocaleLowerCase()
  const matching = pages
    .filter((page) => page.editable && page.title.toLocaleLowerCase().startsWith(term))
    .sort((a, b) => b.lastOpenedAt - a.lastOpenedAt || a.title.localeCompare(b.title))
  return term === '' ? matching.slice(0, 8) : matching
}

/** A copy never carries the lock of the block it came from. */
function unlockedProps(props: Block['props']): Block['props'] {
  const copy = structuredClone(props)
  delete copy.locked
  return copy
}
