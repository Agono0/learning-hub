'use client'

/**
 * Inactive-rendering of a bookmark card in the live preview (BLK-051.1, BLK-391, BLK-393, BLK-396).
 *
 * The card is one link: title, description and host. With no fetched title it is a plain link
 * card showing the host, never an error. The address is shown left to right inside right to
 * left text, and the link opens in a new tab without leaking the opener.
 */
import React from 'react'
import { ExternalLink } from 'lucide-react'
import { bookmarkMarkdown } from '@learning-hub/core/blocks/bookmark'
import { AddressForm } from './AddressForm'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export function BookmarkBlock({ dir, meta, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  if (meta.kind !== 'bookmark') return null
  if (meta.url === '') {
    if (readOnly) return <p className="text-sm text-secondary">{t('editor.render.card.empty')}</p>
    return (
      <AddressForm
        dir={dir}
        onSubmit={(raw) => {
          const next = bookmarkMarkdown(raw)
          if (next === null) return false
          setSource?.(next)
          return true
        }}
      />
    )
  }
  return (
    <a
      href={meta.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      dir={dir}
      aria-label={t('editor.render.bookmark.open', { title: meta.title })}
      onMouseDown={(e) => e.stopPropagation()}
      className="block rounded-xl border border-neutral-300 px-3 py-2 no-underline hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel)"
    >
      <span className={cx('flex items-center gap-1.5 text-sm font-semibold')}>
        <span className="min-w-0 flex-1 truncate">{meta.title}</span>
        <ExternalLink aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
      </span>
      {meta.description !== '' && (
        <span className="mt-0.5 line-clamp-2 block text-xs text-secondary">{meta.description}</span>
      )}
      <bdi dir="ltr" className="mt-1 block truncate text-xs text-secondary">
        {meta.host}
      </bdi>
      {!meta.fetched && <span className="sr-only">{t('editor.render.bookmark.plain')}</span>}
    </a>
  )
}

export default BookmarkBlock
