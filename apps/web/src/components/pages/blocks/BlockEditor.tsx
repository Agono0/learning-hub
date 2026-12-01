'use client'

/**
 * Block editing surface (spec 02, BLK-001..BLK-008), behind `blocksEditorEnabled()`.
 *
 * A page's blocks are rows: each row is a textarea over the block's plain text, with the keyboard
 * rules in `./block-editing.ts`. The surface is on unless `NEXT_PUBLIC_BLOCKS_EDITOR=0`, which puts
 * the Markdown body back for anyone who needs it.
 *
 * Edits go through `PATCH /api/pages/:id/blocks`, so the server's tree stays the only truth: after
 * every batch the component renders the tree the server answered with, not its own guess. The rows
 * the caret needs while a batch is out - the first row of an empty page, the row a split opens, the
 * row a merge joins - are kept mounted across the answer, so a keystroke typed in the meantime has
 * somewhere to land; the answer still decides the tree.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { editRuns, toPlainText, textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { codePointOffset, diffText, mapOffset, utf16Offset } from '@learning-hub/core/collab-merge'
import { RowCursors } from '../../collab/RowCursors'
import { useCollabSession } from '../../collab/useCollabSession'
import { useLiveFlag } from '../../collab/useLiveFlag'
import { useRemoteCursors } from '../../collab/useRemoteCursors'
import { blocksEditorEnabled } from './flag'
import { intentFor, liveBlocks, opsForIntent, previousSibling, siblingIndex } from './block-editing'

const ROW_TEXT: Record<string, string> = {
  paragraph: 'text-base',
  heading: 'text-xl font-semibold',
  bulleted_list_item: 'text-base',
  to_do: 'text-base',
}

/**
 * The tree as the rows show it: a row can hold text typed after its last save, and the operations a
 * key press turns into have to agree with the screen, not with the last saved copy.
 */
function withVisibleText(
  blocks: readonly Block[],
  id: string,
  text: string,
  previousId: string | null,
  previousText: string,
): Block[] {
  return blocks.map((block) => {
    // A row's own edit keeps its runs; the row above only changes when a merge joins into it.
    if (block.id === id) return { ...block, text: editRuns(block.text ?? [], text) }
    if (previousId !== null && block.id === previousId) {
      return { ...block, text: editRuns(block.text ?? [], previousText) }
    }
    return block
  })
}

/** A row that exists only locally, between a split key press and the tree that answers it. */
interface PendingRow {
  key: string
  afterId: string
  text: string
  type: string
  checked: boolean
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
  /**
   * The row a split opens before the server has answered. The caret moves into it straight away, so
   * text typed while the write is out lands in the new block rather than in the row above it or
   * nowhere at all.
   */
  const [pendingRow, setPendingRow] = useState<PendingRow | null>(null)
  /**
   * The key each local row kept once its block was named. A row that changes key is replaced, and a
   * replaced textarea loses what was typed in it, so the key sticks to the block from then on.
   */
  const [localKeys, setLocalKeys] = useState<Record<string, string>>({})
  const [loaded, setLoaded] = useState(false)
  const refs = useRef<Record<string, HTMLTextAreaElement | null>>({})
  const firstRow = useRef<HTMLTextAreaElement | null>(null)
  const rowSeq = useRef(0)
  /** Text a key press already put on the wire, so the row it came from does not send it again. */
  const heldText = useRef<Record<string, string>>({})
  const enabled = blocksEditorEnabled()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const blocksRef = useRef<Block[]>([])
  blocksRef.current = blocks
  const persistTimers = useRef<Record<string, number>>({})
  const liveFlag = useLiveFlag(workspaceId)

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
    setPendingRow(null)
    setLocalKeys({})
    heldText.current = {}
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
    // Only take the caret when it is somewhere else: an answer that lands while the user is typing
    // in this row must not move their caret to the end.
    if (document.activeElement === el) return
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

