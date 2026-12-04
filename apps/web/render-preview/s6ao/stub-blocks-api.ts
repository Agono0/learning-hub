/** @/lib/blocks-api for the S6-AO harness: a fixed tree, and ops that answer with the same tree. */
import type { Block } from '@learning-hub/core/blocks/index'
import { blocks } from './fixtures'

export type BlockOp =
  | { kind: string; id?: string; [key: string]: unknown }

export async function fetchPageBlocks(): Promise<Block[]> {
  return blocks
}

export async function sendBlockOps(): Promise<Block[]> {
  return blocks
}
