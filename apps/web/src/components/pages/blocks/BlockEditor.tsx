'use client'

/**
 * Block editing surface (spec 02, BLK-001..BLK-008), behind `blocksEditorEnabled()`.
 *
 * A page's blocks are rows: each row is a textarea over the block's plain text, with the keyboard
 * rules in `./block-editing.ts`. Nothing here is mounted by the page workspace yet; the flag exists
 * so that mounting it is a one line change and the Markdown body stays the default.
 *
 * Edits go through `PATCH /api/pages/:id/blocks`, so the server's tree stays the only truth: after
 * every batch the component renders the tree the server answered with, not its own guess.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toPlainText, textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { blocksEditorEnabled } from './flag'
import { intentFor, liveBlocks, opsForIntent, previousSibling, siblingIndex } from './block-editing'

const ROW_TEXT: Record<string, string> = {
  paragraph: 'text-base',
  heading: 'text-xl font-semibold',
  bulleted_list_item: 'text-base',
  to_do: 'text-base',
}

export function BlockEditor({ pageId, workspaceId }: { pageId: string; workspaceId: string }) {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  const refs = useRef<Record<string, HTMLTextAreaElement | null>>({})
  const enabled = blocksEditorEnabled()

  useEffect(() => {
    let live = true
    fetchPageBlocks(pageId, workspaceId)
      .then((next) => {
        if (live) setBlocks(next)
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : 'Blocks could not be loaded')
      })
    return () => {
      live = false
    }
  }, [pageId, workspaceId])

  const live = useMemo(() => liveBlocks(blocks), [blocks])

  useEffect(() => {
    if (focusId === null) return
    const el = refs.current[focusId]
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [focusId, live])

  const save = useCallback(
    async (ops: BlockOp[]) => {
      if (!ops.length) return
      setBusy(true)
      setError(null)
      try {
        setBlocks(await sendBlockOps(pageId, workspaceId, ops))
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'The change was refused')
      } finally {
        setBusy(false)
      }
    },
    [pageId, workspaceId],
  )

  const onKeyDown = useCallback(
    async (event: React.KeyboardEvent<HTMLTextAreaElement>, block: Block) => {
      const el = event.currentTarget
      const text = toPlainText(block.text ?? [])
      const previous = previousSibling(live, block.id)
      const intent = intentFor(event, {
        offset: el.selectionStart,
        textLength: text.length,
        hasPrevious: previous !== null,
        canIndent: previous !== null,
        canOutdent: (block.parentId ?? null) !== null,
      })
      if (!intent) return
      event.preventDefault()
      const before = siblingIndex(live, block.id)
      const { ops, focus } = opsForIntent(intent, blocks, block.id)
      if (!ops.length) {
        if (focus) setFocusId(focus)
        return
      }
      setBusy(true)
      setError(null)
      try {
        const next = await sendBlockOps(pageId, workspaceId, ops)
        setBlocks(next)
        const after = liveBlocks(next)
        const target =
          focus ??
          (intent.kind === 'split'
            ? (after[before + 1]?.id ?? after[before]?.id ?? null)
            : (after[Math.min(before, after.length - 1)]?.id ?? null))
        setFocusId(target)
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'The change was refused')
      } finally {
        setBusy(false)
      }
    },
    [blocks, live, pageId, workspaceId],
  )

  if (!enabled)
    return (
      <p role="status" className="text-sm text-tertiary">
        Block editing is off. Set NEXT_PUBLIC_BLOCKS_EDITOR=1 to use it.
      </p>
    )

  return (
    <section aria-label="Page blocks" className="min-w-0 space-y-1">
      {error !== null && (
        <p role="alert" className="rounded border border-red-300 p-2 text-sm">
          {error}
        </p>
      )}
      {live.length === 0 && !busy && (
        <p className="text-sm text-tertiary">
          This page has no blocks yet. Press Enter on an empty row to start one.
        </p>
      )}
      <ul className="min-w-0 space-y-1">
        {live.map((block) => {
          const text = toPlainText(block.text ?? [])
          const checked =
            block.props !== null && (block.props as { checked?: boolean }).checked === true
          return (
            <li key={block.id} className="flex min-w-0 items-start gap-2">
              {block.type === 'to_do' ? (
                <input
                  type="checkbox"
                  checked={checked}
                  aria-label="Done"
                  className="mt-2"
                  onChange={() =>
                    save([
                      {
                        kind: 'update',
                        id: block.id,
                        props: {
                          ...((block.props as Record<string, unknown>) ?? {}),
                          checked: !checked,
                        },
                      },
                    ])
                  }
                />
              ) : block.type === 'bulleted_list_item' ? (
                <span aria-hidden className="mt-2 select-none">
                  •
                </span>
              ) : null}
              <textarea
                ref={(el) => {
                  refs.current[block.id] = el
                }}
                aria-label={`${block.type} block`}
                rows={1}
                defaultValue={text}
                disabled={busy}
                className={`min-w-0 flex-1 resize-none bg-transparent p-1 outline-none ${ROW_TEXT[block.type] ?? 'text-base'}`}
                onKeyDown={(event) => {
                  void onKeyDown(event, block)
                }}
                onBlur={(event) => {
                  const next = event.currentTarget.value
                  if (next === text) return
                  void save([{ kind: 'update', id: block.id, text: textToRuns(next) }])
                }}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
