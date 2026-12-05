/**
 * Tag chip (spec 04.02 PGS-041 rule 6, PGS-050). A live chip shows the tag
 * name with its registry color as a dot (the dot carries the color so the text
 * keeps theme contrast). A dead chip means the typed tag no longer exists: it
 * is a warning, with a text marker so color is never the only signal, and the
 * query still ran its other filters.
 */
import React from 'react'
import { AlertTriangle, Hash } from 'lucide-react'
import type { TagChip as TagChipModel } from '@learning-hub/core/search/tag-chips'
import { cx } from '@/ui/cx'

export function TagChip({
  chip,
  deadLabel,
  className,
}: {
  chip: TagChipModel
  /** Localized "deleted tag" explanation, used as the warning chip's accessible name. */
  deadLabel: string
  className?: string
}) {
  const base =
    'inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium'
  if (chip.status === 'dead') {
    return (
      <span
        role="status"
        data-tag-chip="dead"
        title={deadLabel}
        className={cx(
          base,
          'border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-200',
          className,
        )}
      >
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
        <span className="truncate" dir="auto">
          {chip.value}
        </span>
        <span className="sr-only">{deadLabel}</span>
      </span>
    )
  }
  return (
    <span
      data-tag-chip="live"
      className={cx(
        base,
        'border-black/10 bg-black/5 text-secondary dark:border-white/10 dark:bg-white/10',
        className,
      )}
    >
      {chip.color ? (
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: chip.color }}
          aria-hidden
        />
      ) : (
        <Hash className="h-3 w-3 shrink-0 text-faint" aria-hidden />
      )}
      <span className="truncate" dir="auto">
        {chip.name}
      </span>
    </span>
  )
}
