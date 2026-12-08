'use client'

/**
 * The page designer (DSG-11700, DSG-13900..13904, DSG-14000..14002, DSG-14100..14101,
 * DSG-15100..15104, DSG-15400..15402, DSG-15500..15504).
 *
 * One page, drawn from its block tree and edited in place. The page's chrome - cover, accent,
 * width, the page menu - sits above the blocks; the blocks themselves draw through the designer
 * components in this directory, one per kind, and every press goes to the block API as an
 * operation. The rules live in `core/blocks/designer-page`, so this file only turns presses into
 * calls and draws the answer.
 *
 * What a person can do here that they cannot do in the plain block editor: hide a block without
 * deleting it and bring it back where it stood, pin one block to the top of the page, lock a block
 * against every edit, select several blocks and delete them in one step, move the selected block
 * with the arrow keys, find words in a long page, and use the counter, steps, link list, quotation,
 * code, divider and picture-caption blocks with their own controls.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionSurface } from '@/motion'
import type { Page } from '@learning-hub/core/pages/index'

import { BUILTIN_SPECS, textToRuns, toPlainText, type Block } from '@learning-hub/core/blocks/index'
import { CHECKLIST_ITEM_TYPE, CHECKLIST_MAX_ITEMS } from '@learning-hub/core/blocks/checklist'
import { hideBlock, showBlock } from '@learning-hub/core/blocks/hidden'
import { pinBlock, unpinBlock } from '@learning-hub/core/blocks/pinned'
import { lockBlock, unlockBlock } from '@learning-hub/core/blocks/locked'
import type { PageFind, PageTextMatch } from '@learning-hub/core/blocks/long-page'
import type { AddBlockTarget } from '@learning-hub/core/pages/add-block-shortcut'
import type { ShortcutOverrides } from '@learning-hub/core/tasks/shortcuts'
import { blockAppearance } from '@learning-hub/core/design-tokens/block-appearance'
import {
  arrowMove,
  captionOf,
  childBlocks,
  counterProps,
  deletePlan,
  designerRows,
  hiddenSummary,
  linkRowsProps,
  pageFootnotes,
  pinnedRow,
  selectionFor,
  stepsProps,
  topLevelBlocks,
} from '@learning-hub/core/blocks/designer-page'
import { useStoredSetting } from '@/lib/settings-store'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { pagesRequest } from '@/lib/pages-api'
import { BlockAppearanceControls } from './BlockAppearance'
import { CopyBlockPagePicker } from './CopyBlockPagePicker'
import { BlockTextLine } from './BlockTextLine'
import { BlockKindPicker, type DesignerKindChoice } from './BlockKindPicker'
import { BlockLockEntry } from './BlockLockEntry'
import { ChecklistBlock } from './ChecklistBlock'
import { CodeBlock } from './CodeBlock'
import { CounterBlock } from './CounterBlock'
import { DeletePageDialog } from './DeletePageDialog'
import { DesignerPageMenu } from './DesignerPageMenu'
import { DesignerPrintSheet } from './DesignerPrintSheet'
import { DateBlock } from './DateBlock'
import { DividerBlock } from './DividerBlock'
import { HiddenBlocksBar } from './HiddenBlocksBar'
import { LinkListBlock } from './LinkListBlock'
import { LockedStayedLine } from './LockedStayedLine'
import { LongBlockPage } from './LongBlockPage'
import { PageAccentPicker } from './PageAccentPicker'
import { PageCover } from './PageCover'
import { PageFindBox } from './PageFindBox'
import { PageOutlinePanel } from './PageOutlinePanel'
import { PageWidthControl } from './PageWidthControl'
import { PictureCaption } from './PictureCaption'
import { PinnedBlockStrip } from './PinnedBlockStrip'
import { QuotationBlock } from './QuotationBlock'
import { SelectableBlock } from './SelectableBlock'
import { StepsBlock } from './StepsBlock'
import { keepInView, useBlockArrows } from './use-block-arrows'
import { useAddBlockShortcut } from './use-add-block-shortcut'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import { PagesWorkspaceGate } from '@/components/pages/PagesWorkspaceGate'
import { useActivePagesWorkspace } from '@/lib/use-active-pages-workspace'

const btn = 'min-h-9 rounded-lg border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-600'
const DEFAULT_WIDTH = 720

function propsOf(block: Pick<Block, 'props'>): Record<string, unknown> {
  return (block.props as Record<string, unknown> | null) ?? {}
}

function textOf(block: Pick<Block, 'text'>): string {
  return toPlainText(block.text ?? [])
}

/** The kind picker's own list: every registered block kind, in registry order. */
function kindChoices(t: (key: string) => string): DesignerKindChoice[] {
  return BUILTIN_SPECS.map((spec) => ({
    type: spec.type,
    label: t(`designer.kind.${spec.type}`),
    description: t('designer.kind.hint'),
  }))
}

