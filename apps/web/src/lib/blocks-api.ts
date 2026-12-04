import type { Block } from '@learning-hub/core/blocks/index'
import { apiGet, apiSend } from './transport'

/**
 * Client for the page block tree (spec 02, BLK-001..BLK-008). The server owns the tree; this module
 * only names the operations the editor sends and the shape that comes back.
 */

export type BlockOp =
  | {
      kind: 'insert'
      id?: string
      parentId?: string | null
      index?: number
      type: string
      text?: { t: string }[]
      props?: unknown
      /** The block's own direction; absent leaves it auto. */
      dir?: 'auto' | 'ltr' | 'rtl'
    }
  | {
      kind: 'update'
      id: string
      text?: { t: string }[]
      props?: unknown
      dir?: 'auto' | 'ltr' | 'rtl'
    }
  | { kind: 'move'; id: string; parentId: string | null; index: number }
  | { kind: 'convert'; id: string; type: string; props?: unknown }
  | { kind: 'delete'; id: string }
  | { kind: 'restore'; id: string }

function blocksPath(pageId: string, workspaceId: string): string {
  const url = new URL(`/api/pages/${encodeURIComponent(pageId)}/blocks`, 'http://localhost')
  url.searchParams.set('workspaceId', workspaceId)
  return url.pathname + url.search
}

/** Every block of the page, tombstones included. */
export async function fetchPageBlocks(pageId: string, workspaceId: string): Promise<Block[]> {
  const { blocks } = await apiGet<{ blocks: Block[] }>(blocksPath(pageId, workspaceId))
  return blocks
}

/** Apply operations in order; the answer is the tree after the last one. */
export async function sendBlockOps(
  pageId: string,
  workspaceId: string,
  ops: BlockOp[],
): Promise<Block[]> {
  const { blocks } = await apiSend<{ blocks: Block[] }>(blocksPath(pageId, workspaceId), 'PATCH', {
    ops,
  })
  return blocks
}
