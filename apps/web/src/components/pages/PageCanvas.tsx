'use client'
/**
 * The page canvas (DSG-13500, DSG-304, DSG-14500, DSG-9000, DSG-9001, PGS-274, PGS-325).
 *
 * One page on its own surface: its blocks in page order, at the width the page keeps, in the
 * direction the page resolves to, with the page's own outline beside them. Every rule this screen
 * applies lives in `packages/core/src/pages/*` and is called here rather than re-implemented:
 * `page-width` decides the column, `direction` resolves and mirrors, `outline-panel` lists only the
 * headings the page holds, `designer-menu` decides which page actions exist at all, `delete-page`
 * owns the ten second undo, `switch-rank` orders the quick switch, `tag-list` sorts and filters the
 * tag rows, `template-tokens` expands what a person types into a new block, `hub` and
 * `hub-starters` build the hub sections, and `share-surface` is the share row.
 *
 * The screen writes through the routes that already exist: block operations go to
 * `/api/pages/:id/blocks`, the width to `PATCH /api/pages/:id`, the direction and the hub record to
 * the note properties route, and the page delete and its undo to `DELETE /api/pages/:id` and
 * `POST /api/pages/:id/restore`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionSurface } from '@/motion'
import { readDeviceStorage } from '@/lib/device-storage'
import * as pageRules from '@learning-hub/core/pages/index'
import * as shareSurface from '@learning-hub/core/pages/share-surface'
import { toPlainText } from '@learning-hub/core/blocks/text'
import { BLOCK_KIND_TYPES } from '@learning-hub/core/blocks/kinds'
import type { Block } from '@learning-hub/core/blocks/tree'
import type { Page } from '@learning-hub/core/pages/index'

import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { pagesRequest, type StoredPageDetail } from '@/lib/pages-api'
import { fetchPageBlocks, sendBlockOps, type BlockOp } from '@/lib/blocks-api'
import { noteProperties, noteTags } from '@/lib/notes-system-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'
import { PagesWorkspaceGate } from '@/components/pages/PagesWorkspaceGate'

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'
const chip = 'rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600'

/** The tag row `tag-list` sorts: the tree's own counts, and no last use the index does not hold. */
interface CanvasTagRow extends pageRules.TagRow {
  key: string
}

/** The hub record kept on the page, as the property route stores it. */
interface StoredHub {
  isHub: boolean
  sections: {
    id: string
    title: string
    links: string[]
    automatic?: { query: string; sort: 'title' | 'updated' }
  }[]
}

const EMPTY_HUB: StoredHub = { isHub: false, sections: [] }

function readHub(properties: Record<string, unknown>): StoredHub {
  const raw = properties.hub
  if (typeof raw !== 'string') return EMPTY_HUB
  try {
    const parsed = JSON.parse(raw) as Partial<StoredHub>
    if (!parsed || typeof parsed !== 'object') return EMPTY_HUB
    return {
      isHub: parsed.isHub === true,
      sections: Array.isArray(parsed.sections)
        ? parsed.sections.filter(
            (s): s is StoredHub['sections'][number] =>
              !!s &&
              typeof s.id === 'string' &&
              typeof s.title === 'string' &&
              Array.isArray(s.links),
          )
        : [],
    }
  } catch {
    return EMPTY_HUB
  }
}

/** Every block in page order: top level siblings in their own order, children under their parent. */
function flatten(blocks: readonly Block[]): Block[] {
  const live = blocks.filter((b) => b.deletedAt === null)
  const out: Block[] = []
  const walk = (parentId: string | null) => {
    for (const block of live.filter((b) => b.parentId === parentId)) {
      out.push(block)
      walk(block.id)
    }
  }
  walk(null)
  return out
}

function blockWords(block: Block): string {
  return toPlainText(block.text)
}

