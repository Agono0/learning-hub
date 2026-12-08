'use client'

/**
 * Find on one page (DSG-9801). The box searches the words already on the page, jumps to
 * the first match as the user types, and closes leaving the page exactly as it was: it never
 * edits a match and never searches another page.
 */
import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import type { Block } from '@learning-hub/core/blocks'
import {
  findInPage,
  stepMatch,
  type PageFind,
  type PageTextMatch,
} from '@learning-hub/core/blocks/long-page'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function PageFindBox({
  blocks,
  onJump,
  onClose,
}: {
  blocks: readonly Block[]
  onJump?: (match: PageTextMatch, find: PageFind) => void
  onClose?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const find = useMemo(() => findInPage(blocks, query), [blocks, query])
  const jump = (index: number) => {
    setAt(index)
    const match = find.matches[index]
    if (match) onJump?.(match, find)
  }
  return (
    <GlassPanel
      radius={16}
      dir={dir}
      role="search"
      className="flex items-center gap-2 px-3 py-2"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose?.()
        }
        if (event.key === 'Enter' && find.count > 0) {
          event.preventDefault()
          jump(stepMatch(find.count, at, event.shiftKey ? -1 : 1))
        }
      }}
    >
      <input
        type="text"
        inputMode="search"
        autoFocus
        value={query}
        aria-label={t('designer.find.label')}
        placeholder={t('designer.find.placeholder')}
        onChange={(event) => {
          setQuery(event.target.value)
          const next = findInPage(blocks, event.target.value)
          setAt(0)
          if (next.matches[0]) onJump?.(next.matches[0], next)
        }}
        className="min-w-0 flex-1 bg-transparent text-sm text-body outline-none placeholder:text-tertiary focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
      />
      <span role="status" aria-live="polite" className="text-xs text-secondary">
        {query.length === 0
          ? ''
          : find.count === 0
            ? t('designer.find.none')
            : t('designer.find.count', { n: at + 1, total: find.count })}
      </span>
      <button
        type="button"
        aria-label={t('designer.find.previous')}
        disabled={find.count === 0}
        onClick={() => jump(stepMatch(find.count, at, -1))}
        className="grid h-9 w-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 disabled:opacity-40 dark:hover:bg-white/5"
      >
        <ChevronUp className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={t('designer.find.next')}
        disabled={find.count === 0}
        onClick={() => jump(stepMatch(find.count, at, 1))}
        className="grid h-9 w-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 disabled:opacity-40 dark:hover:bg-white/5"
      >
        <ChevronDown className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={t('designer.find.close')}
        onClick={() => onClose?.()}
        className="grid h-9 w-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </GlassPanel>
  )
}
