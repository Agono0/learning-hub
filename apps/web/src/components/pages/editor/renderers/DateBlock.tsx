'use client'

/**
 * Inactive-rendering of a date block in the live preview (BLK-378, BLK-385).
 *
 * The day is drawn in the page language by the same core view the designer uses, with no
 * weekday, no time and no empty-state line. An editable page reuses the designer's picker so
 * the day is chosen in one way everywhere and written back as the block's `props.day`; a
 * read-only page shows the day only. An empty block on a read-only page draws nothing.
 */
import React from 'react'
import { dateBlockView } from '@learning-hub/core/blocks/date'
import { setDateLineDay } from '@learning-hub/core/blocks/date-line'
import { useStoredSetting } from '@/lib/settings-store'
import { DateBlock as DatePicker } from '../../designer/DateBlock'
import type { BlockRenderProps } from '../contract'

export function EditorDateBlock({ meta, source, readOnly, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  if (meta.kind !== 'date') return null
  if (!readOnly && setSource) {
    return (
      <div onMouseDown={(e) => e.stopPropagation()}>
        <DatePicker
          day={meta.day}
          locale={locale}
          onChange={(day) => setSource(setDateLineDay(source, day))}
        />
      </div>
    )
  }
  const view = dateBlockView({ day: meta.day, locale })
  if (view.text === null) return null
  return (
    <time dateTime={view.day ?? undefined} dir={view.dir} className="text-sm">
      {view.text}
    </time>
  )
}

export default EditorDateBlock
