'use client'

/**
 * Selection handles and highlight ends on a bidirectional line (18/37 VRT-002).
 *
 * A selection is two logical offsets, not two screen positions. The handles sit on the visual ends
 * of those offsets, so dragging from the end of an Arabic line back to its start puts the start
 * handle on the right, and a highlight that crosses a direction change is drawn as more than one
 * piece, because one rectangle over an RTL run and an LTR run at once covers text the reader did
 * not select. Copying always returns the logical slice: the clipboard is the text, not what the
 * screen looked like.
 *
 * The bar appears over a selection inside the reader. "Highlight" saves it through the reading
 * highlights endpoint, which is the same row the highlights page lists.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  anchorFromSelection,
  copySelection,
  handleSides,
  selectionSegments,
} from '@learning-hub/core/reading/rtl-selection'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export interface ReaderSelectionBarProps {
  /** The chapter text the selection is anchored to, so offsets are logical and stable. */
  text: string
  /** Offsets where a line wraps in that text, so a segment never spans a wrap. */
  breaks?: readonly number[]
  onHighlight: (text: string) => void
  className?: string
}

export function ReaderSelectionBar({
  text,
  breaks = [],
  onHighlight,
  className,
}: ReaderSelectionBarProps) {
  const { t } = useReadingTranslator()
  const [selected, setSelected] = useState<{ start: number; end: number; text: string } | null>(
    null,
  )
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    const onSelectionChange = () => {
      if (typeof window === 'undefined') return
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setSelected(null)
        return
      }
      const raw = selection.toString().trim()
      if (raw === '') {
        setSelected(null)
        return
      }
      const at = text.indexOf(raw)
      if (at < 0) {
        setSelected(null)
        return
      }
      const anchor = anchorFromSelection(at, at + raw.length)
      setSelected({ start: anchor.start, end: anchor.end, text: raw })
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [text])

  const geometry = useMemo(() => {
    if (!selected) return null
    return {
      sides: handleSides(text, selected.start, selected.end),
      segments: selectionSegments(text, selected.start, selected.end, breaks),
    }
  }, [selected, text, breaks])

  const copy = useCallback(async () => {
    if (!selected) return
    const logical = copySelection(text, selected.start, selected.end)
    try {
      await navigator.clipboard.writeText(logical)
      setNotice({ ok: true, text: t('l6b.selection.notice.copied') })
    } catch {
      // A browser with no clipboard, no permission or no focus rejects the write; the notice is set
      // after it now, so the bar reports what happened instead of what was attempted.
      setNotice({ ok: false, text: t('l6b.selection.notice.copyFailed') })
    }
  }, [selected, text, t])

  if (!selected || !geometry) return null

  return (
    <div
      className={className}
      role="toolbar"
      aria-label={t('l6b.selection.label')}
      data-selection-bar
      data-start-side={geometry.sides.startSide}
      data-end-side={geometry.sides.endSide}
      data-segments={geometry.segments.length}
    >
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white/90 p-2 text-xs shadow-sm dark:border-(--hub-border) dark:bg-(--hub-panel)">
        <span className="text-secondary">
          {t('l6b.selection.characters', { count: selected.text.length })}
          {geometry.segments.length > 1
            ? ` · ${t('l6b.selection.pieces', { n: geometry.segments.length })}`
            : ''}
        </span>
        <button
          type="button"
          className="rounded-lg border border-neutral-300 px-2 py-1 dark:border-(--hub-border)"
          onClick={() => void copy()}
        >
          {t('l6b.selection.copy')}
        </button>
        <button
          type="button"
          className="rounded-lg border border-neutral-300 px-2 py-1 dark:border-(--hub-border)"
          onClick={() => {
            onHighlight(selected.text)
            setNotice({ ok: true, text: t('l6b.selection.notice.saved') })
          }}
        >
          {t('l6b.selection.highlight')}
        </button>
        {notice ? (
          <span
            className="text-tertiary"
            role="status"
            data-selection-notice={notice.ok ? 'copied' : 'failed'}
          >
            {notice.text}
          </span>
        ) : null}
      </div>
    </div>
  )
}
