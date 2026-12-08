/**
 * ImportRejections: why an import dropped cards, in the learner's own file order (spec 17.70, IRS-001
 * rule 8).
 *
 * The count alone was useless: a file with forty rejected cards told you nothing about whether one
 * format was broken or forty unrelated rows were. This lists what the API sent — the first 20 refusals
 * with the validator's own words — and says plainly when there were more, because a list that quietly
 * stops at twenty reads as a complete list.
 *
 * Presentational on purpose: it takes rows and the two label strings it needs, so it can be rendered in
 * a test without a translator or a store, and so the words stay in the lane's i18n catalog rather than
 * in the component. It never builds a reason of its own; an empty row would mean the API sent one.
 */
import React from 'react'
import { MotionSurface } from '@/motion/MotionSurface'

export interface ImportRejectionRow {
  /** 1-based position of the card in the file the learner imported. */
  index: number
  reason: string
  /** The issue codes behind the refusal, when the validator supplied them. */
  codes?: string[]
  /** The field path of the first issue that named one, so a coded label can point at the field. */
  path?: string
}

export function ImportRejections({
  rejections,
  truncated = false,
  total,
  title,
  moreLabel,
  reasonFieldLabel,
  reasonWholeLabel,
  reasonUnknownLabel,
  className,
}: {
  rejections: ImportRejectionRow[]
  /** True when the server had more refusals than it sent reasons for. */
  truncated?: boolean
  /** How many cards were refused in total; defaults to the rows shown. */
  total?: number
  title: string
  /** Label for the trailing "and N more" line, already translated. */
  moreLabel: string
  /**
   * Wording for a refusal that carries issue codes, in the reader's language, with the field named.
   * Absent means the row keeps the validator's own words - a caller that has no catalog passes none.
   */
  reasonFieldLabel?: (field: string) => string
  /** Wording for a coded refusal whose issue named no field. */
  reasonWholeLabel?: string
  /**
   * Wording for a refusal whose format this build does not know. Separate from the two above
   * because the card may be perfectly well formed in a format this app simply cannot read.
   */
  reasonUnknownLabel?: string
  className?: string
}) {
  if (rejections.length === 0) return null
  const refused = total ?? rejections.length
  const more = Math.max(0, refused - rejections.length)

  return (
    <MotionSurface id="import.rejections" className={className}>
      {/* A list a reader may want open or shut; it is evidence, not the headline. */}
      <details className="rounded-2xl border border-neutral-200 bg-white/60 p-3 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/50">
        <summary className="cursor-pointer font-medium">{title}</summary>
        <ol className="mt-2 space-y-1">
          {rejections.map((row) => (
            <li key={`${row.index}-${row.reason}`} className="flex gap-2">
              <span className="shrink-0 tabular-nums text-tertiary">{row.index}</span>
              <span className="min-w-0 break-words text-secondary">
                {/* A coded refusal is worded by the caller in the reader's language; the
                    validator's English sentence is the fallback for refusals that carry no code.
                    An unknown format is named as such, not as a card that does not match one. */}
                {row.codes?.includes('unknown_format') && reasonUnknownLabel
                  ? reasonUnknownLabel
                  : row.codes && row.codes.length > 0 && reasonWholeLabel
                    ? row.path && reasonFieldLabel
                      ? reasonFieldLabel(row.path)
                      : reasonWholeLabel
                    : row.reason}
              </span>
            </li>
          ))}
        </ol>
        {/* Only when it is true: "and 12 more" must never be an estimate. */}
        {truncated && more > 0 && <p className="mt-2 text-xs text-tertiary">{moreLabel}</p>}
      </details>
    </MotionSurface>
  )
}
