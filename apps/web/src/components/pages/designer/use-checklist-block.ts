'use client'

/**
 * Checklist block data (spec 06.97, DSG-9700 rule 3: a tick is saved as the user makes it).
 *
 * Reads the page's blocks once, then writes one small op per press through
 * `/api/pages/[id]/blocks`. Every write is optimistic: the row changes at once, and if the server
 * refuses (the cap, a page that was deleted, a lost connection), one line says why. Nothing here asks the user to save.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CHECKLIST_MAX_ITEMS,
  CHECKLIST_ITEM_TYPE,
  compareSiblings,
  newBlockId,
} from '@learning-hub/core/blocks'
import { pagesRequest } from '@/lib/pages-api'
import type { ChecklistItemView } from './ChecklistBlock'

interface BlockDto {
  id: string
  type: string
  parentId: string | null
  props: Record<string, unknown>
  text: { t: string }[]
  position: string
  deletedAt: number | null
}

function plainText(block: BlockDto): string {
  return (block.text ?? []).map((run) => (typeof run.t === 'string' ? run.t : '')).join('')
}

/**
 * The items of one checklist, in page order. Exported so the order it produces is assertable
 * without rendering the hook: `compareSiblings` is the editor's order, and a checklist drawn in
 * a different order than the body is the defect this replaces.
 */
export function toItems(blocks: readonly BlockDto[], checklistId: string): ChecklistItemView[] {
  return blocks
    .filter(
      (b) => b.parentId === checklistId && b.type === CHECKLIST_ITEM_TYPE && b.deletedAt === null,
    )
    .sort(compareSiblings)
    .map((b) => ({ id: b.id, text: plainText(b), checked: b.props?.checked === true }))
}

function merge(blocks: readonly BlockDto[], changed: readonly BlockDto[]): BlockDto[] {
  const byId = new Map(blocks.map((b) => [b.id, b]))
  for (const block of changed) byId.set(block.id, block)
  return [...byId.values()]
}

export interface ChecklistBlockState {
  items: ChecklistItemView[]
  loading: boolean
  error: string | null
  full: boolean
  max: number
  toggle: (itemId: string, checked: boolean) => void
  setText: (itemId: string, text: string) => void
  add: () => void
  enter: (itemId: string) => void
  /** Drag or arrow-key reorder; the item stays inside its own checklist. */
  move: (itemId: string, toIndex: number) => void
  reload: () => void
}

