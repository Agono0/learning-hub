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
import React, { useEffect, useMemo, useState } from 'react'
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
import { PagesWorkspaceGate } from '@/components/pages/PagesWorkspaceGate'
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
  const [error, setError] = useState('')
  // The sheet's reads that did not happen, as the error itself: `LoadFailure` names what did not
  // load and offers the retry. `error` stays the export path's string.
  const [loadError, setLoadError] = useState<unknown>(null)
  // A read that failed offers a retry; both reads below run again when this moves.
  const [readAgain, setReadAgain] = useState(0)
  // Pages whose block read failed: the sheet still prints, and says what it is missing.
  const [blocksFailed, setBlocksFailed] = useState<string[]>([])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const fromUrl = q.get('workspaceId')
    if (fromUrl) setWorkspaceId(fromUrl)
    setRootId(q.get('pageId') ?? '')
    setWithSubpages(q.get('subpages') === '1')
  }, [setWorkspaceId])
  useEffect(() => {
    // `readAgain` is the retry trigger: read here so a retry re-runs this read.
    void readAgain
    if (!workspaceId) return
    pagesRequest<{ pages: Page[] }>('pages', workspaceId)
      .then((r) => {
        setPages(r.pages.filter((p) => p.deletedAt === null))
        setLoadError(null)
      })
      .catch((e) => setLoadError(e))
  }, [workspaceId, readAgain])

  const ids = useMemo(
    () => (rootId ? printOrder(pages, rootId, withSubpages) : []),
    [pages, rootId, withSubpages],
  )
  useEffect(() => {
    // `readAgain` is the retry trigger: read here so a retry re-runs the sheet's reads.
    void readAgain
    let alive = true
    setError('')
    setLoadError(null)
    setBlocksFailed([])
    const blocksFailedIds: string[] = []
    Promise.all(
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
      .then((all) => {
        if (!alive) return
        setLoaded(all.map((entry) => entry.detail))
        setBlockBodies(Object.fromEntries(all.map((entry) => [entry.detail.id, entry.blocks])))
        setBlocksFailed(blocksFailedIds)
      })
      .catch((e) => alive && setLoadError(e))
    return () => {
      alive = false
    }
  }, [ids, workspaceId, readAgain])

  // With no workspace id both load effects return early, so `loaded` stays empty and this drew
  // "no page is selected, so there is nothing to print": a confident sentence about the person's
  // pages made when no workspace had been chosen at all.
  if (!workspaceId) {
    return (
      <div className="mx-auto max-w-3xl p-4 print:max-w-none print:p-0">
        <PagesWorkspaceGate onChosen={setWorkspaceId} />
      </div>
    )
  }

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
              setError(t('vault.print.exportUnavailable'))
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
      {loadError ? (
        <div className="mb-3 print:hidden">
          <LoadFailure
            error={loadError}
            what="failure.what.printView"
            onRetry={() => setReadAgain((n) => n + 1)}
          />
        </div>
      ) : null}
      {error && (
        <p dir="auto" role="alert" className="mb-3 text-danger-text print:hidden dark:text-rose-200">
          {error}
        </p>
      )}
      {blocksFailed.length > 0 && (
        <p dir="auto" role="alert" className="mb-3 text-status-warning-text print:hidden dark:text-amber-200">
          {t('vault.print.blocksFailed', { count: blocksFailed.length })}
        </p>
      )}
      {loaded.length === 0 && !error && !loadError ? (
        <p dir="auto" className="mb-3 text-sm print:hidden">
          {t('a3.pages.printNothing')}
        </p>
      ) : null}
      <PrintSheets pages={loaded} locale={locale} links={pages} numerals={numerals} />
    </div>
  )
}
