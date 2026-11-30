'use client'

/**
 * Block editing surface (spec 02, BLK-001..BLK-008), behind `blocksEditorEnabled()`.
 *
 * A page's blocks are rows: each row is a textarea over the block's plain text, with the keyboard
 * rules in `./block-editing.ts`. The surface is on unless `NEXT_PUBLIC_BLOCKS_EDITOR=0`, which puts
 * the Markdown body back for anyone who needs it.
 *
 * Edits go through `PATCH /api/pages/:id/blocks`, so the server's tree stays the only truth: after
 * every batch the component renders the tree the server answered with, not its own guess.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toPlainText, textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { blocksEditorEnabled } from './flag'
import { intentFor, liveBlocks, opsForIntent, previousSibling, siblingIndex } from './block-editing'

const ROW_TEXT: Record<string, string> = {
  paragraph: 'text-base',
  heading: 'text-xl font-semibold',
  bulleted_list_item: 'text-base',
  to_do: 'text-base',
}

export function BlockEditor({
  pageId,
  workspaceId,
  revision = 0,
}: {
  pageId: string
  workspaceId: string
  /** Bumped by the page workspace after a saved Markdown body rewrote the tree. */
  revision?: number
}) {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  /**
   * The block that grew out of the first row of an empty page. That row keeps its textarea when the
   * insert lands, so the caret, the focus and anything typed while the request was on the wire stay
   * where the user put them instead of dying with a row that is being replaced.
   */
  const [draftBlockId, setDraftBlockId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const refs = useRef<Record<string, HTMLTextAreaElement | null>>({})
  const firstRow = useRef<HTMLTextAreaElement | null>(null)
  const enabled = blocksEditorEnabled()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)

  useEffect(() => {
    let live = true
    fetchPageBlocks(pageId, workspaceId)
      .then((next) => {
        if (live) setBlocks(next)
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : t('blocks.loadFailed'))
      })
      .finally(() => {
        if (live) setLoaded(true)
      })
    return () => {
      live = false
    }
    // t is stable per locale; re-running on it would refetch for a language change.
  }, [pageId, workspaceId, revision])

  const live = useMemo(() => liveBlocks(blocks), [blocks])

  // Another page must not show this one's rows while its own tree is on the way.
  useEffect(() => {
    setBlocks([])
    setLoaded(false)
    setDraftBlockId(null)
  }, [pageId])

  // The row that was block one is a draft again when that block is deleted: it starts empty rather
  // than keeping the text of the block that is gone.
  useEffect(() => {
    if (draftBlockId === null || live.length !== 0) return
    setDraftBlockId(null)
    if (firstRow.current) firstRow.current.value = ''
  }, [draftBlockId, live.length])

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

  const start = useCallback(
    async (text: string) => {
      setBusy(true)
      setError(null)
      try {
        const next = await sendBlockOps(pageId, workspaceId, [
          { kind: 'insert', type: 'paragraph', index: 0, text: textToRuns(text) },
        ])
        setBlocks(next)
        const first = liveBlocks(next)[0]
        // Adopt the row in place rather than clearing it and focusing a new one: no remount, so the
        // caret does not jump and a keystroke that arrives after the response is not dropped.
        if (first) setDraftBlockId(first.id)
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : t('blocks.refused'))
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
        setError(e instanceof Error ? e.message : t('blocks.refused'))
      } finally {
        setBusy(false)
      }
    },
    [blocks, live, pageId, workspaceId],
  )

  const adopted = live[0] !== undefined && live[0].id === draftBlockId ? live[0] : null
  const adoptedText = adopted ? toPlainText(adopted.text ?? []) : ''

  if (!enabled)
    return (
      <p role="status" className="text-sm text-tertiary">
        {t('blocks.off')}
      </p>
    )

  return (
    <section aria-label={t('blocks.section')} className="min-w-0 space-y-1">
      {error !== null && (
        <p role="alert" className="rounded border border-red-300 p-2 text-sm">
          {error}
        </p>
      )}
      {!loaded && (
        <p role="status" className="text-sm text-tertiary">
          {t('blocks.loading')}
        </p>
      )}
      <ul className="min-w-0 space-y-1">
        {loaded && (adopted !== null || live.length === 0) && (
          <li className="flex min-w-0 items-start gap-2">
            <textarea
              ref={(el) => {
                firstRow.current = el
                if (adopted) refs.current[adopted.id] = el
              }}
              aria-label="paragraph block"
              rows={1}
              defaultValue={adoptedText}
              placeholder={adopted ? undefined : t('blocks.start')}
              className="min-w-0 flex-1 resize-none bg-transparent p-1 text-base outline-none"
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                if (adopted) {
                  void onKeyDown(event, adopted)
                  return
                }
                // One insert at a time; the row stays typable while it is out.
                if (busy) return
                const text = event.currentTarget.value.trim()
                if (text) void start(text)
              }}
              onBlur={(event) => {
                if (!adopted) return
                const next = event.currentTarget.value
                if (next === adoptedText) return
                void save([{ kind: 'update', id: adopted.id, text: textToRuns(next) }])
              }}
            />
          </li>
        )}
        {live.map((block) => {
          if (adopted !== null && block.id === adopted.id) return null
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
