'use client'

/**
 * Inactive-rendering of a column list in the live preview (BLK-060.1, BLK-060.3, BLK-060.4).
 *
 * Columns sit side by side from 600 px up and stack in reading order below it. The DOM order is
 * the logical order, so RTL mirrors the visual order through the flex direction and never
 * reorders the content. Between neighbours a keyboard and pointer operable separator resizes
 * the pair (arrow keys move 5 percent, nothing goes under 15 percent); it writes the new
 * ratios back through `setSource` and is absent on read-only pages.
 */
import React, { useRef } from 'react'
import {
  COLUMN_MIN_RATIO,
  columnBodyLineOffset,
  resizeColumns,
  setColumnBodyKeepingShape,
  setColumnRatios,
} from '@learning-hub/core/blocks/columns'
import { replaceSegmentText, splitSegments } from '@learning-hub/core/blocks/live-preview'
import { Markdown } from '@/ui/Markdown'
import { SegmentView } from '../SegmentView'
import { useStoredSetting } from '@/lib/settings-store'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

const STEP = 0.05

export function ColumnsBlock({
  dir,
  meta,
  source,
  readOnly,
  setSource,
  activate,
  renderers,
}: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const box = useRef<HTMLDivElement>(null)
  if (meta.kind !== 'columns') return null
  const ratios = meta.columns.map((c) => c.ratio)
  /**
   * Where a nested segment's own line starts in the block's source, so a click on it puts the caret
   * on that block rather than at the end of the column list (#4733). Null when the line has no
   * offset in the source, and then the click is left to the container as it was before.
   */
  const atLine = (body: string, start: number, column: number): number | null =>
    columnBodyLineOffset(source, column, body.slice(0, start).split('\n').length - 1)
  const commit = (next: number[]) => setSource?.(setColumnRatios(source, next))
  const drag = (index: number, e: React.PointerEvent<HTMLDivElement>) => {
    const width = box.current?.getBoundingClientRect().width ?? 0
    if (width <= 0) return
    e.preventDefault()
    const startX = e.clientX
    const sign = dir === 'rtl' ? -1 : 1
    const move = (ev: PointerEvent) =>
      commit(resizeColumns(ratios, index, (sign * (ev.clientX - startX)) / width))
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
  }
  return (
    <div
      ref={box}
      dir={dir}
      role="group"
      aria-label={t('editor.render.columns.group', { count: meta.columns.length })}
      className="my-1 flex flex-col gap-3 min-[600px]:flex-row min-[600px]:gap-0"
    >
      {meta.columns.map((c, i) => (
        <React.Fragment key={i}>
          <div
            role="region"
            aria-label={t('editor.render.columns.column', { n: String(i + 1) })}
            data-ratio={c.ratio}
            style={{ '--col-grow': c.ratio * 1000 } as React.CSSProperties}
            className="min-w-0 text-sm min-[600px]:flex-[var(--col-grow)_1_0%] min-[600px]:px-2"
          >
            {c.body.trim() === '' ? (
              <p className="text-secondary">{t('editor.render.columns.empty')}</p>
            ) : (
              <div className="space-y-1">
                {/* No renderer map (a print or export caller that never had one) draws the body
                    as Markdown, which is what every caller did before this. A nested block that
                    vanished because the map was missing would be worse than a plain preview. */}
                {renderers === null ? (
                  <Markdown>{c.body}</Markdown>
                ) : (
                  splitSegments(c.body).map((segment) => (
                    <div
                      key={segment.index}
                      // A click on a block inside a column edits that block, not the container (#4733):
                      // the caret goes to that block's own line in the column list's source, and the
                      // container's own click handler never sees it. A click on one of the block's own
                      // controls is left alone - the renderers that own one stop the event themselves,
                      // and this guard covers the rest.
                      onMouseDown={(event) => {
                        const target = event.target as HTMLElement
                        if (
                          target.closest(
                            'input, textarea, select, button, a, label, [contenteditable="true"]',
                          )
                        )
                          return
                        const at = atLine(c.body, segment.start, i)
                        if (at === null) return
                        event.preventDefault()
                        event.stopPropagation()
                        activate(at)
                      }}
                    >
                      <SegmentView
                        segment={segment}
                        dir={dir}
                        renderers={renderers}
                        // A block inside a column edits itself, not the container (#4733): it gets the
                        // page's own read-only state, so on an editable page its date picker, media
                        // form, toggle, table cells and nested containers are live, and on a read-only
                        // page every one of them is off. The one writer stays this column's `setText`:
                        // it rewrites that one segment of the column body and that column's lines in the
                        // block source, and leaves every other byte alone.
                        readOnly={readOnly}
                        placeholder=""
                        taskLabel={t('editor.core.task.toggle')}
                        activate={(inner) => {
                          const at = atLine(c.body, segment.start, i)
                          if (at === null) activate(inner)
                          else activate(at + (inner ?? 0))
                        }}
                        taskCheckboxEditable={!readOnly && setSource !== undefined}
                        setText={(next) => {
                          // Refused when the write would change what the list parses to: the column
                          // would no longer be the column this block is drawing.
                          const written = setColumnBodyKeepingShape(
                            source,
                            i,
                            replaceSegmentText(c.body, segment.index, next),
                          )
                          if (written !== null) setSource?.(written)
                        }}
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          {!readOnly && i < meta.columns.length - 1 && (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label={t('editor.render.columns.resize', { n: String(i + 1) })}
              aria-valuemin={Math.round(COLUMN_MIN_RATIO * 100)}
              aria-valuemax={Math.round((ratios[i]! + ratios[i + 1]! - COLUMN_MIN_RATIO) * 100)}
              aria-valuenow={Math.round(ratios[i]! * 100)}
              className="hidden w-1 shrink-0 cursor-col-resize rounded bg-neutral-200 hover:bg-indigo-400 focus-visible:bg-indigo-500 min-[600px]:block dark:bg-neutral-700"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => drag(i, e)}
              onKeyDown={(e) => {
                const grow = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
                const shrink = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
                if (e.key !== grow && e.key !== shrink) return
                e.preventDefault()
                commit(resizeColumns(ratios, i, e.key === grow ? STEP : -STEP))
              }}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  )
}

export default ColumnsBlock