export function PageCanvas() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const language: 'en' | 'ar' = locale === 'ar' ? 'ar' : 'en'
  const [workspaceId, setWorkspaceId] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [pageId, setPageId] = useState('')
  const [detail, setDetail] = useState<StoredPageDetail | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [switchQuery, setSwitchQuery] = useState('')
  const [blockType, setBlockType] = useState('paragraph')
  const [blockText, setBlockText] = useState('')
  const [templateText, setTemplateText] = useState('')
  const [tagNeedle, setTagNeedle] = useState('')
  const [tagBy, setTagBy] = useState<'name' | 'count' | 'last-used'>('count')
  const [tagRows, setTagRows] = useState<CanvasTagRow[]>([])
  const [tagError, setTagError] = useState<unknown>(null)
  const [tagAttempt, setTagAttempt] = useState(0)
  const [singleKey, setSingleKey] = useState(true)
  const [focusedBlock, setFocusedBlock] = useState<string | null>(null)
  const [windowWidth, setWindowWidth] = useState(0)
  const [deleted, setDeleted] = useState<{ id: string; title: string; at: number } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [link, setLink] = useState<{ state: string; address: string | null } | null>(null)
  const [renaming, setRenaming] = useState('')
  const blockList = useRef<HTMLUListElement | null>(null)

  const fail = (e: unknown) =>
    setMsg({
      text: t('pageCanvas.error', { message: e instanceof Error ? e.message : String(e) }),
      error: true,
    })

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search)
    setWorkspaceId(fromUrl.get('workspaceId') || readDeviceStorage('pages-active-workspace') || '')
    setPageId(fromUrl.get('pageId') ?? '')
    setWindowWidth(window.innerWidth)
    const onResize = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const loadPages = useCallback(async () => {
    if (!workspaceId) return
    try {
      const r = await pagesRequest<{ pages: Page[] }>('pages', workspaceId)
      setPages(r.pages.filter((p) => p.deletedAt === null))
    } catch (e) {
      fail(e)
    }
  }, [workspaceId])

  useEffect(() => {
    void loadPages()
  }, [loadPages])

  const loadPage = useCallback(async () => {
    if (!workspaceId || !pageId) {
      setDetail(null)
      setBlocks([])
      return
    }
    try {
      const [d, b] = await Promise.all([
        pagesRequest<StoredPageDetail>(`pages/${encodeURIComponent(pageId)}`, workspaceId),
        fetchPageBlocks(pageId, workspaceId),
      ])
      setDetail(d)
      setBlocks(b)
      setRenaming(d.page.title)
      const row = await pagesRequest<{ link: { state: string; address: string | null } }>(
        `pages/${encodeURIComponent(pageId)}/link-access`,
        workspaceId,
      ).catch(() => null)
      setLink(row ? row.link : null)
    } catch (e) {
      fail(e)
    }
  }, [workspaceId, pageId])

  useEffect(() => {
    void loadPage()
  }, [loadPage])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void tagAttempt
    if (!workspaceId) return
    setTagError(null)
    noteTags
      .tree(workspaceId)
      .then((r) => {
        const rows: CanvasTagRow[] = []
        const walk = (
          nodes: readonly { key: string; own: number; total: number; children: unknown[] }[],
        ) => {
          for (const n of nodes) {
            rows.push({ key: n.key, name: n.key, pages: n.total, items: n.own, lastUsedAt: 0 })
            walk(n.children as typeof nodes)
          }
        }
        walk(r.tree as never)
        setTagRows(rows)
      })
      .catch((e) => {
        setTagRows([])
        setTagError(e)
      })
  }, [workspaceId, tagAttempt])

  // The undo line empties while the page can still come back (DSG-9001).
  useEffect(() => {
    if (!deleted) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [deleted])

  const ordered = useMemo(() => flatten(blocks), [blocks])
  const words = useMemo(() => ordered.map(blockWords).join('\n'), [ordered])

  // The detail comes back from a stored payload and nothing checks its shape, so a body without
  // its page is read as no page at all rather than throwing on every field below.
  const page = detail?.page ?? null

  const directionSetting = (page?.properties?.direction ?? 'auto') as pageRules.DirectionSetting
  const direction = pageRules.resolveDirection({ page: directionSetting, content: words })
  const chosenWidth = page?.width ?? pageRules.PAGE_WIDTH_DEFAULT
  const layout = pageRules.layoutWidth(chosenWidth, windowWidth)

  const outline = pageRules.outlinePanelView({ blocks, surface: 'page' })

  const actions = pageRules.availablePageActions({
    rename: true,
    duplicate: true,
    share: true,
    export: ordered.length > 0,
    delete: true,
  })

  const switchRows = useMemo(() => {
    const byId = new Map(pages.map((p) => [p.id, p]))
    const candidates = pages.map((p) => ({
      id: p.id,
      title: p.title,
      parentTitles: (() => {
        const titles: string[] = []
        let cursor = p.parentId
        while (cursor) {
          const parent = byId.get(cursor)
          if (!parent) break
          titles.unshift(parent.title)
          cursor = parent.parentId
        }
        return titles
      })(),
      openedAt: p.updatedAt,
      canRead: true,
    }))
    return pageRules.rankSwitch(candidates, { tabs: [], favorites: [], recents: [] }, switchQuery)
  }, [pages, switchQuery])

  const sortedTags = useMemo(
    () => pageRules.filterTags(pageRules.sortTags(tagRows, tagBy), tagNeedle),
    [tagRows, tagBy, tagNeedle],
  )

  const hub = useMemo(() => readHub(page?.properties ?? {}), [page])

  const hubCandidates = useMemo<pageRules.CandidatePage>(() => {
    if (!page) return { items: [], nextOffset: null }
    const listed = new Set(hub.sections.flatMap((s) => s.links))
    const matched = pages
      .filter((p) => p.id !== page.id)
      .map((p) => ({
        id: p.id,
        title: p.title,
        updatedAt: new Date(p.updatedAt).toISOString(),
        readable: true,
      }))
    return pageRules.hubCandidates(
      { id: page.id, isHub: hub.isHub, sections: hub.sections },
      matched,
      listed,
    )
  }, [page, hub, pages])

  const run = (fn: () => Promise<void>) => fn().catch(fail)

  const applyOps = (ops: BlockOp[]) =>
    run(async () => {
      const next = await sendBlockOps(pageId, workspaceId, ops)
      setBlocks(next)
      setMsg({ text: t('vault.canvas.saved') })
    })

  const saveProperty = (name: string, value: unknown) =>
    run(async () => {
      await noteProperties.set(workspaceId, pageId, name, value, 'text')
      await loadPage()
    })

  const insertBlock = (type: string, text: string) =>
    applyOps([{ kind: 'insert', type, text: [{ t: text }], props: {} }])

  const moveBlock = (block: Block, delta: number) => {
    const siblings = ordered.filter((b) => b.parentId === block.parentId)
    const at = siblings.findIndex((b) => b.id === block.id)
    const to = at + delta
    if (at < 0 || to < 0 || to >= siblings.length) return
    void applyOps([{ kind: 'move', id: block.id, parentId: block.parentId, index: to }])
  }

  const deleteBlock = (block: Block) =>
    applyOps([{ kind: 'delete', id: block.id }]).then(() => setFocusedBlock(null))

  const insertTemplate = () => {
    const expansion = pageRules.expandTemplate(templateText, {
      now: Date.now(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      locale: undefined,
      title: page?.title ?? '',
      workspace: workspaceId,
    })
    if (expansion.warnings.length > 0)
      setMsg({
        text: t('pageCanvas.templateWarnings', {
          tokens: expansion.warnings.map((w) => w.token).join(', '),
        }),
      })
    void insertBlock(blockType, expansion.text)
    setTemplateText('')
  }

  const deletePage = () =>
    run(async () => {
      if (!page) return
      await pagesRequest(`pages/${encodeURIComponent(page.id)}`, workspaceId, 'DELETE')
      setDeleted({ id: page.id, title: page.title, at: Date.now() })
      setNow(Date.now())
      setPageId('')
      setDetail(null)
      setBlocks([])
      await loadPages()
    })

  const undoDelete = () =>
    run(async () => {
      if (!deleted) return
      await pagesRequest(`pages/${encodeURIComponent(deleted.id)}/restore`, workspaceId, 'POST', {})
      setDeleted(null)
      await loadPages()
      setPageId(deleted.id)
      setMsg({ text: t('pageCanvas.deleteUndone') })
    })

  const renamePage = () =>
    run(async () => {
      if (!page || renaming.trim() === '' || renaming === page.title) return
      await pagesRequest(`pages/${encodeURIComponent(page.id)}`, workspaceId, 'PATCH', {
        title: renaming.trim(),
      })
      await Promise.all([loadPage(), loadPages()])
    })

  const duplicatePage = () =>
    run(async () => {
      if (!page) return
      const r = await pagesRequest<{ pageId: string }>(
        `pages/${encodeURIComponent(page.id)}/duplicate`,
        workspaceId,
        'POST',
        {},
      )
      await loadPages()
      setPageId(r.pageId)
      setMsg({ text: t('pageCanvas.duplicated') })
    })

  const exportPage = () => {
    if (!page) return
    const file = pageRules.pageExportFile({ id: page.id, title: page.title }, blocks)
    if (!pageRules.canSavePageFile(file)) {
      setMsg({ text: t('pageCanvas.exportEmpty'), error: true })
      return
    }
    const url = URL.createObjectURL(new Blob([file.text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
  }

  const setWidth = (next: number) =>
    run(async () => {
      if (!page) return
      const width = pageRules.normalizePageWidth(next)
      await pagesRequest(`pages/${encodeURIComponent(page.id)}`, workspaceId, 'PATCH', {
        width,
      })
      await loadPage()
    })

  const setDirection = (value: pageRules.DirectionSetting) => void saveProperty('direction', value)

  const setLinkState = (state: string) =>
    run(async () => {
      if (!page) return
      const r = await pagesRequest<{ link: { state: string; address: string | null } }>(
        `pages/${encodeURIComponent(page.id)}/link-access`,
        workspaceId,
        'POST',
        { state },
      )
      setLink(r.link)
    })

  const saveHub = (next: StoredHub) => void saveProperty('hub', JSON.stringify(next))

  const startHub = (starterId: pageRules.HubStarterId) => {
    const starter = pageRules.HUB_STARTERS[language].find((s) => s.id === starterId)
    if (!starter) return
    const applied = pageRules.applyStarter(
      { id: page?.id ?? '', isHub: true, sections: hub.sections },
      starter,
    )
    saveHub({ isHub: true, sections: applied.sections })
  }

  const addCandidate = (id: string) => {
    const sections = hub.sections.length
      ? hub.sections.map((s, i) =>
          i === 0 && pageRules.canLinkHubTo(page?.id ?? '', id)
            ? { ...s, links: [...s.links, id] }
            : s,
        )
      : [{ id: 'links', title: t('pageCanvas.hubLinks'), links: [id] }]
    saveHub({ isHub: true, sections })
  }

  // A single printable key acts only in a list, only with the setting on, never while composing.
  const onBlockKey = (event: React.KeyboardEvent, index: number) => {
    if (!pageRules.singleKeyAllowed({ settingOn: singleKey, focus: 'list' })) return
    const key = event.key.toLowerCase()
    if (key !== 'j' && key !== 'k' && key !== 'arrowdown' && key !== 'arrowup') return
    event.preventDefault()
    const step = key === 'j' || key === 'arrowdown' ? 1 : -1
    const next = ordered[Math.min(ordered.length - 1, Math.max(0, index + step))]
    if (!next) return
    setFocusedBlock(next.id)
    blockList.current
      ?.querySelector<HTMLElement>(`[data-block="${next.id}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }

  const undoLeft = deleted ? pageRules.undoShareLeft(now - deleted.at) : 0
  const canUndo = deleted ? pageRules.canUndoPageDelete(now - deleted.at) : false

  // With no workspace id the load effects return early, so this drew a full canvas over empty data:
  // an empty canvas and a workspace with no pages are the same picture. A missing workspace is its
  // own state and gets its own picker.
  if (!workspaceId) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <PagesWorkspaceGate onChosen={setWorkspaceId} />
      </div>
    )
  }

  return (
    <MotionSurface id="pages.canvas">
      <div className="mx-auto max-w-7xl p-4 sm:p-6" data-testid="page-canvas">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">{t('pageCanvas.title')}</h1>
          <div className="flex flex-wrap gap-2">
            <a className={btn} href={`/pages/print?pageId=${encodeURIComponent(pageId)}`}>
              {t('pageCanvas.printLink')}
            </a>
            <a className={btn} href="/p">
              {t('vault.canvas.back')}
            </a>
          </div>
        </div>

        {msg && (
          <p
            role={msg.error ? 'alert' : 'status'}
            className={`mb-3 break-words rounded-xl border p-3 text-sm ${msg.error ? 'border-rose-400' : ''}`}
          >
            {msg.text}
          </p>
        )}

        {deleted && (
          <div
            role="status"
            className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400 p-3 text-sm"
          >
            <span>{t('pageCanvas.deletePending', { title: deleted.title })}</span>
            <span
              aria-hidden="true"
              className="h-1 w-32 overflow-hidden rounded bg-neutral-300 dark:bg-neutral-700"
            >
              <span
                className="block h-full bg-amber-500"
                style={{ width: `${Math.round(undoLeft * 100)}%` }}
              />
            </span>
            {canUndo ? (
              <button type="button" className={btn} onClick={() => void undoDelete()}>
                {t('pageCanvas.deleteUndo')}
              </button>
            ) : null}
          </div>
        )}

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="flex min-w-0 basis-full items-center gap-2 text-sm sm:basis-0 sm:flex-1">
            {t('pageCanvas.pages')}
            <select
              className={`${field} min-w-0 flex-1`}
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              aria-label={t('pageCanvas.pickPage')}
            >
              <option value="">{t('pageCanvas.pickPage')}</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title || t('vault.untitled')}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 basis-full items-center gap-2 text-sm sm:basis-0 sm:flex-1">
            {t('pageCanvas.switch')}
            <input
              className={`${field} min-w-0 flex-1`}
              value={switchQuery}
              placeholder={t('pageCanvas.switchPlaceholder')}
              onChange={(e) => setSwitchQuery(e.target.value)}
            />
          </label>
        </div>

        {switchQuery.trim() !== '' && (
          <ul className="mb-3 space-y-1" data-testid="page-canvas-switch">
            {switchRows.length === 0 ? (
              <li className="text-sm opacity-70">{t('pageCanvas.noMatches')}</li>
            ) : (
              switchRows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className={`${btn} w-full text-start`}
                    onClick={() => {
                      setPageId(row.id)
                      setSwitchQuery('')
                    }}
                  >
                    <span dir="auto">{row.title || t('vault.untitled')}</span>
                    {row.path.length > 0 && (
                      <span className="ms-2 text-xs opacity-70">{row.path.join(' / ')}</span>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}

        {!page ? (
          <p className="text-sm opacity-70">{t('pageCanvas.needPage')}</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div>
              <div
                className="mb-3 flex flex-wrap items-center gap-2"
                role="toolbar"
                aria-label={t('pageCanvas.menu')}
              >
                {actions.includes('rename') && (
                  <label className="flex min-w-0 items-center gap-2 text-sm">
                    {t('vault.canvas.titleLabel')}
                    <input
                      className={field}
                      value={renaming}
                      onChange={(e) => setRenaming(e.target.value)}
                      onBlur={() => void renamePage()}
                    />
                  </label>
                )}
                {actions.includes('duplicate') && (
                  <button type="button" className={btn} onClick={() => void duplicatePage()}>
                    {t('pageCanvas.action.duplicate')}
                  </button>
                )}
                {actions.includes('export') && (
                  <button type="button" className={btn} onClick={exportPage}>
                    {t('pageCanvas.action.export')}
                  </button>
                )}
                {actions.includes('delete') && (
                  <button type="button" className={btn} onClick={() => void deletePage()}>
                    {t('pageCanvas.action.delete')}
                  </button>
                )}
              </div>

              <div className="mb-3 flex flex-wrap items-end gap-3 text-sm">
                <div
                  role="group"
                  aria-label={t('pageCanvas.width')}
                  className="flex items-center gap-1"
                >
                  <span className="me-1">{t('pageCanvas.width')}</span>
                  {pageRules.PAGE_WIDTH_STEPS.map((step) => (
                    <button
                      key={step.id}
                      type="button"
                      className={chip}
                      aria-pressed={pageRules.activeStep(chosenWidth) === step.id}
                      onClick={() => void setWidth(step.width)}
                    >
                      {t(`pageCanvas.width.${step.id}`)}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={pageRules.PAGE_WIDTH_MIN}
                    max={pageRules.PAGE_WIDTH_MAX}
                    className={field}
                    aria-label={t('pageCanvas.widthCustom')}
                    value={chosenWidth}
                    onChange={(e) => void setWidth(Number(e.target.value))}
                  />
                </div>
                <label className="flex items-center gap-2">
                  {t('pageCanvas.direction')}
                  <select
                    className={field}
                    value={directionSetting}
                    onChange={(e) => setDirection(e.target.value as pageRules.DirectionSetting)}
                  >
                    <option value="auto">{t('pageCanvas.direction.auto')}</option>
                    <option value="ltr">{t('pageCanvas.direction.ltr')}</option>
                    <option value="rtl">{t('pageCanvas.direction.rtl')}</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    checked={singleKey}
                    onChange={(e) => setSingleKey(e.target.checked)}
                  />
                  {t('pageCanvas.singleKey')}
                </label>
              </div>

              <section
                className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-700"
                style={{ width: layout, maxWidth: '100%' }}
                dir={direction}
                data-testid="page-canvas-surface"
                data-direction={direction}
              >
                <h2 className="mb-2 text-lg font-semibold" dir="auto">
                  {page.title || t('vault.untitled')}
                </h2>
                {ordered.length === 0 ? (
                  <p className="text-sm opacity-70">{t('pageCanvas.blocksEmpty')}</p>
                ) : (
                  <ul ref={blockList} className="space-y-1">
                    {ordered.map((block, index) => (
                      <li
                        key={block.id}
                        data-block={block.id}
                        className={`flex items-start gap-2 rounded-lg p-1 ${
                          focusedBlock === block.id ? 'ring-2 ring-sky-500' : ''
                        }`}
                        style={{
                          ...pageRules.PAGE_BLOCK_BOX,
                          marginInlineStart: block.parentId ? 16 : 0,
                        }}
                      >
                        <span className={`${chip} shrink-0`}>
                          {t(`pageCanvas.type.${block.type}`)}
                        </span>
                        <input
                          className={`${field} min-w-0 flex-1`}
                          aria-label={t('pageCanvas.blockText')}
                          dir="auto"
                          value={blockWords(block)}
                          onKeyDown={(e) => onBlockKey(e, index)}
                          onChange={(e) =>
                            setBlocks((current) =>
                              current.map((b) =>
                                b.id === block.id ? { ...b, text: [{ t: e.target.value }] } : b,
                              ),
                            )
                          }
                          onBlur={(e) =>
                            void applyOps([
                              { kind: 'update', id: block.id, text: [{ t: e.target.value }] },
                            ])
                          }
                        />
                        <button
                          type="button"
                          className={chip}
                          aria-label={t('pageCanvas.moveUp')}
                          onClick={() => moveBlock(block, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className={chip}
                          aria-label={t('pageCanvas.moveDown')}
                          onClick={() => moveBlock(block, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className={chip}
                          aria-label={t('pageCanvas.removeBlock')}
                          onClick={() => void deleteBlock(block)}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 space-y-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <label className="flex items-center gap-2">
                      {t('pageCanvas.blockType')}
                      <select
                        className={field}
                        value={blockType}
                        onChange={(e) => setBlockType(e.target.value)}
                      >
                        {BLOCK_KIND_TYPES.map((kind) => (
                          <option key={kind} value={kind}>
                            {t(`pageCanvas.type.${kind}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <input
                      className={`${field} min-w-0 flex-1`}
                      aria-label={t('pageCanvas.blockText')}
                      value={blockText}
                      onChange={(e) => setBlockText(e.target.value)}
                    />
                    <button
                      type="button"
                      className={btn}
                      onClick={() => {
                        void insertBlock(blockType, blockText)
                        setBlockText('')
                      }}
                    >
                      {t('pageCanvas.add')}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <input
                      className={`${field} min-w-0 flex-1`}
                      aria-label={t('pageCanvas.template')}
                      placeholder={t('pageCanvas.templatePlaceholder')}
                      value={templateText}
                      onChange={(e) => setTemplateText(e.target.value)}
                    />
                    <button
                      type="button"
                      className={btn}
                      disabled={templateText.trim() === ''}
                      onClick={insertTemplate}
                    >
                      {t('pageCanvas.templateInsert')}
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <aside className="space-y-4">
              <section
                className="rounded-2xl border border-neutral-200 p-3 text-sm dark:border-neutral-700"
                aria-label={t('pageCanvas.outline')}
              >
                <h2 className="mb-2 font-medium">{t('pageCanvas.outline')}</h2>
                {!outline.shown ? (
                  <p className="opacity-70">{t('pageCanvas.outlineEmpty')}</p>
                ) : (
                  <ul className="space-y-1">
                    {outline.lines.map((line) => (
                      <li key={line.id} style={{ marginInlineStart: (line.depth - 1) * 12 }}>
                        <button
                          type="button"
                          className="w-full text-start underline-offset-2 hover:underline"
                          aria-label={t('pageCanvas.outlineJump', { heading: line.text })}
                          onClick={() => {
                            const target = pageRules.outlineJump(outline.lines, line.id)
                            if (!target) return
                            blockList.current
                              ?.querySelector<HTMLElement>(`[data-block="${target}"]`)
                              ?.scrollIntoView({ block: 'center' })
                            setFocusedBlock(target)
                          }}
                        >
                          {line.text || t('pageCanvas.outlineUntitled')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section
                className="rounded-2xl border border-neutral-200 p-3 text-sm dark:border-neutral-700"
                aria-label={t('pageCanvas.share')}
              >
                <h2 className="mb-2 font-medium">{t('pageCanvas.share')}</h2>
                <ul className="mb-2 space-y-1">
                  {shareSurface.SHARE_LEVELS.map((level) => (
                    <li key={level.level} className="flex justify-between gap-2">
                      <span>{t(shareSurface.levelDescriptionKey(level.level))}</span>
                      <span className="opacity-70">{level.level}</span>
                    </li>
                  ))}
                </ul>
                <label className="flex items-center gap-2">
                  {t('pageCanvas.shareLink')}
                  <select
                    className={field}
                    value={link?.state ?? 'off'}
                    onChange={(e) => void setLinkState(e.target.value)}
                  >
                    {shareSurface.LINK_STATES.map((state) => (
                      <option key={state} value={state}>
                        {t(`pageCanvas.linkState.${state}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </section>

              <section
                className="rounded-2xl border border-neutral-200 p-3 text-sm dark:border-neutral-700"
                aria-label={t('pageCanvas.tags')}
              >
                <h2 className="mb-2 font-medium">{t('pageCanvas.tags')}</h2>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <input
                    className={`${field} min-w-0 flex-1`}
                    aria-label={t('pageCanvas.tagFilter')}
                    value={tagNeedle}
                    onChange={(e) => setTagNeedle(e.target.value)}
                  />
                  <select
                    className={field}
                    aria-label={t('pageCanvas.tagSort')}
                    value={tagBy}
                    onChange={(e) => setTagBy(e.target.value as 'name' | 'count' | 'last-used')}
                  >
                    <option value="count">{t('pageCanvas.tagSort.count')}</option>
                    <option value="name">{t('pageCanvas.tagSort.name')}</option>
                    <option value="last-used">{t('pageCanvas.tagSort.lastUsed')}</option>
                  </select>
                </div>
                {tagError ? (
                  <LocalizedLoadFailure
                    error={tagError}
                    what={t('pageCanvas.tags')}
                    onRetry={() => setTagAttempt((n) => n + 1)}
                  />
                ) : sortedTags.length === 0 ? (
                  <p className="opacity-70">{t('pageCanvas.tagsEmpty')}</p>
                ) : (
                  <ul className="max-h-64 space-y-1 overflow-auto">
                    {sortedTags.map((row) => (
                      <li key={row.key} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          className="min-w-0 truncate text-start underline-offset-2 hover:underline"
                          onClick={() =>
                            run(async () => {
                              const r = await noteTags.pages(workspaceId, row.key)
                              setPages(
                                r.pages
                                  .map((p) => pages.find((x) => x.id === p.id) ?? null)
                                  .filter((p): p is Page => p !== null),
                              )
                            })
                          }
                        >
                          <bdi dir="auto">#{row.key}</bdi>
                        </button>
                        <span className="shrink-0 opacity-70">
                          {pageRules.isCleanupCandidate(row)
                            ? t('pageCanvas.tagUnused')
                            : String(pageRules.tagTotal(row))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section
                className="rounded-2xl border border-neutral-200 p-3 text-sm dark:border-neutral-700"
                aria-label={t('pageCanvas.hub')}
              >
                <h2 className="mb-2 font-medium">{t('pageCanvas.hub')}</h2>
                <p className="mb-2 opacity-70">
                  {hub.isHub
                    ? t('pageCanvas.hubOn', {
                        pages: String(
                          pageRules.hubCounts(
                            { id: page.id, isHub: true, sections: hub.sections },
                            {},
                          ).pages,
                        ),
                        sections: String(hub.sections.length),
                      })
                    : t('pageCanvas.hubOff')}
                </p>
                <div className="mb-2 flex flex-wrap gap-1">
                  {pageRules.HUB_STARTERS[language].map((starter) => (
                    <button
                      key={starter.id}
                      type="button"
                      className={chip}
                      onClick={() => startHub(starter.id)}
                    >
                      {starter.label}
                    </button>
                  ))}
                </div>
                {hub.isHub && (
                  <ul className="space-y-1">
                    {hubCandidates.items.length === 0 ? (
                      <li className="opacity-70">{t('pageCanvas.hubEmpty')}</li>
                    ) : (
                      hubCandidates.items.slice(0, 5).map((candidate) => (
                        <li key={candidate.id} className="flex items-center justify-between gap-2">
                          <span className="min-w-0 truncate" dir="auto">
                            {candidate.title || t('vault.untitled')}
                          </span>
                          <button
                            type="button"
                            className={chip}
                            onClick={() => addCandidate(candidate.id)}
                          >
                            {t('pageCanvas.hubAdd')}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}
                {hub.isHub && (
                  <button
                    type="button"
                    className={`${chip} mt-2`}
                    onClick={() =>
                      saveHub(
                        readHub({
                          hub: JSON.stringify(
                            pageRules.clearHubFlag({
                              id: page.id,
                              isHub: true,
                              sections: hub.sections,
                            }),
                          ),
                        }),
                      )
                    }
                  >
                    {t('pageCanvas.hubClear')}
                  </button>
                )}
              </section>
            </aside>
          </div>
        )}
      </div>
    </MotionSurface>
  )
}
