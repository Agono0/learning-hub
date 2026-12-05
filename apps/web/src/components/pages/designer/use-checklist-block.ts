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

export function useChecklistBlock(
  workspaceId: string,
  pageId: string,
  checklistId: string,
): ChecklistBlockState {
  // The whole page body is held in a ref: only the checklist's items are rendered, and every write
  // merges its changed blocks back into the copy the next write starts from.
  const blocks = useRef<BlockDto[]>([])
  const [items, setItems] = useState<ChecklistItemView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const alive = useRef(true)
  const generation = useRef(0)
  const queue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const load = useCallback(async () => {
    const version = ++generation.current
    setLoading(true)
    try {
      const data = await pagesRequest<{ blocks: BlockDto[] }>(
        `pages/${encodeURIComponent(pageId)}/blocks`,
        workspaceId,
      )
      if (!alive.current || version !== generation.current) return
      blocks.current = data.blocks
      setItems(toItems(data.blocks, checklistId))
      setError(null)
    } catch {
      if (alive.current) setError('load')
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [checklistId, pageId, workspaceId])

  useEffect(() => {
    void load()
    return () => {
      generation.current++
    }
  }, [load])

  /** Serialize writes so a slow tick cannot overwrite a newer text edit. */
  const write = useCallback(
    (
      body: Record<string, unknown>,
      _optimistic: (current: ChecklistItemView[]) => ChecklistItemView[],
    ) => {
      const version = generation.current
      const execute = async () => {
        if (!alive.current || version !== generation.current) return
        setError(null)
        try {
          const data = await pagesRequest<{ changed: BlockDto[]; nextItemId?: string | null }>(
            `pages/${encodeURIComponent(pageId)}/blocks`,
            workspaceId,
            'POST',
            body,
          )
          if (!alive.current || version !== generation.current) return
          blocks.current = merge(blocks.current, data.changed)
          setItems(toItems(blocks.current, checklistId))
          if (data.nextItemId)
            requestAnimationFrame(() =>
              document.getElementById(`checklist-item-${data.nextItemId}`)?.focus(),
            )
        } catch (failure) {
          if (!alive.current || version !== generation.current) return
          const message = failure instanceof Error ? failure.message : ''
          setError(message.includes('at most 100') ? 'full' : 'write')
        }
      }
      queue.current = queue.current.then(execute, execute)
      return queue.current
    },
    [checklistId, pageId, workspaceId],
  )

  const toggle = useCallback(
    (itemId: string, checked: boolean) =>
      void write({ op: 'checklist.set', itemId, checked }, (current) =>
        current.map((item) => (item.id === itemId ? { ...item, checked } : item)),
      ),
    [write],
  )

  const setText = useCallback(
    (itemId: string, text: string) =>
      void write({ op: 'checklist.text', itemId, text }, (current) =>
        current.map((item) => (item.id === itemId ? { ...item, text } : item)),
      ),
    [write],
  )

  const add = useCallback(() => {
    if (items.length >= CHECKLIST_MAX_ITEMS) {
      setError('full')
      return
    }
    const id = newBlockId()
    void write({ op: 'checklist.append', id, checklistId }, (current) => [
      ...current,
      { id, text: '', checked: false },
    ])
  }, [checklistId, items.length, write])

  /**
   * Return in an item makes the next one; return in an empty item ends the list and changes
   * nothing, which is why this only adds when the item has words.
   */
  const enter = useCallback(
    (itemId: string) => {
      const id = newBlockId()
      const at = items.findIndex((row) => row.id === itemId) + 1
      void write({ op: 'checklist.enter', itemId, id }, (current) => {
        const next = current.slice()
        next.splice(at, 0, { id, text: '', checked: false })
        return next
      })
    },
    [checklistId, items, write],
  )

  const move = useCallback(
    (itemId: string, toIndex: number) => {
      const from = items.findIndex((row) => row.id === itemId)
      if (from < 0) return
      const to = Math.max(0, Math.min(items.length - 1, toIndex))
      if (to === from) return
      void write({ op: 'checklist.move', itemId, toIndex: to }, (current) => {
        const next = current.slice()
        const [row] = next.splice(from, 1)
        next.splice(to, 0, row)
        return next
      })
    },
    [items, write],
  )

  return {
    items,
    loading,
    error,
    full: items.length >= CHECKLIST_MAX_ITEMS,
    max: CHECKLIST_MAX_ITEMS,
    toggle,
    setText,
    add,
    enter,
    move,
    reload: () => void load(),
  }
}
