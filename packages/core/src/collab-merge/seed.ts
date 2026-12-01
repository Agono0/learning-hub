/**
 * The first ops of a page that already exists (ADR 0005, snapshot seed).
 *
 * A page edited before live editing was switched on has blocks but no op log. The seed turns that
 * snapshot into ops under one fixed replica id, `seed`. It is a pure function of the blocks, so the
 * same blocks always give the same op keys and a retry stores nothing new. Two different snapshots
 * would collide on those keys, so the host seeds a page once, in one transaction, and records that.
 */
import { buildTree, toBlockMap, type Block, type TreeNode } from '../blocks/tree'
import { PageDoc, type Op } from './page-doc'
import { diffText } from './text-diff'

export const SEED_REPLICA = 'seed'

export interface SeedBlock {
  id: string
  text: string
}

/** Block types whose text the merge model carries. Other types stay on the REST path. */
export const COLLAB_TEXT_BLOCK_TYPES: readonly string[] = [
  'paragraph',
  'heading',
  'bulleted_list_item',
  'to_do',
]

export function isCollabTextBlock(type: string): boolean {
  return COLLAB_TEXT_BLOCK_TYPES.includes(type)
}

/** Ops that rebuild `blocks`, in order, as one replica. */
export function seedOps(blocks: readonly SeedBlock[]): Op[] {
  const doc = new PageDoc(SEED_REPLICA)
  const ops: Op[] = []
  blocks.forEach((block, index) => {
    ops.push(doc.insertBlock(index, block.id))
    if (block.text.length > 0) ops.push(...doc.insertText(block.id, 0, block.text))
  })
  return ops
}

/**
 * Ops that bring an already-seeded doc back in line with the saved page (ADR 0005, rollback
 * re-entry). While live editing was off, text edits went straight to the saved page and the op log
 * fell behind; on the off-to-on transition the host rebuilds the doc from its log, emits these
 * corrective ops once, and every replica converges on the saved page again. Text only: a block the
 * doc does not know is inserted with its text; a text that diverged is patched with one diff. Block
 * deletions and reorders made while off stay on the saved-page path and are NOT mirrored, so a
 * block the saved page no longer has keeps its doc entry (inert: the editor renders rows from the
 * saved page, never from the doc). Deterministic in the doc state and the snapshot, so two hosts
 * reconciling at once produce identical op keys and the store dedups them.
 */
export function reseedOps(doc: PageDoc, blocks: readonly SeedBlock[]): Op[] {
  const ops: Op[] = []
  const live = doc.blockIds()
  blocks.forEach((block, index) => {
    if (!live.includes(block.id)) {
      ops.push(doc.insertBlock(Math.min(index, doc.blockIds().length), block.id))
    }
    const change = diffText(doc.textOf(block.id), block.text)
    if (change) {
      if (change.remove > 0) ops.push(...doc.deleteText(block.id, change.index, change.remove))
      if (change.insert.length > 0)
        ops.push(...doc.insertText(block.id, change.index, change.insert))
    }
  })
  return ops
}

/**
 * The text blocks of a saved page as seed blocks: live blocks only, depth first so a block follows its
 * parent, text joined from its runs. Blocks of other types are left out and stay on the saved path.
 */
export function seedBlocksFromTree(blocks: Iterable<Block>): SeedBlock[] {
  const out: SeedBlock[] = []
  const walk = (nodes: TreeNode[]) => {
    for (const { block, children } of nodes) {
      if (isCollabTextBlock(block.type)) {
        out.push({ id: block.id, text: (block.text ?? []).map((run) => run.t).join('') })
      }
      walk(children)
    }
  }
  walk(buildTree(toBlockMap(blocks)))
  return out
}
