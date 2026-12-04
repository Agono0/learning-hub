'use client'

/**
 * One line of a text block, with links (spec 06.99, DSG-10000 and DSG-9703-style line editing).
 *
 * The block's words are runs, so a link is a mark on part of the line rather than a block of its
 * own. While the line has focus it is a plain field: typing rewrites the words through `spliceRuns`,
 * which keeps every mark outside what the user changed, so editing a link's words keeps its address.
 * A paste of one web address becomes a link; a paste of anything else, or the fifty-first link, lands
 * as words with one line saying why.
 *
 * When the line does not have focus it draws through LinkWords, which is also how a reader sees it.
 * The placeholder for an empty block lives in the field itself, so it is never saved as content.
 */
import React, { useEffect, useRef, useState } from 'react'
import {
  MAX_LINKS_PER_BLOCK,
  pasteIntoRuns,
  spliceRuns,
  toPlainText,
  type Run,
  type Runs,
} from '@learning-hub/core/blocks'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { LinkWords } from './LinkWords'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

export interface BlockTextLineProps {
  runs: readonly Run[]
  /** Accessible name for the line, for example "Text block". */
  label: string
  placeholder?: string
  readOnly?: boolean
  /** `reader` opens links on a press; `editor` shows the address instead. */
  mode?: 'editor' | 'reader'
  onChange?: (runs: Runs) => void
}

export function BlockTextLine({
  runs,
  label,
  placeholder,
  readOnly = false,
  mode = 'editor',
  onChange,
}: BlockTextLineProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const input = useRef<HTMLInputElement | null>(null)
  const caret = useRef<number | null>(null)
  const [active, setActive] = useState(false)
  const [refused, setRefused] = useState(false)
  const plain = toPlainText(runs)

  // A paste moves the caret by the length of what landed, which is only known after the write.
  useEffect(() => {
    if (caret.current === null || !input.current) return
    const at = caret.current
    caret.current = null
    input.current.setSelectionRange(at, at)
  }, [plain])

  if (readOnly)
    return (
      <div className="min-w-0 flex-1 px-1 py-1.5 text-sm" aria-label={label}>
        {plain.length === 0 ? null : <LinkWords runs={runs} mode={mode} />}
      </div>
    )

  if (!active)
    return (
      <div
        role="textbox"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            setActive(true)
            requestAnimationFrame(() => input.current?.focus())
          }
        }}
        onClick={() => {
          setActive(true)
          requestAnimationFrame(() => input.current?.focus())
        }}
        className="min-w-0 flex-1 cursor-text rounded-xl px-1 py-1.5 text-start text-sm focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
        aria-label={label}
      >
        {plain.length === 0 ? (
          <span className="text-tertiary">{placeholder ?? ''}</span>
        ) : (
          <LinkWords runs={runs} mode={mode} />
        )}
      </div>
    )

  return (
    <div className="min-w-0 flex-1">
      <input
        ref={input}
        type="text"
        value={plain}
        aria-label={label}
        placeholder={placeholder}
        autoFocus
        onBlur={() => {
          setActive(false)
          setRefused(false)
        }}
        onChange={(event) => {
          setRefused(false)
          onChange?.(spliceRuns(runs, event.target.value))
        }}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData('text/plain')
          if (pasted.length === 0) return
          event.preventDefault()
          const from = event.currentTarget.selectionStart ?? plain.length
          const to = event.currentTarget.selectionEnd ?? from
          const outcome = pasteIntoRuns(runs, from, to, pasted)
          const next = toPlainText(outcome.runs)
          caret.current = from + next.length - (plain.length - (to - from))
          setRefused(outcome.kind === 'link-cap')
          onChange?.(outcome.runs)
        }}
        className={cx(
          'w-full rounded-xl bg-transparent px-1 py-1.5 text-sm text-body outline-none placeholder:text-tertiary focus-visible:ring-2 focus-visible:ring-(--ac-mid)',
        )}
      />
      {refused && (
        <p role="alert" className="px-1 text-xs text-secondary">
          {t('designer.links.full', { max: String(MAX_LINKS_PER_BLOCK) })}
        </p>
      )}
    </div>
  )
}
