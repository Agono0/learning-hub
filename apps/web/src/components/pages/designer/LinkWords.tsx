'use client'

/**
 * A block's words, with its links drawn as words (spec 06.99, DSG-10001 and DSG-10003).
 *
 * A link is underlined in the app's link colour and is never a card, a preview or a title taken
 * from the site: the app reads nothing behind an address. In a reader's copy a press opens the
 * address in a new tab of the reader's own browser and the page stays where it was. In the editor a
 * press only shows the address in one line, because a press there puts the cursor in the words.
 *
 * `dir="auto"` on the link itself keeps an address left to right inside Arabic words, which is the
 * one place on a page where direction follows the text rather than the page.
 */
import React, { useState } from 'react'
import { LINK_REL, LINK_TARGET, safeHref } from '@learning-hub/core/blocks'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import type { Run } from '@learning-hub/core/blocks'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

export interface LinkWordsProps {
  runs: readonly Run[]
  /** `reader` opens a link on a press; `editor` shows its address instead. */
  mode: 'editor' | 'reader'
  className?: string
}

export function LinkWords({ runs, mode, className }: LinkWordsProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [shown, setShown] = useState<string | null>(null)

  return (
    <span className={cx('whitespace-pre-wrap break-words text-body', className)}>
      {runs.map((run, index) => {
        const href = safeHref(run.m?.href)
        if (run.ref)
          return (
            <span key={index}>
              {'title' in run.ref
                ? (run.ref.alias ?? run.ref.title)
                : 'name' in run.ref
                  ? run.ref.name
                  : 'iso' in run.ref
                    ? run.ref.iso
                    : 'tex' in run.ref
                      ? run.ref.tex
                      : 'char' in run.ref
                        ? run.ref.char
                        : run.t}
            </span>
          )
        if (href === null) return <span key={index}>{run.t}</span>
        const words = (
          <span dir="auto" className="underline decoration-1 underline-offset-2">
            {run.t}
          </span>
        )
        if (mode === 'reader')
          return (
            <a
              key={index}
              href={href}
              target={LINK_TARGET}
              rel={LINK_REL}
              dir="auto"
              className="text-(--ac-mid) underline decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
            >
              {run.t}
            </a>
          )
        return (
          <button
            key={index}
            type="button"
            dir="auto"
            onClick={(event) => {
              event.stopPropagation()
              setShown(shown === href ? null : href)
            }}
            aria-label={t('designer.links.showAddress', { address: href })}
            className="text-(--ac-mid) underline decoration-1 underline-offset-2 transition-colors duration-200 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
          >
            {words}
          </button>
        )
      })}
      {mode === 'editor' && shown !== null && (
        <span
          dir="ltr"
          className="mt-1 block overflow-x-auto whitespace-nowrap rounded-lg bg-neutral-900/5 px-2 py-1 text-xs text-secondary dark:bg-white/5"
        >
          {shown}
        </span>
      )}
    </span>
  )
}
