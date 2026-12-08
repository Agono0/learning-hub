'use client'
import React, { useState } from 'react'
import { archivedPageList, pageArchive } from '@learning-hub/core/pages/archive'
import { formatDay } from '@learning-hub/core/blocks/date'
import type { Page } from '@learning-hub/core/pages/types'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** The day a page was archived, as the calendar day the person saw, in the shape the app stores days. */
export function archiveDay(archivedAt: number): string {
  const at = new Date(archivedAt)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`
}

/** No main-screen count; archived search is by name, newest archive day first. */
export function ArchivedPageList({
  pages,
  onOpen,
  onRestore,
}: {
  pages: readonly Page[]
  onOpen: (id: string) => void
  onRestore: (id: string) => Promise<void>
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const visible = archivedPageList(pages, query)
  return (
    <GlassPanel
      radius={18}
      dir={dir}
      className="space-y-3 p-4"
      aria-label={t('designer.archive.title')}
    >
      <h2 className="text-sm font-medium text-body">{t('designer.archive.title')}</h2>
      <p className="text-xs text-secondary">{t('designer.archive.help')}</p>
      <input
        type="search"
        aria-label={t('designer.archive.search')}
        placeholder={t('designer.archive.search')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm text-body focus:ring-2 focus:ring-(--ac-mid) dark:border-(--hub-border)"
      />
      <ul>
        {visible.map((page) => (
          <li key={page.id} className="flex items-center gap-2 rounded-xl px-2 py-1">
            <button
              type="button"
              className="min-w-0 flex-1 rounded-lg px-2 py-2 text-start focus-visible:ring-2 focus-visible:ring-(--ac-mid)"
              onClick={() => onOpen(page.id)}
            >
              <span className="block break-words text-sm text-body">{page.title}</span>
              <time
                dateTime={new Date(pageArchive(page)!.archivedAt).toISOString()}
                className="text-xs text-secondary"
              >
                {/* The same formatter the page's own header line uses, so one screen shows one format. */}
                {formatDay(archiveDay(pageArchive(page)!.archivedAt), locale) ??
                  archiveDay(pageArchive(page)!.archivedAt)}
              </time>
            </button>
            {!page.locked && (
              <button
                type="button"
                disabled={pending !== null}
                className="rounded-xl px-3 py-2 text-sm text-body focus-visible:ring-2 focus-visible:ring-(--ac-mid) disabled:opacity-50"
                onClick={async () => {
                  setPending(page.id)
                  setFailed(false)
                  try {
                    await onRestore(page.id)
                  } catch {
                    setFailed(true)
                  } finally {
                    setPending(null)
                  }
                }}
              >
                {t('designer.archive.restore')}
              </button>
            )}
          </li>
        ))}
      </ul>
      {visible.length === 0 && (
        <p className="text-sm text-secondary">{t('designer.archive.empty')}</p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-danger-text">
          {t('designer.archive.failed')}
        </p>
      )}
    </GlassPanel>
  )
}