export function PageDesigner() {
  const locale = useStoredSetting<string>('language.locale') ?? 'en'
  const { t, dir } = useAppTranslator(locale)
  const { workspaceId, setWorkspaceId } = useActivePagesWorkspace()
  const [pages, setPages] = useState<Page[]>([])
  const [pageId, setPageId] = useState('')
  const [page, setPage] = useState<Page | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  /** Which block's appearance controls are open, if any. One at a time, so the row stays a row. */
  const [appearanceFor, setAppearanceFor] = useState<string | null>(null)
  /** Which block's "copy to another page" picker is open, if any. */
  const [copyFor, setCopyFor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The designer's reads that did not happen, as the error itself: `LoadFailure` names what did not
  // load and offers the retry. `error` stays the write path's string.
  const [loadError, setLoadError] = useState<unknown>(null)
  // A read that failed offers a retry; both reads below run again when this moves.
  const [readAgain, setReadAgain] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [findOpen, setFindOpen] = useState(false)
  const [find, setFind] = useState<PageFind | null>(null)
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [stayed, setStayed] = useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const rowRefs = useRef<Record<string, HTMLElement | null>>({})

  const editable = page !== null && !page.locked && page.deletedAt === null

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const fromUrl = q.get('workspaceId')
    if (fromUrl) setWorkspaceId(fromUrl)
    setPageId(q.get('pageId') ?? '')
  }, [setWorkspaceId])

  useEffect(() => {
    // `readAgain` is the retry trigger: it is read here so a retry re-runs this read, and the
    // effect depends on what it reads rather than on the counter alone.
    void readAgain
    if (!workspaceId) return
    pagesRequest<{ pages: Page[] }>('pages', workspaceId)
      .then((r) => {
        const live = r.pages.filter((p) => p.deletedAt === null)
        setPages(live)
        setPageId((current) => current || (live[0]?.id ?? ''))
        setLoadError(null)
      })
      .catch((e) => setLoadError(e))
  }, [workspaceId, readAgain])

  useEffect(() => {
    // `readAgain` is the retry trigger: read here so a retry re-runs both reads below.
    void readAgain
    if (!workspaceId || !pageId) return
    let alive = true
    setLoaded(false)
    setError(null)
    Promise.all([
      pagesRequest<{ pages: Page[] }>('pages', workspaceId),
      fetchPageBlocks(pageId, workspaceId),
    ])
      .then(([list, tree]) => {
        if (!alive) return
        setPage(list.pages.find((p) => p.id === pageId) ?? null)
        setBlocks(tree)
        setLoaded(true)
        setLoadError(null)
      })
      .catch((e) => alive && setLoadError(e))
    return () => {
      alive = false
    }
  }, [workspaceId, pageId, readAgain])

  const save = useCallback(
    async (ops: BlockOp[]) => {
      if (!pageId || !workspaceId || ops.length === 0) return
      setSaving(true)
      try {
        const next = await sendBlockOps(pageId, workspaceId, ops)
        setBlocks(next)
        setError(null)
      } catch (e) {
        setError(writeFailureText(e, 'failure.what.designChange'))
      } finally {
        setSaving(false)
      }
    },
    [pageId, workspaceId],
  )

  /**
   * Deleting the page asks once (DSG-9001) through `DeletePageDialog`, then the page leaves the
   * live list for the trash (`POST pages/<id>/archive`), where `/pages/trash` can restore it. The
   * page menu offers the action; this owns what it does.
   */
  const archivePage = useCallback(async () => {
    if (!pageId || !workspaceId) return
    setSaving(true)
    try {
      await pagesRequest<{ page: Page }>(
        `pages/${encodeURIComponent(pageId)}/archive`,
        workspaceId,
        'POST',
        { archived: true },
      )
      const remaining = pages.filter((p) => p.id !== pageId)
      setPages(remaining)
      setPage(null)
      setBlocks([])
      setSelected([])
      setPageId(remaining[0]?.id ?? '')
      setError(null)
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.designChange'))
    } finally {
      setSaving(false)
    }
  }, [pageId, workspaceId, pages])

  const patchPage = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!pageId || !workspaceId) return
      setSaving(true)
      try {
        const next = await pagesRequest<{ page?: Page } | Page>(
          `pages/${encodeURIComponent(pageId)}`,
          workspaceId,
          'PATCH',
          patch,
        )
        const updated = 'page' in next && next.page ? next.page : (next as Page)
        if (updated && updated.id) {
          setPage(updated)
          setPages((list) => list.map((p) => (p.id === updated.id ? updated : p)))
        }
        setError(null)
      } catch (e) {
        setError(writeFailureText(e, 'failure.what.designChange'))
      } finally {
        setSaving(false)
      }
    },
    [pageId, workspaceId],
  )

  const updateProps = useCallback(
    (block: Block, patch: Record<string, unknown>) => {
      void save([{ kind: 'update', id: block.id, props: { ...propsOf(block), ...patch } }])
    },
    [save],
  )

  /**
   * The address on the sheet's foot: where the same page can be printed again. It is the print
   * route rather than the designer's own URL, so a reader holding the paper can reach the page.
   */
  const printAddress = useMemo(() => {
    if (!pageId) return ''
    const query = new URLSearchParams({ pageId, workspaceId })
    const origin = typeof window === 'undefined' ? '' : window.location.origin
    return `${origin}/pages/print?${query.toString()}`
  }, [pageId, workspaceId])

  const rows = useMemo(() => designerRows(blocks), [blocks])
  const hidden = useMemo(() => hiddenSummary(blocks), [blocks])
  const pinned = useMemo(() => pinnedRow(blocks), [blocks])
  const topLevel = useMemo(() => topLevelBlocks(blocks), [blocks])
  const footnotes = useMemo(() => pageFootnotes(blocks), [blocks])
  const siblings = useMemo(
    () => topLevel.map((block) => ({ id: block.id, position: block.position })),
    [topLevel],
  )

  const insert = useCallback(
    (type: string, index: number, parentId: string | null = null) => {
      void save([{ kind: 'insert', type, parentId, index }])
    },
    [save],
  )

  const addBlock = useCallback(
    (target: AddBlockTarget) => {
      insert(target.kind, target.index)
    },
    [insert],
  )

  const arrows = useBlockArrows({
    siblings,
    selectedId: selected.length === 1 ? selected[0] : null,
    selectedName: t('designer.move.blockName'),
    onMove: (id, position, index) => {
      const block = blocks.find((b) => b.id === id)
      if (!block) return
      void save([{ kind: 'move', id, parentId: block.parentId, index }])
      window.setTimeout(() => keepInView(rowRefs.current[id] ?? null), 0)
      void position
    },
  })

  useAddBlockShortcut({
    overrides: {} as ShortcutOverrides,
    editable,
    blockCount: topLevel.length,
    currentId: activeId,
    currentIndex: Math.max(
      0,
      topLevel.findIndex((block) => block.id === activeId),
    ),
    onAdd: addBlock,
  })

  const deleteSelected = useCallback(() => {
    const plan = deletePlan(blocks, selected)
    setStayed(plan.stayed.length > 0 ? 'designer.selection.lockedStayed' : null)
    setSelected(plan.stayed)
    if (plan.remove.length === 0) return
    void save(plan.remove.map((id) => ({ kind: 'delete' as const, id })))
  }, [blocks, save, selected])

  const jumpTo = useCallback((blockId: string) => {
    setActiveId(blockId)
    keepInView(rowRefs.current[blockId] ?? null)
  }, [])

  const renderBlock = (block: Block, marks?: PageTextMatch[]): React.ReactNode => {
    const props = propsOf(block)
    const locked = block.props.locked === true || page?.locked === true
    return (
      <SelectableBlock
        id={block.id}
        selected={selected.includes(block.id)}
        editable={editable}
        onSelect={(id, extend) =>
          setSelected(
            (current) => selectionFor({ ids: current }, id, { editable, extend }).ids as string[],
          )
        }
      >
        <div
          ref={(el) => {
            rowRefs.current[block.id] = el
          }}
          data-block-kind={block.type}
          data-marked={marks && marks.length > 0 ? 'true' : undefined}
          className="flex min-w-0 items-start gap-1 rounded px-1 py-0.5"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {block.type === 'code' ? (
              <CodeBlock
                text={textOf(block)}
                locale={locale}
                editable={editable && !locked}
                onChange={(next) =>
                  void save([{ kind: 'update', id: block.id, text: textToRuns(next) }])
                }
              />
            ) : block.type === 'divider' ? (
              <DividerBlock
                word={typeof props.word === 'string' ? props.word : null}
                locale={locale}
                editable={editable && !locked}
                onChange={(word) => updateProps(block, { word })}
              />
            ) : block.type === 'quote' ? (
              <QuotationBlock
                text={textOf(block)}
                italic={props.italic === true}
                author={typeof props.author === 'string' ? props.author : null}
                direction={dir === 'rtl' ? 'rtl' : 'ltr'}
              />
            ) : block.type === 'counter' ? (
              <CounterBlock
                state={counterProps(block)}
                locale={locale}
                locked={locked}
                onChange={(next) => updateProps(block, { ...next })}
              />
            ) : block.type === 'date' ? (
              <DateBlock
                day={typeof props.day === 'string' ? props.day : null}
                locale={locale}
                onChange={(day) => updateProps(block, { day })}
              />
            ) : block.type === 'steps' ? (
              <StepsBlock
                steps={stepsProps(block)}
                locale={locale}
                editable={editable && !locked}
                onChange={(steps) => updateProps(block, { steps })}
              />
            ) : block.type === 'links' ? (
              <LinkListBlock
                rows={linkRowsProps(block)}
                locale={locale}
                locked={locked}
                onChange={(next) => updateProps(block, { rows: next })}
              />
            ) : block.type === 'image' ? (
              <div className="min-w-0 space-y-1">
                {typeof props.src === 'string' && /^(https?:|data:image\/)/i.test(props.src) ? (
                  <img
                    src={props.src}
                    alt={typeof props.alt === 'string' ? props.alt : ''}
                    className="max-h-72 max-w-full rounded"
                  />
                ) : null}
                <PictureCaption
                  caption={captionOf(block)}
                  hasPicture={typeof props.src === 'string' && props.src.length > 0}
                  pictureHidden={block.props.hidden === true}
                  editable={editable && !locked}
                  locale={locale}
                  onChange={(caption) => updateProps(block, { caption })}
                />
              </div>
            ) : block.type === 'checklist' ? (
              <ChecklistBlock
                items={childBlocks(blocks, block.id).map((item) => ({
                  id: item.id,
                  text: textOf(item),
                  checked: propsOf(item).checked === true,
                }))}
                max={CHECKLIST_MAX_ITEMS}
                readOnly={!editable || locked}
                onToggle={(itemId, checked) => {
                  const item = blocks.find((b) => b.id === itemId)
                  if (item) updateProps(item, { checked })
                }}
                onText={(itemId, text) => {
                  void save([{ kind: 'update', id: itemId, text: textToRuns(text) }])
                }}
                onAdd={() =>
                  insert(CHECKLIST_ITEM_TYPE, childBlocks(blocks, block.id).length, block.id)
                }
                onMove={(itemId, toIndex) => {
                  void save([{ kind: 'move', id: itemId, parentId: block.id, index: toIndex }])
                }}
              />
            ) : (
              <BlockTextLine
                runs={block.text ?? []}
                label={t('blocks.editor.blockLabel', { type: block.type })}
                readOnly={!editable || locked}
                onChange={(next) => void save([{ kind: 'update', id: block.id, text: next }])}
              />
            )}
          </div>
          {editable ? (
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                className={btn}
                aria-label={t('designer.move.up')}
                title={t('designer.move.up')}
                disabled={locked}
                onClick={() => {
                  const move = arrowMove(blocks, block.id, 'up')
                  if (move)
                    void save([
                      { kind: 'move', id: move.id, parentId: move.parentId, index: move.index },
                    ])
                }}
              >
                ↑
              </button>
              <button
                type="button"
                className={btn}
                aria-label={t('designer.move.down')}
                title={t('designer.move.down')}
                disabled={locked}
                onClick={() => {
                  const move = arrowMove(blocks, block.id, 'down')
                  if (move)
                    void save([
                      { kind: 'move', id: move.id, parentId: move.parentId, index: move.index },
                    ])
                }}
              >
                ↓
              </button>
              <BlockLockEntry
                locked={block.props.locked === true}
                locale={locale}
                role="switch"
                className={btn}
                saving={saving}
                onChange={({ locked: next }) => {
                  const patched = next ? lockBlock(block) : unlockBlock(block)
                  void save([{ kind: 'update', id: block.id, props: patched.props }])
                }}
              />
              <button
                type="button"
                className={btn}
                aria-label={t('designer.hidden.hide')}
                title={t('designer.hidden.hide')}
                onClick={() =>
                  void save([{ kind: 'update', id: block.id, props: hideBlock(block).props }])
                }
              >
                {t('designer.hidden.hideShort')}
              </button>
              <button
                type="button"
                className={btn}
                aria-pressed={block.props.pinned === true}
                aria-label={
                  block.props.pinned === true
                    ? t('designer.pinned.unpin')
                    : t('designer.pinned.pin')
                }
                title={
                  block.props.pinned === true
                    ? t('designer.pinned.unpin')
                    : t('designer.pinned.pin')
                }
                onClick={() => {
                  const next =
                    block.props.pinned === true
                      ? unpinBlock(blocks, block.id)
                      : pinBlock(blocks, block.id)
                  const patched = next.find((b) => b.id === block.id)
                  if (patched) void save([{ kind: 'update', id: block.id, props: patched.props }])
                }}
              >
                {t('designer.pinned.short')}
              </button>
              <button
                type="button"
                className={btn}
                aria-pressed={appearanceFor === block.id}
                aria-label={t('designer.appearance.title')}
                title={t('designer.appearance.title')}
                onClick={() => setAppearanceFor(appearanceFor === block.id ? null : block.id)}
              >
                {t('designer.appearance.title')}
              </button>
              <button
                type="button"
                className={btn}
                aria-pressed={copyFor === block.id}
                aria-label={t('designer.copy.title')}
                title={t('designer.copy.title')}
                onClick={() => setCopyFor(copyFor === block.id ? null : block.id)}
              >
                {t('designer.copy.title')}
              </button>
              <button
                type="button"
                className={btn}
                aria-label={t('editor.block.delete')}
                title={t('editor.block.delete')}
                disabled={block.props.locked === true}
                onClick={() => void save([{ kind: 'delete', id: block.id }])}
              >
                {t('designer.blocks.deleteShort')}
              </button>
            </div>
          ) : null}
          {appearanceFor === block.id ? (
            <div className="mt-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
              <BlockAppearanceControls
                value={blockAppearance(props)}
                gap={typeof props.gap === 'string' ? props.gap : ''}
                onChange={(patch) => updateProps(block, { ...patch })}
                onGap={(gap) => updateProps(block, { gap })}
              />
            </div>
          ) : null}
          {copyFor === block.id ? (
            <div className="mt-2">
              <CopyBlockPagePicker
                pages={pages
                  .filter((candidate) => candidate.deletedAt === null)
                  .map((candidate) => ({
                    id: candidate.id,
                    title: candidate.title,
                    editable: editable && !candidate.locked,
                    lastOpenedAt: candidate.updatedAt,
                  }))}
                currentPageId={pageId}
                onCopy={async (targetId) => {
                  // A copy carries the text and the props but never the lock: a block that was
                  // locked on its own page arrives unlocked, the same rule core applies to a
                  // clipboard copy (`packages/core/src/blocks/copy.ts:64-69`).
                  const copied = { ...(props as Record<string, unknown>) }
                  delete copied.locked
                  await sendBlockOps(targetId, workspaceId, [
                    {
                      kind: 'insert',
                      type: block.type,
                      text: block.text ?? [],
                      props: copied,
                    },
                  ])
                  setCopyFor(null)
                }}
                onClose={() => setCopyFor(null)}
              />
            </div>
          ) : null}
        </div>
      </SelectableBlock>
    )
  }

  if (!workspaceId) {
    // It used to say "pick a workspace" and offer nothing to pick with, which on a fresh browser
    // is a dead end rather than a spinner: true words with no way to act on them.
    return (
      <div dir={dir} className="mx-auto flex max-w-3xl flex-col gap-2 p-4">
        <PagesWorkspaceGate onChosen={setWorkspaceId} />
      </div>
    )
  }

  return (
    <MotionSurface id="pages.designer">
      <div dir={dir} className="mx-auto flex max-w-5xl flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <h1 className="text-xl font-semibold">{page?.title || t('vault.untitled')}</h1>
          {pages.length > 1 ? (
            <select
              className={btn}
              aria-label={t('vault.print.page')}
              value={pageId}
              onChange={(event) => setPageId(event.target.value)}
            >
              {pages.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title || t('vault.untitled')}
                </option>
              ))}
            </select>
          ) : null}
          <button type="button" className={btn} onClick={() => setFindOpen((open) => !open)}>
            {t('designer.find.open')}
          </button>
          <button type="button" className={btn} onClick={() => setOutlineOpen((open) => !open)}>
            {t('designer.outline.title')}
          </button>
          {page ? (
            <button
              type="button"
              className={btn}
              title={t('designer.print.help')}
              onClick={() => window.print()}
            >
              {t('designer.print.button')}
            </button>
          ) : null}
          {page ? (
            <DesignerPageMenu
              pageName={page.title || t('vault.untitled')}
              actions={{
                delete: () => setDeleteOpen(true),
                export: () => {
                  window.open(
                    `/pages/print?pageId=${encodeURIComponent(page.id)}&workspaceId=${encodeURIComponent(workspaceId)}`,
                    '_blank',
                  )
                },
              }}
            />
          ) : null}
          <a className={btn} href="/p">
            {t('vault.canvas.back')}
          </a>
        </div>

        {page !== null && deleteOpen ? (
          <DeletePageDialog
            pageName={page.title || t('vault.untitled')}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={() => {
              setDeleteOpen(false)
              void archivePage()
            }}
          />
        ) : null}

        {loadError !== null ? (
          <LoadFailure
            error={loadError}
            what="failure.what.page"
            onRetry={() => setReadAgain((n) => n + 1)}
          />
        ) : null}
        {error !== null ? (
          <p dir="auto" role="alert" className="rounded border border-rose-300 p-2 text-sm">
            {error}
          </p>
        ) : null}
        {stayed !== null ? <LockedStayedLine noticeKey={stayed} locale={locale} /> : null}

        {page ? (
          <>
            <PageCover
              cover={page.cover}
              locale={locale}
              onAdd={
                editable
                  ? () => {
                      const src = window.prompt(t('designer.cover.address'), '')
                      if (src) void patchPage({ cover: { ...(page.cover ?? {}), src } })
                    }
                  : undefined
              }
              onRemove={editable ? () => void patchPage({ cover: null }) : undefined}
            />
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <PageAccentPicker
                value={typeof page.properties?.accent === 'string' ? page.properties.accent : null}
                surface="page"
                onChange={(name) =>
                  void patchPage({ properties: { ...page.properties, accent: name } })
                }
              />
              <PageWidthControl
                width={page.width ?? DEFAULT_WIDTH}
                locale={locale}
                saving={saving}
                onChange={(width) => void patchPage({ width })}
              />
            </div>
          </>
        ) : null}

        {hidden !== null ? (
          <HiddenBlocksBar
            blocks={blocks}
            locale={locale}
            onShow={(blockId) => {
              const block = blocks.find((b) => b.id === blockId)
              if (block) void save([{ kind: 'update', id: blockId, props: showBlock(block).props }])
            }}
          />
        ) : null}

        {pinned !== null ? (
          <PinnedBlockStrip
            locale={locale}
            blockId={pinned.id}
            onUnpin={(blockId) => {
              const next = unpinBlock(blocks, blockId)
              const patched = next.find((b) => b.id === blockId)
              if (patched) void save([{ kind: 'update', id: blockId, props: patched.props }])
            }}
          >
            <p className="text-sm">{textOf(pinned)}</p>
          </PinnedBlockStrip>
        ) : null}

        {findOpen ? (
          <PageFindBox
            blocks={blocks}
            onJump={(match, found) => {
              setFind(found)
              jumpTo(match.blockId)
            }}
            onClose={() => {
              setFindOpen(false)
              setFind(null)
            }}
          />
        ) : null}

        {find !== null && find.matches.length > 0 ? (
          <p role="status" className="text-xs opacity-70">
            {t('designer.find.results', { count: find.matches.length })}
          </p>
        ) : null}

        {outlineOpen ? (
          <PageOutlinePanel
            blocks={blocks}
            locale={locale}
            activeId={activeId}
            onJump={jumpTo}
            className="rounded border border-neutral-200 p-2 dark:border-neutral-700"
          />
        ) : null}

        <div
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setSelected([])
              return
            }
            if (event.key === 'Delete' && selected.length > 0) {
              event.preventDefault()
              deleteSelected()
              return
            }
            arrows.onKeyDown(event)
          }}
          tabIndex={-1}
        >
          {!loaded ? (
            <p role="status" className="text-sm">
              {t('blocks.loading')}
            </p>
          ) : rows.length === 0 ? (
            <p className="text-sm opacity-70">{t('blocks.start')}</p>
          ) : (
            <LongBlockPage
              blocks={rows.map((row) => row.block)}
              targetId={activeId ?? undefined}
              marks={find?.byBlock}
              renderBlock={(block, marks) => renderBlock(block, marks)}
            />
          )}
        </div>

        {footnotes.length > 0 ? (
          <section aria-label={t('designer.footnotes.title')} className="mt-4 border-t pt-2">
            <h2 className="text-sm font-medium">{t('designer.footnotes.title')}</h2>
            <ol className="mt-1 space-y-1 text-sm">
              {footnotes.map((entry) => (
                <li key={entry.label} data-footnote={entry.label}>
                  <span className="tabular-nums opacity-70">{entry.n}.</span> {entry.body ?? ''}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {arrows.announcement !== null ? (
          <span role="status" className="sr-only">
            {t(arrows.announcement.key, arrows.announcement.params)}
          </span>
        ) : null}

        {/*
        The designer's own sheet (DSG-9500..9504). It stands in a portal under <body>, hidden on
        screen, and the stylesheet draws it for the browser's print and hides the editing surface,
        so pressing Print above (or Ctrl+P) puts the page's words on paper, not its controls.
      */}
        {page ? (
          <DesignerPrintSheet
            title={page.title || t('vault.untitled')}
            address={printAddress}
            blocks={blocks}
            dir={dir}
          />
        ) : null}

        {editable ? (
          <div className="print:hidden">
            <BlockKindPicker
              choices={kindChoices(t)}
              onAdd={async (type) => {
                await save([{ kind: 'insert', type, parentId: null, index: topLevel.length }])
              }}
            />
          </div>
        ) : null}
      </div>
    </MotionSurface>
  )
}
