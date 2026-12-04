'use client'
import React from 'react'
import { clampLabel, initialsOf, labelFits } from '@learning-hub/core/collab-presence'
import type { Translate } from './PresenceStack'
import type { RemoteCursor } from './useRemoteCursors'
import { MotionSurface } from '@/motion'
import './collab-lane-catalogs'

/**
 * Who else has the caret in this row. A colored bar on the row's inline-start edge and a name label on
 * its inline-end edge, so both mirror under RTL. The label shrinks to initials when the row is narrow.
 * The caret position inside the row is not drawn; the label says the person is here.
 */
export function RowCursors({
  cursors,
  self,
  rowWidthPx,
  t,
}: {
  cursors: readonly RemoteCursor[]
  self: string
  rowWidthPx: number
  t: Translate
}) {
  const others = cursors.filter((c) => c.userId !== self)
  if (others.length === 0) return null
  return (
    <MotionSurface id="collab.row-cursors" as="div" className="contents">
      <span
        aria-hidden="true"
        data-testid="row-cursor-bar"
        style={{ backgroundColor: others[0]!.color }}
        className="pointer-events-none absolute inset-y-0 -start-2 w-0.5 rounded-full"
      />
      <span className="pointer-events-none absolute -top-2 end-0 flex gap-1" dir="auto">
        {others.map((c) => {
          const label = clampLabel(c.userId)
          const fits = labelFits(rowWidthPx / others.length, label)
          return (
            <span
              key={`${c.userId}`}
              data-testid={`row-cursor-${c.userId}`}
              role="img"
              aria-label={t('collab.cursor.here', { name: c.userId })}
              style={{ backgroundColor: c.color }}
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
