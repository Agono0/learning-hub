'use client'

/**
 * A block that holds a short piece of code (DSG-14400..14404). The text exactly as written, in a
 * fixed width face, always left to right, with a long line cut at the block's edge rather than
 * wrapped. A copy gives the whole text as plain text, cut part included, with nothing added. The
 * app never runs the text, never colours it, never guesses a language and never adds line numbers.
 */
import React, { useState } from 'react'
import { writeClipboardText } from '@/lib/clipboard'

import {
  CODE_COPY_KEY,
  CODE_LABEL_KEY,
  CODE_LIMIT_KEY,
  CODE_MAX_CHARS,
  clampCode,
  codeCopyText,
  codeLimitNotice,
  codeView,
} from '@learning-hub/core/blocks/code'
import { cx } from '@/ui/cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

export function CodeBlock({
  text,
  locale,
  editable = false,
  onChange,
}: {
  text: string | null
  /** The page's own language, for the two controls around the block. */
  locale: string
  editable?: boolean
  onChange?: (text: string) => void
}) {
  const { t } = useAppTranslator(locale)
  const [copyFailed, setCopyFailed] = useState(false)
  const view = codeView({ text })
  const limit = codeLimitNotice(text ?? '')

  async function copy() {
    const ok = await writeClipboardText(codeCopyText(view.text))
    setCopyFailed(!ok)
    if (!ok) window.setTimeout(() => setCopyFailed(false), 3000)
  }

  return (
    <div data-code-block className="relative">
      <pre
        dir={view.dir}
        aria-label={t(CODE_LABEL_KEY)}
        className={cx(
          'min-h-[1.5rem] rounded-xl bg-neutral-900/[0.04] px-2 py-1.5 text-sm leading-relaxed whitespace-pre',
          'font-mono text-body dark:bg-white/[0.06]',
          editable ? 'overflow-x-auto' : 'overflow-hidden',
        )}
      >
        {editable ? (
          <textarea
            value={text ?? ''}
            aria-label={t(CODE_LABEL_KEY)}
            dir={view.dir}
            spellCheck={false}
            onChange={(event) => onChange?.(clampCode(event.target.value))}
            data-code-field
            className="block min-h-[3rem] w-full resize-y bg-transparent font-mono text-sm text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
          />
        ) : (
          <code data-code-text className="block font-mono">
            {view.text}
          </code>
        )}
      </pre>
      <div className="mt-1 flex items-center gap-2 print:hidden">
        {view.text !== null && (
          <button
            type="button"
            onClick={copy}
            data-code-copy
            className="rounded-lg px-1.5 py-0.5 text-11 text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t(CODE_COPY_KEY)}
          </button>
        )}
        {copyFailed && (
          <span role="status" className="text-11 text-rose-700 dark:text-rose-400">
            {t('common.copy.failed')}
          </span>
        )}
        {limit && (
          <span data-code-limit className="text-11 text-tertiary">
            {t(CODE_LIMIT_KEY, { max: CODE_MAX_CHARS })}
          </span>
        )}
      </div>
    </div>
  )
}
