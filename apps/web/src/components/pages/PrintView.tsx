'use client'
/**
 * Print view: a page (optionally with its sub-pages) laid out for paper or "Save as PDF".
 *
 * A page that has blocks prints the block tree the canvas shows (`PrintBlocks`), so what a person
 * hid on screen is hidden on paper. A page that only has Markdown prints the planned sheet
 * (`PagePrintSheet`), which counts each block's lines so a break never cuts a short block in half
 * (DSG-9500 to DSG-9501). The controls carry `print:hidden`; the browser's print dialog is the only
 * export step, so there is no second renderer to keep in step with the editor.
 * Each sub-page starts on a new sheet, and the sheet numbers run through the whole document.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Page, SheetNumerals } from '@learning-hub/core/pages/index'
import { printOrder } from '@learning-hub/core/vault/index'
import { canSavePageFile, pageExportFile } from '@learning-hub/core/pages/index'
import type { Block } from '@learning-hub/core/blocks/index'
import { fetchPageBlocks } from '@/lib/blocks-api'
import { resolveNumberingSystem } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { pagesRequest, type StoredPageDetail } from '@/lib/pages-api'
import { PrintSheets, loadedFromStored, type Loaded } from './PrintSheets'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'
import { LoadFailure } from '@/ui/LoadFailure'
import { useActivePagesWorkspace } from '@/lib/use-active-pages-workspace'

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'

export function PrintView() {
  const locale = useStoredSetting<string>('language.locale')
  // DSG-2803 rule 4: the sheet's digits come from the app's number formatter, so the reader's own
  // numeral setting is resolved by the one seam that owns it rather than decided again here.
  const numerals: SheetNumerals = resolveNumberingSystem(
    locale,
    useStoredSetting<string>('language.numerals'),
  )
  const { t } = useAppTranslator(locale)
  const { workspaceId, setWorkspaceId } = useActivePagesWorkspace()
  const [pages, setPages] = useState<Page[]>([])
  const [rootId, setRootId] = useState('')
  const [withSubpages, setWithSubpages] = useState(false)
  const [loaded, setLoaded] = useState<Loaded[]>([])
  const [blockBodies, setBlockBodies] = useState<Record<string, Block[]>>({})
  // The page list and the pages' own blocks are two reads: a retry has to be the one that failed,
  // so each keeps its own error instead of sharing one sentence.
  const [pagesError, setPagesError] = useState<unknown>(null)
  const [detailError, setDetailError] = useState<unknown>(null)
  // Why the export button refuses to write a file: a state of this page, not a read that failed.
  const [exportNotice, setExportNotice] = useState('')
  const detailRun = useRef(0)
  // Pages whose block read failed: the sheet still prints, and says what it is missing.
  const [blocksFailed, setBlocksFailed] = useState<string[]>([])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const fromUrl = q.get('workspaceId')
    if (fromUrl) setWorkspaceId(fromUrl)
    setRootId(q.get('pageId') ?? '')
    setWithSubpages(q.get('subpages') === '1')
  }, [setWorkspaceId])
  const loadPages = useCallback(async () => {
    if (!workspaceId) return
    try {
      const r = await pagesRequest<{ pages: Page[] }>('pages', workspaceId)
      setPages(r.pages.filter((p) => p.deletedAt === null))
      setPagesError(null)
    } catch (e) {
      setPagesError(e)
    }
  }, [workspaceId])

  useEffect(() => {
    void loadPages()
  }, [loadPages])

  const ids = useMemo(
    () => (rootId ? printOrder(pages, rootId, withSubpages) : []),
    [pages, rootId, withSubpages],
  )
  const loadDetails = useCallback(async () => {
    const run = ++detailRun.current
    setBlocksFailed([])
    setExportNotice('')
    const blocksFailedIds: string[] = []
    try {
      const all = await Promise.all(
        ids.map(async (id) => {
          const [detail, blocks] = await Promise.all([
            pagesRequest<StoredPageDetail>(`pages/${encodeURIComponent(id)}`, workspaceId),
            // The sheet is built from the page's own blocks, so a page with blocks prints what the
            // canvas shows; a page that only has Markdown gets the planned sheet below.
            fetchPageBlocks(id, workspaceId).catch(() => {
              blocksFailedIds.push(id)
              return [] as Block[]
            }),
          ])
          return { detail: loadedFromStored(id, detail), blocks }
        }),
      )
      if (detailRun.current !== run) return
      setLoaded(all.map((entry) => entry.detail))
      setBlockBodies(Object.fromEntries(all.map((entry) => [entry.detail.id, entry.blocks])))
      setBlocksFailed(blocksFailedIds)
      setDetailError(null)
    } catch (e) {
      if (detailRun.current === run) setDetailError(e)
    }
  }, [ids, workspaceId])

  useEffect(() => {
    void loadDetails()
  }, [loadDetails])

  return (
    <div className="mx-auto max-w-3xl p-4 print:max-w-none print:p-0">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <h1 className="w-full text-2xl font-semibold">{t('vault.print.title')}</h1>
        <select
          className={field}
          aria-label={t('vault.print.page')}
          value={rootId}
          onChange={(e) => setRootId(e.target.value)}
        >
          <option value="">{t('vault.print.pick')}</option>
          {pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title || t('vault.untitled')}
            </option>
          ))}
        </select>
        <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={withSubpages}
            onChange={(e) => setWithSubpages(e.target.checked)}
          />
          {t('vault.print.subpages')}
        </label>
        <button
          type="button"
          className={btn}
          disabled={loaded.length === 0}
          onClick={() => window.print()}
        >
          {t('vault.print.button')}
        </button>
        <button
          type="button"
          className={btn}
          disabled={!rootId || loaded.length === 0}
          onClick={() => {
            const root = loaded[0]
            if (!root) return
            // A failed blocks read is not an empty page (#3128). The file would carry the title and no
            // body, and nothing in it or in the app could tell it from a page that really has no
            // blocks, so it is not written at all.
            if (blocksFailed.includes(root.id)) {
              setExportNotice(t('vault.print.exportUnavailable'))
              return
            }
            const file = pageExportFile(
              { id: root.id, title: root.title },
              blockBodies[root.id] ?? [],
            )
            if (!canSavePageFile(file)) return
            const url = URL.createObjectURL(new Blob([file.text], { type: 'application/json' }))
            const a = document.createElement('a')
            a.href = url
            a.download = file.name
            a.click()
            URL.revokeObjectURL(url)
          }}
        >
          {t('pageCanvas.action.export')}
        </button>
        <a className={btn} href="/p">
          {t('vault.canvas.back')}
        </a>
      </div>
      {exportNotice ? (
        <p dir="auto" role="alert" className="mb-3 text-amber-800 dark:text-amber-200">
          {exportNotice}
        </p>
      ) : null}
      {pagesError ? (
        <div className="mb-3">
          <LoadFailure
            error={pagesError}
            what="failure.what.printView"
            onRetry={() => void loadPages()}
          />
        </div>
      ) : null}
      {detailError ? (
        <div className="mb-3">
          <LoadFailure
            error={detailError}
            what="failure.what.printView"
            onRetry={() => void loadDetails()}
          />
        </div>
      ) : null}
      {blocksFailed.length > 0 && (
        <p dir="auto" role="alert" className="mb-3 text-amber-800 dark:text-amber-200">
          {t('vault.print.blocksFailed', { count: blocksFailed.length })}
        </p>
      )}
      {loaded.length === 0 && !pagesError && !detailError ? (
        <p dir="auto" className="mb-3 text-sm print:hidden">
          {t('a3.pages.printNothing')}
        </p>
      ) : null}
      <PrintSheets pages={loaded} locale={locale} links={pages} numerals={numerals} />
    </div>
  )
}
