'use client'

import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { copyPageChoices, type CopyPageChoice } from '@learning-hub/core/blocks/copy'
import { useStoredSetting } from '@/lib/settings-store'

/** The caller supplies only pages from the active workspace, with editability resolved. */
export function CopyBlockPagePicker({
  pages,
  currentPageId,
  onCopy,
  onClose,
  onCreatePage,
}: {
  pages: readonly CopyPageChoice[]
  currentPageId: string
  onCopy: (targetId: string) => Promise<void>
  onClose: () => void
  onCreatePage?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const choices = copyPageChoices(pages, query)
  return (
    <section
      dir={dir}
      className="panel space-y-3"
      aria-label={t('designer.copy.title')}
      aria-busy={pending}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-body">{t('designer.copy.title')}</h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl px-3 py-2 text-sm text-secondary focus-visible:ring-2 focus-visible:ring-(--ac-mid)"
        >
          {t('designer.copy.close')}
        </button>
      </div>
      <input
        type="search"
        aria-label={t('designer.copy.search')}
        placeholder={t('designer.copy.search')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm text-body focus:ring-2 focus:ring-(--ac-mid) dark:border-(--hub-border)"
      />
      <ul>
        {choices.map((page) => (
          <li key={page.id}>
            <button
              type="button"
              disabled={pending}
              onClick={async () => {
                setPending(true)
                setError(false)
                try {
                  await onCopy(page.id)
                  onClose()
                } catch {
                  setError(true)
                } finally {
                  setPending(false)
                }
              }}
              className="w-full rounded-xl px-3 py-2 text-start text-sm text-body transition-colors hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) disabled:opacity-50 dark:hover:bg-white/5"
            >
              {page.title}
              <span className="ms-2 text-xs text-secondary">
                {page.id === currentPageId ? t('designer.copy.current') : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {choices.length === 0 && <p className="text-sm text-secondary">{t('designer.copy.empty')}</p>}
      {pages.filter((page) => page.editable).length <= 1 && onCreatePage && (
        <button
          type="button"
          onClick={onCreatePage}
          className="rounded-xl px-3 py-2 text-sm text-body focus-visible:ring-2 focus-visible:ring-(--ac-mid)"
        >
          {t('designer.copy.create')}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger-text">
          {t('designer.copy.failed')}
        </p>
      )}
    </section>
  )
}
