'use client'
import React from 'react'
import type { CellValue } from '@learning-hub/core/databases/types'

/** How a rollup value reads as text. A list joins, an object (a date) is shown by its start. */
export function rollupText(value: CellValue | undefined): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') {
    const start = (value as { start?: unknown }).start
    return typeof start === 'string' ? start : ''
  }
  return String(value)
}

/**
 * A rollup cell (PRM-036 rule 2 and the UI note).
 *
 * When the value was computed over fewer rows than the owner would see, the cell keeps the reader's
 * own number and says so: a dotted underline and the tooltip `Calculated from rows you can see`. It
 * never shows the owner's number and never a count of what was withheld, because that count is the
 * leak this whole rule exists to prevent.
 *
 * A formula whose input is a row the reader cannot open arrives here as an error state and reads
 * `Restricted input` - not zero, which somebody could plan on.
 */
export function RollupCell({
  value,
  partial,
  restricted,
}: {
  value: CellValue | undefined
  partial: boolean
  /** True when the computation read a row this reader cannot open. */
  restricted?: boolean
}) {
  if (restricted) {
    return (
      <span
        data-rollup-restricted=""
        dir="auto"
        title="This calculation uses rows you cannot open"
        className="block min-h-6 w-full break-words py-1 font-mono text-rose-700 dark:text-rose-300"
      >
        Restricted input
      </span>
    )
  }
  const text = rollupText(value)
  return (
    <span
      data-rollup-partial={partial ? '' : undefined}
      dir="auto"
      title={partial ? 'Calculated from rows you can see' : undefined}
      className={`block min-h-6 w-full break-words py-1 ${
        partial ? 'underline decoration-dotted decoration-1 underline-offset-4' : ''
      }`}
    >
      {text}
    </span>
  )
}
