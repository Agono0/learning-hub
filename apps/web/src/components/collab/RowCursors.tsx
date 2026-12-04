'use client'
import React from 'react'
import { clampLabel, initialsOf, labelFits } from '@learning-hub/core/collab-presence'
import type { Translate } from './PresenceStack'
import type { RemoteCursor } from './useRemoteCursors'
import { MotionSurface } from '@/motion'
import { cursorViews } from '@learning-hub/core/editor/index'

/**
 * Who else has the caret in this row. A colored bar on the row's inline-start edge and a name label on
 * its text-direction edge (COL-1211), so both mirror under RTL. The label shrinks to initials when the
 * row is narrow, hides after three seconds without movement, and two cursors at one offset sit two
 * pixels apart. A selection draws as one thin strip per direction run, all in the person's color.
 */
export function RowCursors({
  cursors,
  self,
  rowWidthPx,
  text,
  nowMs,
  t,
}: {
  cursors: readonly RemoteCursor[]
  self: string
  rowWidthPx: number
  /** The row's text: it sets the label side and the selection pieces. */
  text: string
  nowMs: number
  t: Translate
}) {
  const others = cursors.filter((c) => c.userId !== self)
  if (others.length === 0) return null
  const uiDirection =
    typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
  const views = cursorViews(others, text, nowMs, uiDirection)
  return (
    <MotionSurface id="collab.row-cursors" as="div" className="contents">
      <span
        aria-hidden="true"
        data-testid="row-cursor-bar"
        style={{ backgroundColor: others[0]!.color }}
        className="pointer-events-none absolute inset-y-0 -start-2 w-0.5 rounded-full"
      />
      {views.map((view, index) => {
        const c = others[index]!
        return view.pieces.length === 0 ? null : (
          <span
            key={`sel-${c.userId}`}
            aria-hidden="true"
            data-testid={`row-selection-${c.userId}`}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5"
          >
            {view.pieces.map((piece) => (
              <span
                key={`${piece.start}-${piece.end}`}
                data-direction={piece.direction}
                style={{
                  backgroundColor: c.color,
                  insetInlineStart: `${(piece.start / Math.max(1, view.length)) * 100}%`,
                  width: `${((piece.end - piece.start) / Math.max(1, view.length)) * 100}%`,
                }}
                className="absolute inset-y-0 opacity-60"
              />
            ))}
          </span>
        )
      })}
      <span
        className={`pointer-events-none absolute -top-2 flex gap-1 ${views[0]?.side === 'end' ? 'end-0' : 'start-0'}`}
        dir="auto"
      >
        {others.map((c, index) => {
          const view = views[index]!
          if (!view.showLabel) return null
          const label = clampLabel(c.userId)
          const fits = labelFits(rowWidthPx / others.length, label)
          return (
            <span
              key={`${c.userId}`}
              data-testid={`row-cursor-${c.userId}`}
              data-side={view.side}
              role="img"
              aria-label={t('collab.cursor.here', { name: c.userId })}
              style={{
                backgroundColor: c.color,
                transform: `translateX(${uiDirection === 'rtl' ? -view.dx : view.dx}px)`,
              }}
              className="rounded px-1 text-10 font-semibold leading-4 text-white"
            >
              <span dir="auto">{fits ? label : initialsOf(c.userId)}</span>
            </span>
          )
        })}
      </span>
    </MotionSurface>
  )
}
