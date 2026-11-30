'use client'
/**
 * Print view: a page (optionally with its sub-pages) laid out for paper or "Save as PDF".
 *
 * It reuses the read-only editor, so headings, callouts, math, diagrams and images look the
 * way they do on screen. The controls carry `print:hidden`; the browser's print dialog is
 * the only export step, so there is no second renderer to keep in step with the editor.
 * Each sub-page starts on a new sheet.
 */
import React, { useEffect, useMemo, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { printOrder } from '@learning-hub/core/vault/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { pagesRequest, type StoredPageDetail } from '@/lib/pages-api'
import { LivePreviewEditor } from './editor/LivePreviewEditor'
import { editorRenderers } from './editor/renderers'

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'

interface Loaded {
  id: string
  title: string
  markdown: string
}

export function PrintView() {
  const { t } = createTranslator(useStoredSetting<string>('language.locale'))
  const [workspaceId, setWorkspaceId] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [rootId, setRootId] = useState('')
  const [withSubpages, setWithSubpages] = useState(false)
  const [loaded, setLoaded] = useState<Loaded[]>([])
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
      ids.map((id) =>
        pagesRequest<StoredPageDetail>(`pages/${encodeURIComponent(id)}`, workspaceId).then(
          (d) => ({ id, title: d.page.title, markdown: d.markdown }),
        ),
      ),
    )
      .then((all) => alive && setLoaded(all))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [ids, workspaceId])

  return (
    <main className="mx-auto max-w-3xl p-4">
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
        <a className={btn} href="/p">
          {t('vault.canvas.back')}
        </a>
      </div>
      {error && (
        <p role="alert" className="mb-3 text-rose-800 dark:text-rose-200">
          {error}
        </p>
      )}
      <div data-testid="print-sheets">
        {loaded.map((p, i) => (
          <article
            key={p.id}
            data-testid="print-sheet"
            className={i === 0 ? '' : 'mt-8 print:mt-0 print:break-before-page'}
          >
            <h2 className="mb-3 text-3xl font-bold">{p.title || t('vault.untitled')}</h2>
            <LivePreviewEditor
              id={`print-${p.id}`}
              label={p.title || t('vault.untitled')}
              renderers={editorRenderers}
              dir="auto"
              value={p.markdown}
              readOnly
              onChange={() => undefined}
            />
          </article>
        ))}
      </div>
    </main>
  )
}
