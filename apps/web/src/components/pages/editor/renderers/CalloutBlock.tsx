'use client'

/**
 * Inactive-rendering of a callout block in the live preview (PR-A, lane IDE).
 * Pure: reads the block's parsed meta and raw source, never fetches or writes.
 * Kind metadata (icon, tone, label key) comes from core so the editor core and
 * this renderer share one grammar.
 */
import React, { useState } from 'react'
import {
  CircleCheck,
  CircleHelp,
  Info,
  Lightbulb,
  OctagonAlert,
  Quote,
  StickyNote,
  TriangleAlert,
} from 'lucide-react'
import { CALLOUT_KIND_META, type CalloutKindMeta } from '@learning-hub/core/blocks/callouts'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { Markdown } from '@/ui/Markdown'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

const ICONS: Record<CalloutKindMeta['icon'], typeof Info> = {
  StickyNote,
  Info,
  Lightbulb,
  TriangleAlert,
  OctagonAlert,
  CircleHelp,
  Quote,
  CircleCheck,
}

const TONE_BOX: Record<CalloutKindMeta['tone'], string> = {
  neutral:
    'border-neutral-300 bg-neutral-50/60 dark:border-(--hub-border) dark:bg-(--hub-panel)/40',
  accent: 'border-indigo-300 bg-indigo-50/60 dark:border-indigo-500/40 dark:bg-indigo-500/10',
  success: 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/10',
  warning: 'border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/10',
  danger: 'border-rose-300 bg-rose-50/60 dark:border-rose-500/40 dark:bg-rose-500/10',
  violet: 'border-violet-300 bg-violet-50/60 dark:border-violet-500/40 dark:bg-violet-500/10',
  cyan: 'border-sky-300 bg-sky-50/60 dark:border-sky-500/40 dark:bg-sky-500/10',
}

const TONE_TEXT: Record<CalloutKindMeta['tone'], string> = {
  neutral: 'text-neutral-600 dark:text-secondary',
  accent: 'text-indigo-700 dark:text-indigo-300',
  success: 'text-emerald-700 dark:text-status-success-text',
  warning: 'text-amber-700 dark:text-status-warning-text',
  danger: 'text-rose-700 dark:text-danger-text',
  violet: 'text-violet-700 dark:text-violet-300',
  cyan: 'text-sky-700 dark:text-status-info-text',
}

export function CalloutBlock({ dir, meta, activate }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const foldable = meta.kind === 'callout' && (meta.fold === '+' || meta.fold === '-')
  // View state only: the marker in the source says where a callout starts, the reader may flip it
  // without writing to the page (a fold is never a save).
  const [open, setOpen] = useState(!(meta.kind === 'callout' && meta.fold === '-'))
  if (meta.kind !== 'callout') return null
  const info =
    CALLOUT_KIND_META[meta.calloutKind as keyof typeof CALLOUT_KIND_META] ?? CALLOUT_KIND_META.note
  const Icon = ICONS[info.icon]
  return (
    <div
      role="note"
      dir={dir}
      onClick={activate}
      data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
      className={cx('cursor-text rounded-xl border px-3 py-2', TONE_BOX[info.tone])}
    >
      <p className={cx('flex items-center gap-1.5 text-xs font-semibold', TONE_TEXT[info.tone])}>
        <Icon className="size-4 shrink-0" aria-hidden />
        <span>{t(info.labelKey)}</span>
        {meta.title !== '' && <span className="text-body">{meta.title}</span>}
        {foldable && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={t(open ? 'editor.render.callout.collapse' : 'editor.render.callout.expand')}
            onClick={(e) => {
              e.stopPropagation()
              setOpen((v) => !v)
            }}
            className="ms-auto rounded px-1.5 py-0.5 text-xs hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span
              aria-hidden
              className={cx(
                'inline-block transition-transform',
                !open && 'ltr:-rotate-90 rtl:rotate-90',
              )}
            >
              ▾
            </span>
          </button>
        )}
      </p>
      {open && meta.body.trim() !== '' && (
        <div className="mt-1 text-sm">
          <Markdown>{meta.body}</Markdown>
        </div>
      )}
    </div>
  )
}

export default CalloutBlock
