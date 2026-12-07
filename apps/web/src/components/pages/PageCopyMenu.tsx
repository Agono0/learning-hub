'use client'
import React, { useState } from 'react'
import { Copy, CopyPlus } from 'lucide-react'
import {
  COPY_ACTIONS,
  copyLinkText,
  copyMarkdownText,
  copyPageLinkText,
  copyPlainText,
  copyToastKey,
  type CopyAction,
} from '@learning-hub/core/pages/clipboard'
import {
  DUPLICATE_COPIED,
  DUPLICATE_NOT_COPIED,
  DUPLICATE_PAGE_LIMIT,
  duplicateHelpKey,
} from '@learning-hub/core/pages/duplicate'
import { MotionSurface } from '@/motion'
import { pagesRequest } from '@/lib/pages-api'
import { HubApiError } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

/**
 * The page copy bar (spec 04.40 PGS-510, PGS-512, PGS-514, PGS-515): four copy actions with a toast
 * that names each one, and a duplicate panel that lists what is copied and what is not, says how a
 * duplicate differs from a template in one sentence, and offers the child pages. Clipboard text
 * comes from the core builders so every surface agrees.
 */

const BUTTON =
  'rounded-lg border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800'

export function PageCopyMenu({
  workspaceId,
  pageId,
  title,
  kind,
  markdown,
  t,
  onDuplicated,
}: {
  workspaceId: string
  pageId: string
  title: string
  kind: string
  markdown: string
  t: Translate
  onDuplicated: (newPageId: string) => void
}) {
  const [toast, setToast] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [withChildren, setWithChildren] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function copy(action: CopyAction) {
    const text =
      action === 'link'
        ? copyLinkText(window.location.origin, pageId)
        : action === 'page-link'
          ? copyPageLinkText(title)
          : action === 'markdown'
            ? copyMarkdownText({ title, markdown })
            : copyPlainText(markdown)
    try {
      await navigator.clipboard.writeText(text)
      setToast(t(copyToastKey(action)))
    } catch {
      setToast(t('copy.toast.failed'))
    }
  }

  async function duplicate() {
    setBusy(true)
    setError(null)
    try {
      const done = await pagesRequest<{ pageId: string; copied: number }>(
        `pages/${encodeURIComponent(pageId)}/duplicate`,
        workspaceId,
        'POST',
        { withChildren, copyWord: t('duplicate.copy-word') },
      )
      setOpen(false)
      setToast(t('duplicate.done', { count: done.copied }))
      onDuplicated(done.pageId)
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setError(
        code
          ? t(`duplicate.error.${code}`, { limit: DUPLICATE_PAGE_LIMIT })
          : t('duplicate.error.generic'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionSurface
      id="copy.bar"
      as="section"
      className="mt-3 rounded-2xl border border-neutral-200/70 bg-white/60 p-3 dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div data-testid="page-copy" role="region" aria-label={t('copy.title')}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={BUTTON}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <CopyPlus className="me-1 inline h-3.5 w-3.5" aria-hidden />
            {t('duplicate.open')}
          </button>
          {COPY_ACTIONS.map((action) => (
            <button key={action} type="button" className={BUTTON} onClick={() => void copy(action)}>
              <Copy className="me-1 inline h-3.5 w-3.5" aria-hidden />
              {t(`copy.action.${action}`)}
            </button>
          ))}
          {toast ? (
            <span
              role="status"
              data-testid="copy-toast"
              className="text-xs text-neutral-600 dark:text-neutral-300"
            >
              {toast}
            </span>
          ) : null}
        </div>
        {open ? (
          <div
            data-testid="duplicate-panel"
            className="mt-3 grid gap-2 border-t border-neutral-200/70 pt-3 text-xs dark:border-neutral-700/60"
          >
            <p className="font-medium">{t('duplicate.title')}</p>
            <p className="text-neutral-600 dark:text-neutral-300">{t(duplicateHelpKey(kind))}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="font-medium">{t('duplicate.copied')}</p>
                <ul className="mt-1 list-disc ps-4">
                  {DUPLICATE_COPIED.map((item) => (
                    <li key={item}>{t(`duplicate.item.${item}`)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium">{t('duplicate.not-copied')}</p>
                <ul className="mt-1 list-disc ps-4">
                  {DUPLICATE_NOT_COPIED.map((item) => (
                    <li key={item}>{t(`duplicate.item.${item}`)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={withChildren}
                onChange={(e) => setWithChildren(e.target.checked)}
              />
              {t('duplicate.children')}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                className={BUTTON}
                disabled={busy}
                onClick={() => void duplicate()}
              >
                {t('duplicate.confirm')}
              </button>
              <button type="button" className={BUTTON} onClick={() => setOpen(false)}>
                {t('duplicate.cancel')}
              </button>
            </div>
            {error ? (
              <p dir="auto" role="alert" className="text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </MotionSurface>
  )
}