  /**
   * A row's merged text changed because someone else typed. The field takes it and the caret keeps its
   * place in the text; the merged text is then saved like any edit, so the saved page follows. Rows
   * that are not on the screen are left to the next load.
   */
  const onRemoteText = useCallback(
    ({ blockId, text }: { blockId: string; text: string }) => {
      const el = refs.current[blockId]
      if (!el || el.value === text) return
      const change = diffText(el.value, text)
      const focused = document.activeElement === el
      const start = codePointOffset(el.value, el.selectionStart)
      const end = codePointOffset(el.value, el.selectionEnd)
      el.value = text
      if (focused && change) {
        el.setSelectionRange(
          utf16Offset(text, mapOffset(start, change)),
          utf16Offset(text, mapOffset(end, change)),
        )
      }
      window.clearTimeout(persistTimers.current[blockId])
      persistTimers.current[blockId] = window.setTimeout(() => {
        const block = blocksRef.current.find((b) => b.id === blockId)
        const field = refs.current[blockId]
        if (!block || !field || field.value === toPlainText(block.text ?? [])) return
        heldText.current[blockId] = field.value
        void save([{ kind: 'update', id: blockId, text: editRuns(block.text ?? [], field.value) }])
      }, 800)
    },
    [save],
  )
  const collab = useCollabSession({
    workspaceId,
    pageId,
    enabled: liveFlag.live && loaded,
    onRemoteText,
  })
  const cursors = useRemoteCursors({ workspaceId, pageId, enabled: liveFlag.live && loaded })
  useEffect(
    () => () => {
      Object.values(persistTimers.current).forEach((id) => window.clearTimeout(id))
    },
    [],
  )
  const reportCaret = useCallback(
    (blockId: string, el: HTMLTextAreaElement) => {
      cursors.report(
        blockId,
        codePointOffset(el.value, el.selectionStart),
        codePointOffset(el.value, el.selectionEnd),
      )
    },
    [cursors],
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
      const value = el.value
      const previous = previousSibling(live, block.id)
      const intent = intentFor(event, {
        offset: el.selectionStart,
        textLength: value.length,
        hasPrevious: previous !== null,
        canIndent: previous !== null,
        canOutdent: (block.parentId ?? null) !== null,
      })
      if (!intent) return
      event.preventDefault()
      // One write at a time, and the surface says so while it waits. The caret keeps its row, so
      // ordinary typing is never dropped; a structural key pressed in this window is not applied.
      if (busy) return
      const previousEl = previous ? refs.current[previous.id] : null
      const previousValue = previousEl
        ? previousEl.value
        : previous
          ? toPlainText(previous.text ?? [])
          : ''
      const before = siblingIndex(live, block.id)
      const visible = withVisibleText(blocks, block.id, value, previous?.id ?? null, previousValue)
      const { ops, focus } = opsForIntent(intent, visible, block.id)
      if (!ops.length) {
        if (focus) setFocusId(focus)
        return
      }
      rowSeq.current += 1
      const key = `pending-row-${rowSeq.current}`
      const checked =
        block.props !== null && (block.props as { checked?: boolean }).checked === true
      // Move the rows the way the key press says, before the answer: a split opens the row the rest
      // of the line moves into, a merge puts this row's text into the one above and takes the caret.
      if (intent.kind === 'split') {
        el.value = value.slice(0, intent.offset)
        heldText.current[block.id] = el.value
        setPendingRow({
          key,
          afterId: block.id,
          text: value.slice(intent.offset),
          type: block.type,
          checked,
        })
        setFocusId(key)
      } else if (intent.kind === 'merge-back' && previous && previousEl) {
        previousEl.value = previousValue + value
        heldText.current[block.id] = value
        setFocusId(previous.id)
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
        if (intent.kind === 'split') {
          setPendingRow((row) => (row?.key === key ? null : row))
          if (target !== null) setLocalKeys((map) => ({ ...map, [target]: key }))
        }
        delete heldText.current[block.id]
        if (target !== null) setFocusId(target)
      } catch (e: unknown) {
        // The answer never came: put the rows back the way the key press found them, folding in
        // whatever was typed into the local row meanwhile so nothing typed is thrown away.
        delete heldText.current[block.id]
        if (intent.kind === 'split') {
          const localEl = refs.current[key]
          const rest = localEl ? localEl.value : value.slice(intent.offset)
          el.value = value.slice(0, intent.offset) + rest
          setPendingRow((row) => (row?.key === key ? null : row))
          setFocusId(block.id)
        } else if (intent.kind === 'merge-back' && previous && previousEl) {
          const joined = previousValue + value
          const current = previousEl.value
          previousEl.value =
            previousValue + (current.startsWith(joined) ? current.slice(joined.length) : '')
          setFocusId(block.id)
        }
        setError(e instanceof Error ? e.message : t('blocks.refused'))
      } finally {
        setBusy(false)
      }
    },
    [blocks, busy, live, pageId, workspaceId],
  )

  const adopted = live[0] !== undefined && live[0].id === draftBlockId ? live[0] : null
  const adoptedText = adopted ? toPlainText(adopted.text ?? []) : ''
  const entries: { key: string; block: Block | null }[] = []
  for (const block of live) {
    if (adopted === null || block.id !== adopted.id) {
      entries.push({ key: localKeys[block.id] ?? block.id, block })
    }
    if (pendingRow !== null && pendingRow.afterId === block.id) {
      entries.push({ key: pendingRow.key, block: null })
    }
  }

  if (!enabled)
    return (
      <p role="status" className="text-sm text-tertiary">
        {t('blocks.off')}
      </p>
    )

  return (
    <section aria-label={t('blocks.section')} aria-busy={busy} className="min-w-0 space-y-1">
      {error !== null && (
        <p role="alert" className="rounded border border-rose-300 p-2 text-sm">
          {error}
        </p>
      )}
      {!loaded && (
        <p role="status" className="text-sm text-tertiary">
          {t('blocks.loading')}
        </p>
      )}
      {loaded && busy && (
        // A span, not a paragraph: the page workspace owns the paragraph status line.
        <span role="status" className="block text-xs opacity-70">
          {t('blocks.saving')}
        </span>
      )}
      {liveFlag.live && collab.status !== 'off' && (
        <span
          role="status"
          data-testid="live-editing-status"
          className="block text-xs text-neutral-600 dark:text-neutral-300"
        >
          {t(`collab.live.status.${collab.status}`)}
        </span>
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
              onInput={(event) => {
                if (adopted) collab.localEdit(adopted.id, event.currentTarget.value)
              }}
              onSelect={(event) => {
                if (adopted) reportCaret(adopted.id, event.currentTarget)
              }}
              onBlur={(event) => {
                if (!adopted) return
                const next = event.currentTarget.value
                if (next === adoptedText) return
                void save([
                  { kind: 'update', id: adopted.id, text: editRuns(adopted.text ?? [], next) },
                ])
              }}
            />
          </li>
        )}
        {entries.map((entry) => {
          const block = entry.block
          const text = block ? toPlainText(block.text ?? []) : ''
          const type = block ? block.type : (pendingRow?.type ?? 'paragraph')
          const checked = block
            ? block.props !== null && (block.props as { checked?: boolean }).checked === true
            : (pendingRow?.checked ?? false)
          return (
            <li key={entry.key} className="relative flex min-w-0 items-start gap-2">
              {block ? (
                <RowCursors
                  cursors={cursors.cursors.filter((c) => c.blockId === block.id)}
                  self={cursors.self}
                  rowWidthPx={refs.current[block.id]?.clientWidth ?? 320}
                  t={t}
                />
              ) : null}
              {type === 'to_do' ? (
                <input
                  type="checkbox"
                  checked={checked}
                  aria-label={t('blocks.editor.label')}
                  className="mt-2"
                  onChange={() => {
                    if (!block) return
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
                  }}
                />
              ) : type === 'bulleted_list_item' ? (
                <span aria-hidden className="mt-2 select-none">
                  •
                </span>
              ) : null}
              <textarea
                ref={(el) => {
                  if (block) refs.current[block.id] = el
                  else if (pendingRow) refs.current[pendingRow.key] = el
                }}
                aria-label={t('blocks.editor.blockLabel', { type })}
                rows={1}
                defaultValue={block ? text : (pendingRow?.text ?? '')}
                className={`min-w-0 flex-1 resize-none bg-transparent p-1 outline-none ${ROW_TEXT[type] ?? 'text-base'}`}
                onKeyDown={(event) => {
                  if (block) void onKeyDown(event, block)
                }}
                onInput={(event) => {
                  if (block) collab.localEdit(block.id, event.currentTarget.value)
                }}
                onSelect={(event) => {
                  if (block) reportCaret(block.id, event.currentTarget)
                }}
                onBlur={(event) => {
                  if (!block) return
                  const next = event.currentTarget.value
                  // A split already sent the text before the caret; do not send it twice.
                  if (next === text || next === heldText.current[block.id]) return
                  // The row's runs survive the edit; only the text that changed is new.
                  void save([
                    { kind: 'update', id: block.id, text: editRuns(block.text ?? [], next) },
                  ])
                }}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
