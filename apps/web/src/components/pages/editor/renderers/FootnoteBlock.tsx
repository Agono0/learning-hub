'use client'

/**
 * Inactive-rendering of a footnote definition block (`[^label]: body`) in the
 * live preview (PR-A, lane IDE). Pure: the label and body come from the block
 * meta. Cross-block numbering is the editor core's job; this entry shows the
 * label exactly as written, like Obsidian does for named notes.
 */
import React from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { Markdown } from '@/ui/Markdown'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export function FootnoteBlock({ dir, meta, activate }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  if (meta.kind !== 'footnote') return null
  return (
    <div
      dir={dir}
      onClick={activate}
      data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
      aria-label={t('editor.render.footnote.label', { label: meta.label })}
      className="flex cursor-text items-baseline gap-1.5 border-t border-neutral-200/70 pt-1 text-xs text-tertiary dark:border-(--hub-border)"
    >
      <sup aria-hidden className="font-semibold">
        {meta.label}
      </sup>
      <div className="min-w-0 flex-1">
        <Markdown>{meta.body}</Markdown>
      </div>
    </div>
  )
}

export default FootnoteBlock
