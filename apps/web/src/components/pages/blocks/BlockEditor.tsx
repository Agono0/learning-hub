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
import { ChevronRight, GripVertical, Redo2, Undo2 } from 'lucide-react'
import {
  BLOCK_MENU_ITEMS,
  CALLOUT_KINDS,
  newBlockId,
  detectBlockMenu,
  editRuns,
  filterBlockMenu,
  toPlainText,
  textToRuns,
  turnIntoOptions,
  turnIntoProps,
  type Block,
  type BlockMenuItem,
} from '@learning-hub/core/blocks/index'
import { codePointOffset, diffText, mapOffset, utf16Offset } from '@learning-hub/core/collab-merge'
import { OVERLAP_MS } from '@learning-hub/core/collaborative'
import { RowCursors } from '../../collab/RowCursors'
import { EditHintChip } from '../../collab/EditHint'
import { hintsByBlock } from '../../collab/edit-hints-view'
import { BlockCompositionGate } from '../../collab/composition-gate'
import { planRemoteText } from '../../collab/remote-text'
import { useCollabSession } from '../../collab/useCollabSession'
import { useLiveFlag } from '../../collab/useLiveFlag'
import { useRemoteCursors, type RemoteCursor } from '../../collab/useRemoteCursors'
import { copiedText, deleteDiacritic } from '@learning-hub/core/editor/index'
import { resolveDirection } from '@learning-hub/core/editor/direction'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { EditorMenuPopup } from '../editor/menus/EditorMenuPopup'
import { FlashcardBlock } from './FlashcardBlock'
import { CardEmbedBlock } from './CardEmbedBlock'
import { TableBlock } from './TableBlock'
import {
  deleteSelectionOps,
  depthOf,
  dropOps,
  dropPlace,
  duplicateOps,
  numberFor,
  rangeBetween,
  visibleBlocks,
} from './block-view'
import {
  emptyHistory,
  invertOps,
  recordStep,
  settleStep,
  takeStep,
  withInsertIds,
  type History,
} from './undo'
import { useStoredSettingHydrated } from '@/lib/settings-store'
import { readDirection } from '@/lib/use-direction'
import { useEditorPrefs } from '@/lib/editor-prefs-store'
import {
  liveAutoformat,
  liveInlineMark,
  liveSmartPunctuation,
} from '@learning-hub/core/blocks/autoformat-bridge'
import { readClipboard } from '@learning-hub/core/blocks/clipboard-bridge'
import {
  applyUrlChoice,
  pastedUrl,
  urlChoices,
  type UrlChoice,
} from '@learning-hub/core/blocks/paste'
import { autoformatFamilies, editorColumnStyle } from '@learning-hub/core/blocks/editor-prefs'
import { stripDirectionControls } from '@learning-hub/core/blocks/bidi'
import type { Autoformat } from '@learning-hub/core/blocks/autoformat'
import {
  copyRows,
  copyText,
  cutMoveOps,
  parseClipboardHtml,
  pasteAfter,
  pasteOps,
  readClipboardData,
  writeClipboardData,
  type PasteResult,
} from './block-clipboard'
import { PageLayoutControls } from './PageLayoutControls'
import { blocksEditorEnabled } from './flag'
import {
  hiddenProps,
  intentFor,
  liveBlocks,
  opsForIntent,
  previousSibling,
  siblingIndex,
} from './block-editing'
import { hiddenList } from '@learning-hub/core/blocks/hidden'
import { HiddenBlocksBar } from '../designer/HiddenBlocksBar'
import { useAppTranslator } from '@/lib/use-app-translator'
import { localizedFailureText } from '@/lib/localized-failure'
import { Skeleton } from '@/ui/Feedback'

const ROW_TEXT: Record<string, string> = {
  paragraph: 'text-base',
  heading: 'text-xl font-semibold',
  bulleted_list_item: 'text-base',
  numbered_list_item: 'text-base',
  to_do: 'text-base',
  toggle: 'text-base font-medium',
  quote: 'text-base italic',
  callout: 'text-base',
  code: 'font-mono text-sm',
}
const HEADING_TEXT: Record<number, string> = {
  1: 'text-3xl font-bold',
  2: 'text-2xl font-semibold',
  3: 'text-xl font-semibold',
}
/** Types with no words of their own: the row shows their own editor instead of a text box. */
const NON_TEXT = new Set(['divider', 'equation', 'image', 'table', 'flashcard'])
/** Types that Backspace at the start turns back into plain text before it merges. */
const FALLS_BACK = new Set([
  'heading',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'toggle',
  'quote',
  'callout',
])
const LIST_TYPES = new Set(['bulleted_list_item', 'numbered_list_item', 'to_do'])

/** `h1`..`h3` carry their level as a placeholder, so the digit follows the reader's numeral setting. */
function headingParams(id: string): { level: number } | undefined {
  return /^h\d$/.test(id) ? { level: Number(id.slice(1)) } : undefined
}

function asArea(el: HTMLElement | null | undefined): HTMLTextAreaElement | null {
  return el instanceof HTMLTextAreaElement ? el : null
}

