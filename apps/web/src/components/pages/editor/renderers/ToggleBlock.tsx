'use client'

/**
 * Inactive-rendering of a toggle block in the live preview (BLK-044.1, BLK-044.3).
 *
 * The chevron flips the shared `props.open` (written back through `setSource`) on an editable
 * page. On a read-only page it only changes this reader's own view state, which lives in
 * `localStorage` and never leaves the device, so reading someone else's page does not change
 * their copy (BLK-044 acceptance). The body is drawn as Markdown; hidden bodies stay in the
 * source and are never deleted.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { resolveToggleOpen, setToggleOpen } from '@learning-hub/core/blocks/live-preview'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { Markdown } from '@/ui/Markdown'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export const TOGGLE_VIEW_STORAGE_KEY = 'lh.editor.toggle-view'

function readOverrides(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(TOGGLE_VIEW_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

function writeOverride(key: string, open: boolean): void {
  try {
    window.localStorage.setItem(
      TOGGLE_VIEW_STORAGE_KEY,
      JSON.stringify({ ...readOverrides(), [key]: open }),
    )
  } catch {
    // Storage can be full or blocked; the toggle still works for this render.
  }
}

export function ToggleBlock({ dir, meta, source, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [override, setOverride] = useState<boolean | undefined>(undefined)
  const viewKey = meta.kind === 'toggle' ? meta.viewKey : ''
  useEffect(() => {
    if (readOnly && viewKey !== '') setOverride(readOverrides()[viewKey])
    else setOverride(undefined)
  }, [readOnly, viewKey])
  const shared = meta.kind === 'toggle' ? meta.open : false
  const open = resolveToggleOpen(shared, readOnly ? override : undefined)
  const flip = useCallback(() => {
    if (readOnly) {
      setOverride(!open)
      writeOverride(viewKey, !open)
    } else setSource?.(setToggleOpen(source, !open))
  }, [readOnly, open, viewKey, setSource, source])
  if (meta.kind !== 'toggle') return null
  const bodyId = `toggle-body-${viewKey.replace(/[^\p{L}\p{N}]+/gu, '-')}`
  return (
    <div dir={dir} data-open={open ? 'true' : 'false'} className="py-0.5">
      <div className="flex items-start gap-1">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={t(open ? 'editor.render.toggle.collapse' : 'editor.render.toggle.expand')}
          className="mt-0.5 rounded p-0.5 text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel) h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            flip()
          }}
        >
          <ChevronRight
            aria-hidden
            className={cx(
              'size-4 transition-transform motion-reduce:transition-none rtl:-scale-x-100',
              open && 'rotate-90 rtl:rotate-90',
            )}
          />
        </button>
        <span className="min-w-0 flex-1">{meta.title}</span>
      </div>
      {open && (
        <div id={bodyId} className="ms-6 mt-1 text-sm">
          {meta.body.trim() === '' ? (
            <p className="text-secondary">{t('editor.render.toggle.empty')}</p>
          ) : (
            <Markdown>{meta.body}</Markdown>
          )}
        </div>
      )}
    </div>
  )
}

export default ToggleBlock
