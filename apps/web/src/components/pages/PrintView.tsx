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
import {
  canSavePageFile,
  pageExportFile,
  pageSheetAddress,
  pageSheetDirection,
} from '@learning-hub/core/pages/index'
import type { Block } from '@learning-hub/core/blocks/index'
import { fetchPageBlocks } from '@/lib/blocks-api'
import { PrintBlocks } from './PrintBlocks'
import { PagePrintSheet } from './PagePrintSheet'
import { createTranslator, resolveNumberingSystem } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { pagesRequest, type StoredPageDetail } from '@/lib/pages-api'
import { PrintSheets, loadedFromStored, type Loaded } from './PrintSheets'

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
  const { t } = createTranslator(locale)
  const [workspaceId, setWorkspaceId] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [rootId, setRootId] = useState('')
  const [withSubpages, setWithSubpages] = useState(false)
  const [loaded, setLoaded] = useState<Loaded[]>([])
  const [blockBodies, setBlockBodies] = useState<Record<string, Block[]>>({})
  const [error, setError] = useState('')

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    setWorkspaceId(q.get('workspaceId') || localStorage.getItem('pages-active-workspace') || '')
    setRootId(q.get('pageId') ?? '')
    setWithSubpages(q.get('subpages') === '1')
  }, [])
  useEffect(() => {
    if (!workspaceId) return
    pagesRequest<{ pages: Page[] }>('pages', workspaceId)
      .then((r) => setPages(r.pages.filter((p) => p.deletedAt === null)))
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [workspaceId])

  const ids = useMemo(
    () => (rootId ? printOrder(pages, rootId, withSubpages) : []),
    [pages, rootId, withSubpages],
  )
  useEffect(() => {
    let alive = true
    setError('')
    Promise.all(
      ids.map(async (id) => {
        const [detail, blocks] = await Promise.all([
          pagesRequest<StoredPageDetail>(`pages/${encodeURIComponent(id)}`, workspaceId),
          // The sheet is built from the page's own blocks, so a page with blocks prints what the
          // canvas shows; a page that only has Markdown gets the planned sheet below.
          fetchPageBlocks(id, workspaceId).catch(() => [] as Block[]),
        ])
        return { detail: loadedFromStored(id, detail), blocks }
      }),
    )
      .then((all) => {
        if (!alive) return
        setLoaded(all.map((entry) => entry.detail))
        setBlockBodies(Object.fromEntries(all.map((entry) => [entry.detail.id, entry.blocks])))
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [ids, workspaceId])

  // A document where no page has blocks is planned whole by PrintSheets, so it is passed no
  // `renderBody` at all: that prop is the test hook, and with it the planner is skipped.
  const anyBlocks = loaded.some((p) => (blockBodies[p.id] ?? []).length > 0)

  return (
    <div className="mx-auto max-w-3xl p-4">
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
        <label className="flex min-h-11 items-center gap-2">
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
      {error && (
        <p role="alert" className="mb-3 text-rose-800 dark:text-rose-200">
          {error}
        </p>
      )}
      <PrintSheets
        pages={loaded}
        locale={locale}
        links={pages}
        numerals={numerals}
        renderBody={
          anyBlocks
            ? (p: Loaded) => {
                const blocks = blockBodies[p.id] ?? []
                if (blocks.length > 0) return <PrintBlocks blocks={blocks} locale={locale} />
                // The sheet's index is the page's place in the whole printed stack, not among the
                // Markdown-only pages: the counter names the sheet, so a filtered index would lie.
                return (
                  <PagePrintSheet
                    bare
                    index={loaded.findIndex((entry) => entry.id === p.id)}
                    title=""
                    address={pageSheetAddress(pages, p.id)}
                    dir={pageSheetDirection(p.title, p.markdown)}
                    markdown={p.markdown}
                  />
                )
              }
            : undefined
        }
      />
    </div>
  )
}
