'use client'

/**
 * Inactive-rendering of math in the live preview (PR-A, lane IDE): block
 * equations ($$) and inline ones through KaTeX, an existing dependency (the
 * kit Markdown renderer already ships rehype-katex). Pure: the tex comes from
 * the block meta, nothing is fetched or written. KaTeX output is its own
 * sanitized markup, the same content rehype-katex produces.
 */
import React, { useMemo } from 'react'
import katex from 'katex'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export function MathBlock({ meta, activate }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const result = useMemo(() => {
    if (meta.kind !== 'math') return null
    try {
      return {
        html: katex.renderToString(meta.tex, {
          displayMode: meta.display,
          throwOnError: false,
          strict: 'warn',
        }),
        error: false,
      }
    } catch {
      return { html: '', error: true }
    }
  }, [meta])
  if (meta.kind !== 'math' || result === null) return null
  if (result.error) {
    return (
      <div
        role="alert"
        onClick={activate}
        data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
        className="cursor-text rounded-xl border border-rose-300 px-3 py-2 text-sm dark:border-rose-500/40"
      >
        <p className="text-xs text-danger-text">{t('editor.render.math.error')}</p>
        <code className="mt-1 block whitespace-pre-wrap text-xs">{meta.tex}</code>
      </div>
    )
  }
  return (
    <div
      role="img"
      aria-label={t('editor.render.math.ariaLabel')}
      dir="ltr"
      onClick={activate}
      data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
      className={cx('cursor-text', meta.display && 'my-1 overflow-x-auto text-center')}
      // KaTeX markup (throwOnError: false), never raw user HTML.
      dangerouslySetInnerHTML={{ __html: result.html }}
    />
  )
}

export default MathBlock
