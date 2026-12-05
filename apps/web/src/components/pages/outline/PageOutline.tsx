'use client'
import React, { useDeferredValue, useMemo } from 'react'
import {
  activeOutlineIndex,
  extractOutline,
  type OutlineItem,
} from '@learning-hub/core/blocks/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

/**
 * Heading outline for the page editor (PR-A). Reads headings from the Markdown source with
 * the same rules the importer uses, marks the heading under the caret, and asks the editor
 * to scroll to a heading through `onJump`. It writes nothing and holds no document state.
 * Offsets in `OutlineItem` are UTF-16 indexes into `markdown`, so the editor can map them
 * directly. Indentation uses logical padding, so the list mirrors in RTL pages.
 */
export function PageOutline({
  markdown,
  caret = null,
  onJump,
  className = '',
}: {
  markdown: string
  /** Caret offset in `markdown`; null when the editor has no caret. */
  caret?: number | null
  onJump: (item: OutlineItem) => void
  className?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Typing stays responsive on long pages: the list may lag one render behind the text.
  const deferred = useDeferredValue(markdown)
  const items = useMemo(() => extractOutline(deferred), [deferred])
  const active = caret === null ? -1 : activeOutlineIndex(items, caret)
  return (
    <nav aria-label={t('editor.outline.title')} className={className}>
      <h2 className="text-sm font-medium">{t('editor.outline.title')}</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          {t('editor.outline.empty')}
        </p>
      ) : (
        <ol className="mt-2 space-y-0.5">
          {items.map((item) => {
            const label = item.text || t('editor.outline.untitled')
            return (
              <li key={`${item.index}:${item.start}`}>
                <button
                  type="button"
                  className={`min-h-11 w-full min-w-0 truncate rounded-lg pe-2 text-start text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-neutral-800 ${
                    item.index === active ? 'bg-neutral-100 font-medium dark:bg-neutral-800' : ''
                  }`}
                  style={{ paddingInlineStart: 8 + (item.level - 1) * 14 }}
                  aria-current={item.index === active ? 'location' : undefined}
                  aria-label={t('editor.outline.item', { level: item.level, text: label })}
                  onClick={() => onJump(item)}
                >
                  <span dir="auto">{label}</span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </nav>
  )
}