function fit(el: HTMLTextAreaElement | null) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function propsOf(block: Block): Record<string, unknown> {
  return (block.props as Record<string, unknown> | null) ?? {}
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

/** A row nobody else is in. One shared array, so an empty row's cursor props keep one identity. */
const NO_CURSORS: readonly RemoteCursor[] = []

export function BlockEditor({
  pageId,
  workspaceId,
  revision = 0,
  readOnly = false,
  collabPaused = false,
}: {
  pageId: string
  workspaceId: string
  /** Bumped by the page workspace after a saved Markdown body rewrote the tree. */
  revision?: number
  /**
   * The caller may read this page and not write it (COL-010 rule 3). The rows render as text and the
   * field refuses typing, so a viewer cannot fill a row with words the save then refuses - and a
   * read-only client has no local edit to send, which is the state rule 3 describes.
   */
  readOnly?: boolean
  /**
   * Co-editing is off for this page right now even though the workspace switch is on (COL-010 rule 8):
   * a page whose history is being restored has its whole body replaced, so a live session would be
   * reconciling operations against a tree that is about to be swapped underneath it. The page shows
   * the reason; this only stops the session and the cursor channel from running.
   */
  collabPaused?: boolean
}) {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  /**
   * The row the local user last typed into, and when. It turns a hint on that row into the overlap
   * form for 5 s (COL-006 rule 5), and it is only ever read while a hint is already there.
   */
  const [typedRow, setTypedRow] = useState<{ blockId: string; at: number } | null>(null)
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
  const refs = useRef<Record<string, HTMLElement | null>>({})
  const blocksRef = useRef<Block[]>([])
  const [history, setHistory] = useState<History>(emptyHistory)
  const historyRef = useRef<History>(history)
  historyRef.current = history
  /** After an undo the rows take the tree's words even where the caret is. */
  const syncAll = useRef(false)
  /** The words each row's block had in the last tree, so the sync only follows real changes. */
  const treeText = useRef<Record<string, string>>({})
  const listRef = useRef<HTMLUListElement | null>(null)
  const [menu, setMenu] = useState<{ id: string; query: string; active: number } | null>(null)
  const [menuAnchor, setMenuAnchor] = useState({ left: 0, top: 0, bottom: 0 })
  const [handleMenu, setHandleMenu] = useState<string | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [anchorId, setAnchorId] = useState<string | null>(null)
  const [drag, setDrag] = useState<{
    id: string
    over: string | null
    place: 'before' | 'after'
  } | null>(null)
  const firstRow = useRef<HTMLTextAreaElement | null>(null)
  const rowSeq = useRef(0)
  /** Text a key press already put on the wire, so the row it came from does not send it again. */
  const heldText = useRef<Record<string, string>>({})
  const enabled = blocksEditorEnabled()
  // The editor's own chrome (the layout controls, the row hints, the menu) is words, so it waits for
  // the locale instead of painting in the registry default for one frame.
  const storedLocale = useStoredSettingHydrated<string>('language.locale')
  const locale = storedLocale.value
  const { t } = useAppTranslator(locale)
  const { prefs: editorPrefs } = useEditorPrefs(pageId)
  const families = useMemo(() => autoformatFamilies(editorPrefs), [editorPrefs])
  /** The row an IME composition is open in: no autoformat rule fires while it is. */
  const composingId = useRef<string | null>(null)
  /** Rows cut and waiting for their paste, with the payload the cut wrote, so only that paste moves them. */
  const [cut, setCut] = useState<{ ids: string[]; internal: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // A bare address pasted into an empty row waits here for one of the three choices. The last
  // choice made stays first for the rest of the session (spec 02.05, the paste choices).
  const [urlPaste, setUrlPaste] = useState<{
    blockId: string
    url: string
    el: HTMLTextAreaElement
    choices: UrlChoice[]
  } | null>(null)
  const lastUrlChoice = useRef<UrlChoice | null>(null)

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void revision
    let live = true
    fetchPageBlocks(pageId, workspaceId)
      .then((next) => {
        if (live) setBlocks(next)
      })
      .catch((e: unknown) => {
        if (live) setError(localizedFailureText('load', e, t('s4.el.failure.what.this'), t))
      })
      .finally(() => {
        if (live) setLoaded(true)
      })
    return () => {
      live = false
    }
    // t is stable per locale; re-running on it would refetch for a language change.
  }, [pageId, workspaceId, revision])

  blocksRef.current = blocks
  const live = useMemo(() => liveBlocks(blocks), [blocks])
  const shown = useMemo(() => visibleBlocks(live), [live])
  const numbers = useMemo(() => numberFor(live), [live])
  // A hidden block stays on the page and keeps its place; the rows simply do not draw it.
  const hidden = useMemo(() => hiddenList(live), [live])

  // Another page must not show this one's rows while its own tree is on the way.
  useEffect(() => {
    setBlocks([])
    setLoaded(false)
    setDraftBlockId(null)
    setPendingRow(null)
    setLocalKeys({})
    heldText.current = {}
    treeText.current = {}
    setHistory(emptyHistory())
    setSelected([])
    setMenu(null)
    setHandleMenu(null)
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
    // A table or card block holds its own focus in a cell inside it, so that counts too.
    if (el.contains(document.activeElement)) return
    el.focus()
    if (el instanceof HTMLTextAreaElement) el.setSelectionRange(el.value.length, el.value.length)
  }, [focusId, live])

  // The rows follow the tree after an answer the typing did not make (an undo, a turn-into): a row
  // the caret is not in takes the tree's words, and after an undo so does the one it is in.
  useEffect(() => {
    const force = syncAll.current
    syncAll.current = false
    for (const block of live) {
      const el = refs.current[block.id]
      if (!(el instanceof HTMLTextAreaElement) || NON_TEXT.has(block.type)) continue
      const text = toPlainText(block.text ?? [])
      const was = treeText.current[block.id]
      treeText.current[block.id] = text
      // Only a row the tree itself changed follows it; an answer about other rows leaves this one be.
      if (!force && was === text) continue
      if (el.value === text || heldText.current[block.id] !== undefined) continue
      if (document.activeElement === el && !force) continue
      el.value = text
      fit(el)
    }
  }, [live])

  /** One write: ids for inserts, the answer as the tree, and the step that undoes it on the stack. */
  const send = useCallback(
    async (rawOps: BlockOp[], record = true): Promise<Block[]> => {
      const ops = withInsertIds(rawOps)
      const step = record ? invertOps(blocksRef.current, ops) : []
      const next = await sendBlockOps(pageId, workspaceId, ops)
      setBlocks(next)
      if (record) setHistory((h) => recordStep(h, step))
      return next
    },
    [pageId, workspaceId],
  )

  const save = useCallback(
    async (ops: BlockOp[], focus?: string | null) => {
      if (!ops.length) return
      setBusy(true)
      setError(null)
      try {
        await send(ops)
        if (focus) setFocusId(focus)
      } catch (e: unknown) {
        setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
      } finally {
        setBusy(false)
      }
    },
    [send],
  )

  const runHistory = useCallback(
    async (direction: 'undo' | 'redo') => {
      const taken = takeStep(historyRef.current, direction)
      if (!taken || busy) return
      const reverse = invertOps(blocksRef.current, taken.step)
      setBusy(true)
      setError(null)
      try {
        syncAll.current = true
        await send(taken.step, false)
        setHistory(settleStep(taken.rest, direction, reverse))
      } catch (e: unknown) {
        syncAll.current = false
        setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
      } finally {
        setBusy(false)
      }
    },
    [busy, send],
  )

  const start = useCallback(
    async (text: string) => {
      setBusy(true)
      setError(null)
      try {
        const next = await send([
          { kind: 'insert', type: 'paragraph', index: 0, text: textToRuns(text) },
        ])
        const first = liveBlocks(next)[0]
        // Adopt the row in place rather than clearing it and focusing a new one: no remount, so the
        // caret does not jump and a keystroke that arrives after the response is not dropped.
        if (first) setDraftBlockId(first.id)
      } catch (e: unknown) {
        setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
      } finally {
        setBusy(false)
      }
    },
    [send],
  )

  /** Adding a kind appends one row of it, and only says so once the server answered with the tree. */
  const addKind = useCallback(
    async (type: string) => {
      if (busy) throw new Error(t('blocks.saving'))
      setBusy(true)
      setError(null)
      try {
        const next = await sendBlockOps(pageId, workspaceId, [
          { kind: 'insert', type, index: live.length, text: [] },
        ])
        setBlocks(next)
        const added = liveBlocks(next)[live.length]
        if (added) setFocusId(added.id)
      } catch (e: unknown) {
        setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
        throw e
      } finally {
        setBusy(false)
      }
    },
    [busy, live.length, pageId, workspaceId, t],
  )

  const onKeyDown = useCallback(
    async (event: React.KeyboardEvent<HTMLTextAreaElement>, block: Block) => {
      const el = event.currentTarget
      const value = el.value
      const previous = previousSibling(shown, block.id)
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
      const previousEl = previous ? asArea(refs.current[previous.id]) : null
      const previousValue = previousEl
        ? previousEl.value
        : previous
          ? toPlainText(previous.text ?? [])
          : ''
      const before = siblingIndex(shown, block.id)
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
        const next = await send(ops)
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
          const localEl = asArea(refs.current[key])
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
        setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
      } finally {
        setBusy(false)
      }
    },
    [blocks, busy, live, send],
  )

  const menuItems = useMemo(() => {
    if (menu === null) return []
    return filterBlockMenu(menu.query, BLOCK_MENU_ITEMS, (item) =>
      t(`editor.block.menu.${item.id}`, headingParams(item.id)),
    )
  }, [menu, locale])

  /** A block with no words of its own gets an empty paragraph after it when it is last, so the caret can go on. */
  const nextParagraphOps = (block: Block): BlockOp[] => {
    const siblings = live.filter((b) => (b.parentId ?? null) === (block.parentId ?? null))
    const last = siblings[siblings.length - 1]
    if (last && last.id !== block.id) return []
    return [
      {
        kind: 'insert',
        id: newBlockId(),
        parentId: block.parentId ?? null,
        index: siblings.length,
        type: 'paragraph',
      },
    ]
  }

  const pickMenuItem = (item: BlockMenuItem, block: Block) => {
    const el = refs.current[block.id]
    if (el instanceof HTMLTextAreaElement) {
      el.value = ''
      fit(el)
    }
    setMenu(null)
    const ops: BlockOp[] = [{ kind: 'update', id: block.id, text: textToRuns('') }]
    if (block.type !== item.type || item.type === 'heading') {
      ops.push({ kind: 'convert', id: block.id, type: item.type, props: item.props })
    }
    let focus: string | null = block.id
    if (NON_TEXT.has(item.type)) {
      for (const op of nextParagraphOps({ ...block, type: item.type })) {
        ops.push(op)
        if (op.kind === 'insert') focus = op.id ?? focus
      }
    }
    void save(ops, focus)
  }

  const applyFound = (block: Block, el: HTMLTextAreaElement, found: Autoformat): void => {
    el.value = found.text
    fit(el)
    const ops: BlockOp[] = [
      { kind: 'update', id: block.id, text: textToRuns(found.text) },
      { kind: 'convert', id: block.id, type: found.type, props: found.props },
    ]
    let focus: string | null = block.id
    if (found.followWithParagraph) {
      const parentId = block.parentId ?? null
      const index = live
        .filter((b) => (b.parentId ?? null) === parentId)
        .findIndex((b) => b.id === block.id)
      const id = newBlockId()
      ops.push({ kind: 'insert', id, parentId, index: index + 1, type: 'paragraph' })
      focus = id
    }
    void save(ops, focus)
  }

  /** Block rules fire on the completing character, inline marks on the closing delimiter. */
  const applyAutoformat = (block: Block, el: HTMLTextAreaElement): boolean => {
    if (busy || block.type === 'code') return false
    const composing = composingId.current === block.id
    const found = liveAutoformat({
      blockType: block.type,
      text: el.value,
      caret: el.selectionStart,
      composing,
      prefs: families,
    })
    if (found) {
      applyFound(block, el, found)
      return true
    }
    const inline = liveInlineMark({
      blockType: block.type,
      text: el.value,
      caret: el.selectionStart,
      runs: block.text ?? [],
      composing,
      prefs: families,
    })
    if (inline) {
      el.value = inline.text
      el.setSelectionRange(inline.caret, inline.caret)
      fit(el)
      void save([{ kind: 'update', id: block.id, text: inline.runs as { t: string }[] }], block.id)
      return true
    }
    const smart = liveSmartPunctuation({
      blockType: block.type,
      text: el.value,
      caret: el.selectionStart,
      composing,
      prefs: families,
    })
    if (smart) {
      el.value = smart.text
      el.setSelectionRange(smart.caret, smart.caret)
      return true
    }
    return false
  }

  const onInput = (event: React.FormEvent<HTMLTextAreaElement>, block: Block) => {
    const el = event.currentTarget
    fit(el)
    if (block.type !== 'code') {
      const trigger = detectBlockMenu(el.value, el.selectionStart)
      if (trigger) {
        const rect = el.getBoundingClientRect()
        setMenuAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom })
        setMenu((m) => ({
          id: block.id,
          query: trigger.query,
          active: m?.id === block.id ? Math.min(m.active, 0) : 0,
        }))
        return
      }
    }
    if (menu?.id === block.id) setMenu(null)
    applyAutoformat(block, el)
  }

  const moveSibling = (block: Block, delta: -1 | 1) => {
    const parentId = block.parentId ?? null
    const siblings = live.filter((b) => (b.parentId ?? null) === parentId)
    const at = siblings.findIndex((b) => b.id === block.id)
    const to = at + delta
    if (at < 0 || to < 0 || to >= siblings.length) return
    void save([{ kind: 'move', id: block.id, parentId, index: to }], block.id)
  }

  const clearSelection = () => {
    setSelected([])
    setAnchorId(null)
  }

  const selectOnly = (id: string) => {
    setSelected([id])
    setAnchorId(id)
    setMenu(null)
    setHandleMenu(null)
    window.setTimeout(() => listRef.current?.focus(), 0)
  }

  const onRowKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>, block: Block) => {
    const el = event.currentTarget
    const mod = event.metaKey || event.ctrlKey
    // COL-1214: Backspace or Delete on an Arabic diacritic removes the mark and keeps its letter.
    if (
      !readOnly &&
      !mod &&
      !event.nativeEvent.isComposing &&
      (event.key === 'Backspace' || event.key === 'Delete')
    ) {
      const edit = deleteDiacritic(el.value, el.selectionStart, el.selectionEnd, event.key)
      if (edit) {
        event.preventDefault()
        el.value = edit.value
        el.setSelectionRange(edit.caret, edit.caret)
        el.dispatchEvent(new Event('input', { bubbles: true }))
        return
      }
    }
    if (menu !== null && menu.id === block.id) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const count = Math.max(1, menuItems.length)
        const step = event.key === 'ArrowDown' ? 1 : -1
        setMenu({ ...menu, active: (menu.active + step + count) % count })
        return
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        const item = menuItems[menu.active]
        if (item) {
          event.preventDefault()
          pickMenuItem(item, block)
          return
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenu(null)
        return
      }
    }
    if (
      mod &&
      !event.altKey &&
      (event.key.toLowerCase() === 'z' || event.key.toLowerCase() === 'y')
    ) {
      const dirty = el.value !== toPlainText(block.text ?? [])
      const redo = event.key.toLowerCase() === 'y' || event.shiftKey
      const stack = redo ? historyRef.current.redo : historyRef.current.undo
      // Words typed since the row was last saved belong to the text box's own undo.
      if (dirty || stack.length === 0) return
      event.preventDefault()
      void runHistory(redo ? 'redo' : 'undo')
      return
    }
    if (event.altKey && !mod && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      moveSibling(block, event.key === 'ArrowUp' ? -1 : 1)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      el.blur()
      selectOnly(block.id)
      return
    }
    if (block.type === 'code' && event.key === 'Enter' && !mod) return
    if (event.key === 'Enter' && !mod && !event.shiftKey && !busy) {
      // A code fence is the one rule that waits for Enter, so a language can be typed after it.
      const fence = liveAutoformat({
        blockType: block.type,
        text: el.value,
        caret: el.selectionStart,
        enter: true,
        composing: composingId.current === block.id,
        prefs: families,
      })
      if (fence) {
        event.preventDefault()
        applyFound(block, el, fence)
        return
      }
    }
    if (
      (event.key === 'ArrowUp' && el.value.slice(0, el.selectionStart).includes('\n')) ||
      (event.key === 'ArrowDown' && el.value.slice(el.selectionEnd).includes('\n'))
    )
      return
    if (
      event.key === 'Enter' &&
      !mod &&
      !event.shiftKey &&
      el.value === '' &&
      LIST_TYPES.has(block.type)
    ) {
      event.preventDefault()
      void save([{ kind: 'convert', id: block.id, type: 'paragraph', props: {} }], block.id)
      return
    }
    if (
      event.key === 'Backspace' &&
      el.selectionStart === 0 &&
      el.selectionEnd === 0 &&
      FALLS_BACK.has(block.type)
    ) {
      event.preventDefault()
      void save(
        [
          { kind: 'update', id: block.id, text: editRuns(block.text ?? [], el.value) },
          { kind: 'convert', id: block.id, type: 'paragraph', props: {} },
        ],
        block.id,
      )
      return
    }
    void onKeyDown(event, block)
  }

  /** What a paste answered: a refusal says how many rows it would have added, a batch is saved whole. */
  const finishPaste = (result: PasteResult, read: { newer: boolean; dropped: number }) => {
    if (result.kind === 'refuse') {
      setError(t('editor.paste.refused', { count: result.wouldAdd, limit: result.limit }))
      return
    }
    if (result.kind !== 'ops') return
    setNotice(
      read.newer || read.dropped > 0 ? t('editor.paste.newer', { count: read.dropped }) : null,
    )
    void save(result.ops, result.focus)
  }

  const onRowCopy = (event: React.ClipboardEvent<HTMLTextAreaElement>, cutting: boolean) => {
    const el = event.currentTarget
    if (el.selectionStart === el.selectionEnd) return
    // A part of a row's text writes the text formats only, never a block payload.
    event.preventDefault()
    writeClipboardData(
      event.clipboardData,
      copyText(copiedText(el.value, el.selectionStart, el.selectionEnd)),
    )
    if (cutting && !readOnly) {
      el.setRangeText('', el.selectionStart, el.selectionEnd, 'end')
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }

  /** Carries out the choice made for a pasted address, or the plain text when it is dismissed. */
  const finishUrlPaste = (choice: UrlChoice) => {
    const pending = urlPaste
    setUrlPaste(null)
    if (pending === null) return
    lastUrlChoice.current = choice
    const applied = applyUrlChoice(choice, pending.url)
    if (applied.kind === 'links') {
      void save(
        [{ kind: 'convert', id: pending.blockId, type: 'links', props: applied.props }],
        pending.blockId,
      )
      return
    }
    const el = pending.el
    el.setRangeText(applied.text, el.selectionStart, el.selectionEnd, 'end')
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.focus()
  }

  const onRowPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>, block: Block) => {
    // A code block always takes the text as it is.
    if (readOnly || busy || block.type === 'code') return
    const clip = readClipboardData(event.clipboardData)
    const address = clip.internal ? null : pastedUrl(clip.plain)
    const offered =
      address === null ? null : urlChoices({ blockText: event.currentTarget.value, url: address })
    if (address !== null && offered !== null) {
      event.preventDefault()
      const last = lastUrlChoice.current
      const choices = last === null ? offered : [last, ...offered.filter((c) => c !== last)]
      setUrlPaste({ blockId: block.id, url: address, el: event.currentTarget, choices })
      return
    }
    const read = readClipboard(clip, parseClipboardHtml(clip.html ?? ''))
    if (read === null) return
    const el = event.currentTarget
    event.preventDefault()
    if (cut !== null && clip.internal !== undefined && clip.internal === cut.internal) {
      // The first paste of cut rows moves them and clears the marks.
      const ops = cutMoveOps(live, cut.ids, block, 'after')
      setCut(null)
      void save(ops, block.id)
      return
    }
    const result = pasteOps({
      live,
      target: block,
      value: el.value,
      selStart: el.selectionStart,
      selEnd: el.selectionEnd,
      read,
      pageCount: blocks.length,
    })
    if (result.kind === 'inline') {
      const text = read.format === 'plain' ? stripDirectionControls(clip.plain ?? '') : result.text
      el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end')
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    finishPaste(result, read)
  }

  /** Rows selected as rows (the list has focus): copy, cut and paste work on whole rows. */
  const onListCopy = (event: React.ClipboardEvent<HTMLUListElement>, cutting: boolean) => {
    if (event.target !== event.currentTarget || selected.length === 0) return
    event.preventDefault()
    const write = copyRows(live, selected)
    writeClipboardData(event.clipboardData, write)
    if (cutting && !readOnly) setCut({ ids: [...selected], internal: write.internal ?? '' })
  }

  const onListPaste = (event: React.ClipboardEvent<HTMLUListElement>) => {
    if (event.target !== event.currentTarget || selected.length === 0 || readOnly || busy) return
    const clip = readClipboardData(event.clipboardData)
    const read = readClipboard(clip, parseClipboardHtml(clip.html ?? ''))
    if (read === null) return
    event.preventDefault()
    const last = live.find((b) => b.id === selected[selected.length - 1])
    if (!last) return
    if (cut !== null && clip.internal !== undefined && clip.internal === cut.internal) {
      const ops = cutMoveOps(live, cut.ids, last, 'after')
      setCut(null)
      clearSelection()
      void save(ops, last.id)
      return
    }
    clearSelection()
    finishPaste(pasteAfter({ live, after: last, read, pageCount: blocks.length }), read)
  }

  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.target !== event.currentTarget || selected.length === 0) return
    const ids = shown.map((b) => b.id)
    const first = selected[0]!
    const last = selected[selected.length - 1]!
    const head = selected.length === 1 || anchorId === first ? last : first
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const at = ids.indexOf(head)
      const to =
        ids[Math.max(0, Math.min(ids.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))]
      if (!to) return
      if (event.shiftKey && anchorId) setSelected(rangeBetween(shown, anchorId, to))
      else {
        setSelected([to])
        setAnchorId(to)
      }
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      const ops = deleteSelectionOps(live, selected)
      clearSelection()
      void save(ops)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = selected[0]
      clearSelection()
      if (target) setFocusId(target)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      clearSelection()
    } else if (
      (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === 'd' &&
      selected.length === 1
    ) {
      event.preventDefault()
      void save(duplicateOps(live, first))
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      void runHistory(event.shiftKey ? 'redo' : 'undo')
    }
  }

  const adopted = live[0] !== undefined && live[0].id === draftBlockId ? live[0] : null
  const adoptedText = adopted ? toPlainText(adopted.text ?? []) : ''
  const entries: { key: string; block: Block | null }[] = []
  for (const block of shown) {
    if (adopted === null || block.id !== adopted.id) {
      entries.push({ key: localKeys[block.id] ?? block.id, block })
    }
    if (pendingRow !== null && pendingRow.afterId === block.id) {
      entries.push({ key: pendingRow.key, block: null })
    }
  }

  const dir: 'ltr' | 'rtl' = readDirection()
  const iconButton =
    'inline-flex h-7 w-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:text-neutral-400 dark:hover:bg-neutral-800'

  const liveFlag = useLiveFlag(workspaceId, enabled)
  /** Pending merges from someone else's edit, one timer per row. */
  const persistTimers = useRef<Record<string, number>>({})

  /**
   * A row's merged text changed because someone else typed. The field takes it and the caret keeps
   * its place in the text; the merged text is then saved like any edit, so the saved page follows.
   * Rows that are not on the screen are left to the next load.
   */
  const onRemoteText = useCallback(
    ({ blockId, text }: { blockId: string; text: string }) => {
      const block = blocksRef.current.find((b) => b.id === blockId)
      // A row ref can be a divider's focusable div, which has no text field at all: narrow before
      // touching value or selection, or a remote op on a divider row throws on setSelectionRange.
      const el = asArea(refs.current[blockId])
      const plan = planRemoteText({
        hasField: Boolean(el),
        fieldValue: el?.value ?? null,
        currentText: block ? toPlainText(block.text ?? []) : '',
        mergedText: text,
      })
      if (plan.persistText === null) return
      if (el && plan.fieldWrite !== null) {
        const change = diffText(el.value, plan.fieldWrite)
        const focused = document.activeElement === el
        const start = codePointOffset(el.value, el.selectionStart)
        const end = codePointOffset(el.value, el.selectionEnd)
        el.value = plan.fieldWrite
        if (focused && change) {
          el.setSelectionRange(
            utf16Offset(plan.fieldWrite, mapOffset(start, change)),
            utf16Offset(plan.fieldWrite, mapOffset(end, change)),
          )
        }
      }
      // A row with no field on screen has no debounce to wait on and nothing to read back later:
      // its merged text is persisted now, or the op is lost (COL-010).
      if (!el) {
        if (!block) return
        heldText.current[blockId] = plan.persistText
        void save([
          { kind: 'update', id: blockId, text: editRuns(block.text ?? [], plan.persistText) },
        ])
        return
      }
      window.clearTimeout(persistTimers.current[blockId])
      persistTimers.current[blockId] = window.setTimeout(() => {
        const current = blocksRef.current.find((b) => b.id === blockId)
        const field = asArea(refs.current[blockId])
        if (!current || !field || field.value === toPlainText(current.text ?? [])) return
        heldText.current[blockId] = field.value
        void save([
          { kind: 'update', id: blockId, text: editRuns(current.text ?? [], field.value) },
        ])
      }, 800)
    },
    [save],
  )
  /**
   * Remote text waits while the local user is mid-composition in that row (COL-006 rule 6): writing
   * into the field under an active IME composition cancels the composition and loses their input.
   */
  const compositionGate = useRef(new BlockCompositionGate<{ blockId: string; text: string }>())
  const receiveRemoteText = useCallback(
    (change: { blockId: string; text: string }) => {
      for (const ready of compositionGate.current.push(change.blockId, change)) onRemoteText(ready)
    },
    [onRemoteText],
  )
  const collab = useCollabSession({
    workspaceId,
    pageId,
    enabled: enabled && liveFlag.live && loaded && !collabPaused,
    onRemoteText: receiveRemoteText,
  })
  const cursors = useRemoteCursors({
    workspaceId,
    pageId,
    enabled: enabled && liveFlag.live && loaded && !collabPaused,
  })
  // One pass over the cursor list per cursor message, not one per row per render. Each row used to
  // filter the whole list itself, so a page of N rows made N passes over every cursor on every
  // keystroke, selection and scroll - and the array it built was new on each pass, so nothing
  // downstream could hold on to it.
  const cursorsByBlock = useMemo(() => {
    const byBlock = new Map<string, RemoteCursor[]>()
    for (const cursor of cursors.cursors) {
      const at = byBlock.get(cursor.blockId)
      if (at) at.push(cursor)
      else byBlock.set(cursor.blockId, [cursor])
    }
    return byBlock
  }, [cursors.cursors])
  // Who else is in a row right now, as the soft hint COL-006 asks for. Advisory: it never blocks a
  // keystroke and it is empty unless live editing is on and someone else is in the row.
  const hints = hintsByBlock(cursors.cursors, {
    selfUserId: cursors.self,
    now: Date.now(),
    visibleBlockIds: new Set(live.map((b) => b.id)),
    typedBlockId: typedRow?.blockId,
    typedAt: typedRow?.at,
  })
  useEffect(() => {
    if (!typedRow) return
    const timer = window.setTimeout(() => setTypedRow(null), OVERLAP_MS)
    return () => window.clearTimeout(timer)
  }, [typedRow])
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

  // Every hook above runs on every render. The build switch is read once at the top and gates the
  // live session and its flag read, so turning the editor off changes what they do, never how many
  // hooks the component calls.
  if (!enabled)
    return (
      <p role="status" className="text-sm text-tertiary">
        {t('blocks.off')}
      </p>
    )

  const renderRow = (entry: { key: string; block: Block | null }) => {
    const block = entry.block
    const text = block ? toPlainText(block.text ?? []) : ''
    const type = block ? block.type : (pendingRow?.type ?? 'paragraph')
    const props = block ? propsOf(block) : {}
    const checked = block ? props.checked === true : (pendingRow?.checked ?? false)
    const depth = block ? depthOf(live, block.id) : 0
    const isSelected = block !== null && selected.includes(block.id)
    const dropLine =
      block !== null && drag !== null && drag.over === block.id && drag.id !== block.id
        ? drag.place
        : null
    const hasChildren = block !== null && live.some((b) => (b.parentId ?? null) === block.id)
    const register = (el: HTMLElement | null) => {
      if (block) refs.current[block.id] = el
    }

    let body: React.ReactNode
    if (block && type === 'divider') {
      body = (
        <div
          ref={register}
          tabIndex={0}
          role="separator"
          aria-label={t('editor.block.divider.label')}
          className="flex-1 py-3 outline-none focus:ring-2 focus:ring-indigo-400"
          onKeyDown={(event) => {
            if (event.key === 'Backspace' || event.key === 'Delete') {
              event.preventDefault()
              void save([{ kind: 'delete', id: block.id }])
            } else if (event.key === 'Escape') selectOnly(block.id)
          }}
        >
          <hr className="border-neutral-300 dark:border-(--hub-border)" />
        </div>
      )
    } else if (block && type === 'table') {
      body = (
        <TableBlock
          props={block.props}
          t={t}
          registerFocus={register}
          onChange={(next) => void save([{ kind: 'update', id: block.id, props: next }])}
        />
      )
    } else if (block && type === 'flashcard') {
      body = (
        <FlashcardBlock
          props={block.props}
          t={t}
          registerFocus={register}
          onChange={(cards) => void save([{ kind: 'update', id: block.id, props: { cards } }])}
        />
      )
    } else if (block && type === 'card_embed') {
      body = (
        <CardEmbedBlock
          workspaceId={workspaceId}
          props={block.props}
          onChange={(next) => void save([{ kind: 'update', id: block.id, props: next }])}
        />
      )
    } else if (block && type === 'equation') {
      body = (
        <textarea
          ref={(el) => {
            register(el)
            fit(el)
          }}
          dir="ltr"
          rows={1}
          spellCheck={false}
          aria-label={t('editor.block.equation.label')}
          defaultValue={typeof props.tex === 'string' ? props.tex : ''}
          className="min-w-0 flex-1 resize-none rounded bg-neutral-100 p-2 font-mono text-sm outline-none dark:bg-neutral-800/60"
          onInput={(event) => fit(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.currentTarget.blur()
              selectOnly(block.id)
            }
          }}
          onBlur={(event) => {
            if (event.currentTarget.value === (props.tex ?? '')) return
            void save([{ kind: 'update', id: block.id, props: { tex: event.currentTarget.value } }])
          }}
        />
      )
    } else if (block && type === 'image') {
      const src = typeof props.src === 'string' ? props.src : ''
      const safe = /^(https?:|data:image\/)/i.test(src)
      body = (
        <div ref={register} tabIndex={-1} className="min-w-0 flex-1 space-y-1.5">
          <input
            dir="ltr"
            defaultValue={src}
            placeholder={t('editor.block.image.empty')}
            aria-label={t('editor.block.image.src')}
            className="w-full rounded border border-neutral-200 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
            onBlur={(event) => {
              if (event.currentTarget.value === src) return
              void save([
                { kind: 'update', id: block.id, props: { src: event.currentTarget.value } },
              ])
            }}
          />
          <input
            dir="auto"
            defaultValue={typeof props.alt === 'string' ? props.alt : ''}
            placeholder={t('editor.block.image.alt')}
            aria-label={t('editor.block.image.alt')}
            className="w-full rounded border border-neutral-200 bg-transparent px-2 py-1 text-sm dark:border-(--hub-border)"
            onBlur={(event) => {
              if (event.currentTarget.value === (props.alt ?? '')) return
              void save([
                { kind: 'update', id: block.id, props: { alt: event.currentTarget.value } },
              ])
            }}
          />
          {safe ? (
            <img
              src={src}
              alt={typeof props.alt === 'string' ? props.alt : ''}
              className="max-h-72 max-w-full rounded"
            />
          ) : null}
        </div>
      )
    } else {
      const level = typeof props.level === 'number' ? props.level : 1
      const textClass =
        type === 'heading'
          ? (HEADING_TEXT[level] ?? ROW_TEXT.heading)
          : (ROW_TEXT[type] ?? 'text-base')
      /**
       * The row's own direction. A marker, a tick or a code block has to sit on the edge the words
       * start from, not on the page's edge: on an Arabic page an English bullet would otherwise
       * draw its dot at the far right of a 640px row with its text at the far left. Code is LTR
       * whatever the page is, because a right-aligned `const` line is unreadable.
       */
      const rowDir = type === 'code' ? 'ltr' : resolveDirection(block?.dir ?? 'auto', text, 'ltr')
      const area = (
        <textarea
          ref={(el) => {
            if (block) refs.current[block.id] = el
            else if (pendingRow) refs.current[pendingRow.key] = el
            fit(el)
          }}
          aria-label={t('blocks.editor.blockLabel', { type })}
          aria-controls={menu !== null && block && menu.id === block.id ? 'block-menu' : undefined}
          onCompositionStart={() => {
            if (block) {
              composingId.current = block.id
              compositionGate.current.begin(block.id)
            }
          }}
          onCompositionEnd={() => {
            if (!block) return
            composingId.current = null
            for (const held of compositionGate.current.end(block.id)) onRemoteText(held)
          }}
          rows={1}
          readOnly={readOnly}
          dir={rowDir}
          wrap={type === 'code' && props.wrap !== true ? 'off' : 'soft'}
          spellCheck={type !== 'code' && editorPrefs.spellcheck}
          onCopy={(event) => onRowCopy(event, false)}
          onCut={(event) => onRowCopy(event, true)}
          onPaste={(event) => {
            if (block) onRowPaste(event, block)
          }}
          defaultValue={block ? text : (pendingRow?.text ?? '')}
          className={`min-w-0 flex-1 resize-none bg-transparent p-1 outline-none ${textClass} ${type === 'callout' ? 'min-w-56' : ''}`}
          onInput={(event) => {
            if (block) {
              onInput(event, block)
              collab.localEdit(block.id, event.currentTarget.value)
              setTypedRow({ blockId: block.id, at: Date.now() })
            } else fit(event.currentTarget)
          }}
          onSelect={(event) => {
            if (block) reportCaret(block.id, event.currentTarget)
          }}
          onKeyDown={(event) => {
            if (block) onRowKeyDown(event, block)
          }}
          onBlur={(event) => {
            if (!block) return
            if (menu?.id === block.id) setMenu(null)
            const next = event.currentTarget.value
            // A split already sent the text before the caret; do not send it twice.
            if (next === text || next === heldText.current[block.id]) return
            // The row's runs survive the edit; only the text that changed is new.
            void save([{ kind: 'update', id: block.id, text: editRuns(block.text ?? [], next) }])
          }}
        />
      )
      const kind = typeof props.kind === 'string' ? props.kind : 'note'
      body = (
        <div
          dir={rowDir}
          className={`flex min-w-0 flex-1 items-start gap-2 ${type === 'callout' ? 'flex-wrap' : ''} ${
            type === 'quote' ? 'border-s-4 border-neutral-300 ps-3 dark:border-(--hub-border)' : ''
          } ${
            type === 'callout'
              ? 'rounded-lg border border-neutral-300 bg-neutral-50/70 p-2 dark:border-(--hub-border) dark:bg-neutral-800/40'
              : ''
          } ${type === 'code' ? 'overflow-x-auto rounded bg-neutral-100 p-2 dark:bg-neutral-800/60' : ''}`}
        >
          {type === 'to_do' ? (
            <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={checked}
                aria-label={t('blocks.editor.label')}
                className="mt-2"
                onChange={() => {
                  if (!block) return
                  void save([
                    { kind: 'update', id: block.id, props: { ...props, checked: !checked } },
                  ])
                }}
              />
            </label>
          ) : type === 'bulleted_list_item' ? (
            <span aria-hidden className="mt-2 select-none">
              •
            </span>
          ) : type === 'numbered_list_item' ? (
            <span aria-hidden className="mt-1 min-w-5 select-none text-end tabular-nums">
              {block ? (numbers.get(block.id) ?? 1) : ''}.
            </span>
          ) : type === 'toggle' ? (
            <button
              type="button"
              aria-expanded={props.open === true}
              aria-label={
                props.open === true ? t('editor.block.toggle.open') : t('editor.block.toggle.close')
              }
              className={`${iconButton} mt-0.5 h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-6`}
              onClick={() => {
                if (!block) return
                void save([{ kind: 'update', id: block.id, props: { open: props.open !== true } }])
              }}
            >
              <ChevronRight
                size={14}
                aria-hidden
                className={`transition-transform rtl:-scale-x-100 ${props.open === true ? 'rotate-90 rtl:rotate-90' : ''}`}
              />
            </button>
          ) : type === 'callout' ? (
            <select
              value={kind}
              aria-label={t('editor.block.callout.kind')}
              className="mt-1 rounded border border-neutral-200 bg-transparent px-1 py-0.5 text-xs dark:border-(--hub-border)"
              onChange={(event) => {
                if (!block) return
                void save([{ kind: 'update', id: block.id, props: { kind: event.target.value } }])
              }}
            >
              {CALLOUT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`editor.block.callout.${k}`)}
                </option>
              ))}
            </select>
          ) : null}
          {area}
          {type === 'code' && block ? (
            <input
              dir="ltr"
              defaultValue={typeof props.language === 'string' ? props.language : ''}
              placeholder={t('editor.block.code.language')}
              aria-label={t('editor.block.code.language')}
              className="w-24 shrink-0 rounded border border-neutral-200 bg-transparent px-1 py-0.5 text-xs dark:border-(--hub-border)"
              onBlur={(event) => {
                if (event.currentTarget.value === (props.language ?? '')) return
                void save([
                  { kind: 'update', id: block.id, props: { language: event.currentTarget.value } },
                ])
              }}
            />
          ) : null}
        </div>
      )
    }

    const options = block ? turnIntoOptions({ type, props }, { hasChildren }) : []
    return (
      <li
        key={entry.key}
        data-block-type={type}
        aria-selected={block ? isSelected : undefined}
        style={{ paddingInlineStart: depth * 24 }}
        className={`group relative flex min-w-0 items-start gap-1 rounded ${
          isSelected ? 'bg-indigo-100/70 dark:bg-indigo-500/20' : ''
        } ${block !== null && cut?.ids.includes(block.id) ? 'opacity-50' : ''} ${dropLine === 'before' ? 'shadow-[0_-2px_0_0_var(--color-indigo-500,#6366f1)]' : ''} ${
          dropLine === 'after' ? 'shadow-[0_2px_0_0_var(--color-indigo-500,#6366f1)]' : ''
        }`}
        onDragOver={(event) => {
          if (!drag || !block) return
          event.preventDefault()
          const rect = event.currentTarget.getBoundingClientRect()
          const place = dropPlace(event.clientY - rect.top, rect.height)
          if (drag.over !== block.id || drag.place !== place)
            setDrag({ ...drag, over: block.id, place })
        }}
        onDrop={(event) => {
          if (!drag || !block) return
          event.preventDefault()
          const ops = dropOps(live, drag.id, block.id, drag.place)
          setDrag(null)
          void save(ops, drag.id)
        }}
      >
        {block ? (
          <RowCursors
            cursors={cursorsByBlock.get(block.id) ?? NO_CURSORS}
            self={cursors.self}
            rowWidthPx={refs.current[block.id]?.clientWidth ?? 320}
            text={text}
            nowMs={Date.now()}
            t={t}
          />
        ) : null}
        {block ? (
          // COL-006 rule 8: the chip while the block is open, the margin dot once it is collapsed.
          <EditHintChip
            hint={hints.get(block.id) ?? null}
            collapsed={type === 'toggle' && props.open !== true}
            t={t}
          />
        ) : null}
        {block ? (
          <div className="relative shrink-0">
            <button
              type="button"
              draggable
              aria-label={t('editor.block.handle')}
              aria-haspopup="menu"
              aria-expanded={handleMenu === block.id}
              title={t('editor.block.drag')}
              className={`${iconButton} cursor-grab opacity-0 focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100`}
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', block.id)
                event.dataTransfer.effectAllowed = 'move'
                setHandleMenu(null)
                setDrag({ id: block.id, over: null, place: 'after' })
              }}
              onDragEnd={() => setDrag(null)}
              onClick={(event) => {
                if (event.shiftKey && anchorId) {
                  setSelected(rangeBetween(shown, anchorId, block.id))
                  return
                }
                setHandleMenu((open) => (open === block.id ? null : block.id))
              }}
            >
              <GripVertical size={14} aria-hidden />
            </button>
            {handleMenu === block.id ? (
              <div
                role="menu"
                aria-label={t('editor.block.handle')}
                className="absolute start-0 top-8 z-40 w-48 rounded-lg border border-neutral-200 bg-white p-1 text-sm shadow-lg dark:border-(--hub-border) dark:bg-neutral-900"
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setHandleMenu(null)
                }}
              >
                {options.length > 0 ? (
                  <>
                    <p className="px-2 py-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t('editor.block.turnInto')}
                    </p>
                    {options.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitem"
                        className="block w-full rounded-md px-2 py-1.5 text-start hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        onClick={() => {
                          setHandleMenu(null)
                          const live1 = refs.current[block.id]
                          const words =
                            live1 instanceof HTMLTextAreaElement
                              ? editRuns(block.text ?? [], live1.value)
                              : block.text
                          void save(
                            [
                              { kind: 'update', id: block.id, text: words as { t: string }[] },
                              {
                                kind: 'convert',
                                id: block.id,
                                type: option.type,
                                props: turnIntoProps({ type, props }, option),
                              },
                            ],
                            block.id,
                          )
                        }}
                      >
                        {t(`editor.block.turn.${option.id}`, headingParams(option.id))}
                      </button>
                    ))}
                    <hr className="my-1 border-neutral-200 dark:border-(--hub-border)" />
                  </>
                ) : null}
                <p className="px-2 py-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {t('editor.block.direction')}
                </p>
                {(['auto', 'ltr', 'rtl'] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    role="menuitemradio"
                    aria-checked={(block.dir ?? 'auto') === choice}
                    className="block w-full rounded-md px-2 py-1.5 text-start hover:bg-neutral-100 aria-checked:font-medium dark:hover:bg-neutral-800"
                    onClick={() => {
                      setHandleMenu(null)
                      if ((block.dir ?? 'auto') !== choice)
                        void save([{ kind: 'update', id: block.id, dir: choice }], block.id)
                    }}
                  >
                    {t(`editor.block.direction.${choice}`)}
                  </button>
                ))}
                <hr className="my-1 border-neutral-200 dark:border-(--hub-border)" />
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full rounded-md px-2 py-1.5 text-start hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  onClick={() => {
                    setHandleMenu(null)
                    void save(duplicateOps(live, block.id))
                  }}
                >
                  {t('editor.block.duplicate')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full rounded-md px-2 py-1.5 text-start text-rose-600 hover:bg-neutral-100 dark:text-danger-text dark:hover:bg-neutral-800"
                  onClick={() => {
                    setHandleMenu(null)
                    void save([{ kind: 'delete', id: block.id }])
                  }}
                >
                  {t('editor.block.delete')}
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <span className="w-7 shrink-0" />
        )}
        {body}
      </li>
    )
  }

  // One frame with no language to write the chrome in. A skeleton here is honest; English that
  // becomes Arabic a frame later is not.
  if (!storedLocale.ready)
    return (
      <section aria-busy data-testid="blocks-editor-skeleton" className="min-w-0 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-1/2" />
      </section>
    )
  return (
    <section
      aria-label={t('blocks.section')}
      aria-busy={busy}
      style={editorColumnStyle(editorPrefs)}
      className="min-w-0 space-y-1"
    >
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
      {urlPaste !== null && (
        <div
          role="group"
          aria-label={t('s6am.urlPaste.label')}
          className="flex flex-wrap items-center gap-2 text-xs"
          onKeyDown={(event) => {
            if (event.key === 'Escape') finishUrlPaste('plain')
          }}
        >
          <span>{t('s6am.urlPaste.label')}</span>
          {urlPaste.choices.map((choice, index) => (
            <button
              key={choice}
              type="button"
              autoFocus={index === 0}
              className="rounded border border-neutral-300 px-2 py-1 dark:border-neutral-700"
              onClick={() => finishUrlPaste(choice)}
            >
              {t(`s6am.urlPaste.${choice}`)}
            </button>
          ))}
        </div>
      )}
      {notice !== null ? (
        <span role="status" className="block text-xs opacity-70">
          {notice}
        </span>
      ) : null}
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
      {loaded && !readOnly ? <PageLayoutControls pageId={pageId} locale={locale} /> : null}
      {loaded && (history.undo.length > 0 || history.redo.length > 0) ? (
        <div className="flex justify-end gap-1">
          <button
            type="button"
            className={iconButton}
            aria-label={t('editor.block.undo')}
            title={t('editor.block.undo')}
            disabled={history.undo.length === 0 || busy}
            onClick={() => void runHistory('undo')}
          >
            <Undo2 size={14} aria-hidden className="rtl:-scale-x-100" />
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label={t('editor.block.redo')}
            title={t('editor.block.redo')}
            disabled={history.redo.length === 0 || busy}
            onClick={() => void runHistory('redo')}
          >
            <Redo2 size={14} aria-hidden className="rtl:-scale-x-100" />
          </button>
        </div>
      ) : null}
      {selected.length > 1 ? (
        <span role="status" className="block text-xs opacity-70">
          {t('editor.block.selected', { count: selected.length })}
        </span>
      ) : null}
      {hidden !== null && (
        <HiddenBlocksBar
          blocks={live}
          locale={locale}
          onShow={(blockId) => {
            const target = live.find((item) => item.id === blockId)
            if (!target) return
            void save([{ kind: 'update', id: target.id, props: hiddenProps(target.props, false) }])
          }}
        />
      )}
      <ul
        ref={listRef}
        tabIndex={selected.length > 0 ? 0 : -1}
        className="min-w-0 space-y-1 outline-none"
        onKeyDown={onListKeyDown}
        onCopy={(event) => onListCopy(event, false)}
        onCut={(event) => onListCopy(event, true)}
        onPaste={onListPaste}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clearSelection()
        }}
      >
        {loaded && (adopted !== null || live.length === 0) && (
          <li className="flex min-w-0 items-start gap-2">
            <textarea
              ref={(el) => {
                firstRow.current = el
                if (adopted) refs.current[adopted.id] = el
              }}
              aria-label={t('editor.block.paragraph.aria')}
              rows={1}
              defaultValue={adoptedText}
              placeholder={adopted ? undefined : t('blocks.start')}
              className="min-w-0 flex-1 resize-none bg-transparent p-1 text-base outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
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
                void save([
                  { kind: 'update', id: adopted.id, text: editRuns(adopted.text ?? [], next) },
                ])
              }}
            />
          </li>
        )}
        {entries.map(renderRow)}
      </ul>
      {menu !== null ? (
        <EditorMenuPopup
          listId="block-menu"
          title={t('editor.block.menu.title')}
          rows={menuItems.map((item) => ({
            id: item.id,
            label: t(`editor.block.menu.${item.id}`, headingParams(item.id)),
          }))}
          activeIndex={menu.active}
          anchor={menuAnchor}
          dir={dir}
          status={menuItems.length === 0 ? t('editor.block.menu.empty') : undefined}
          onPick={(index) => {
            const item = menuItems[index]
            const block = live.find((b) => b.id === menu.id)
            if (item && block) pickMenuItem(item, block)
          }}
          onHover={(index) => setMenu((m) => (m ? { ...m, active: index } : m))}
        />
      ) : null}
    </section>
  )
}
