'use client'

/**
 * The sheet range a deck prints: two sheet numbers, the reason a range cannot print, and the Print
 * control, which stays disabled while the range is not on the document.
 *
 * A learner exporting sheets 3 to 12 of a forty-sheet deck should get those ten sheets and not forty,
 * and a range the document does not have must refuse rather than quietly print everything
 * (PLAT-640 rule 2). An export larger than one pass is split, and the reader is told how many passes
 * it takes instead of discovering a shorter file (PLAT-900 rule 2). The plan itself lives in
 * `@learning-hub/core/cards/print-export`; this is the control that shows it.
 */
import React from 'react'
import type { MessageParams } from '@learning-hub/core/i18n/index'
import type { SheetExportPlan } from '@learning-hub/core/cards/print-export'
import './decks-lane-catalogs'

const field =
  'min-h-9 w-16 rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-600'

export interface SheetExportRangeProps {
  /** Sheets the document has, so the range can be checked against it. */
  total: number
  from: string
  to: string
  plan: SheetExportPlan
  onFrom: (value: string) => void
  onTo: (value: string) => void
  onPrint: () => void
  t: (key: string, values?: MessageParams) => string
}

export function SheetExportRange({
  total,
  from,
  to,
  plan,
  onFrom,
  onTo,
  onPrint,
  t,
}: SheetExportRangeProps) {
  const reason =
    plan.problem === 'not-a-number'
      ? t('l11b.print.range.number')
      : plan.problem === 'out-of-range'
        ? t('l11b.print.range.invalid', { pages: total })
        : plan.problem === 'no-sheets'
          ? t('l11b.print.range.empty-document')
          : null
  const perPass = plan.passes.length > 0 ? plan.passes[0].to - plan.passes[0].from + 1 : 0

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-1 text-xs text-neutral-700 dark:text-neutral-200">
        {t('l11b.print.range.from')}
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={total}
          step={1}
          className={field}
          value={from}
          aria-label={t('l11b.print.range.from')}
          onChange={(event) => onFrom(event.target.value)}
        />
      </label>
      <label className="flex items-center gap-1 text-xs text-neutral-700 dark:text-neutral-200">
        {t('l11b.print.range.to')}
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={total}
          step={1}
          className={field}
          value={to}
          aria-label={t('l11b.print.range.to')}
          onChange={(event) => onTo(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="min-h-9 rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-600"
        disabled={!plan.valid}
        onClick={onPrint}
      >
        {t('l11b.print.print')}
      </button>
      {reason ? (
        <p role="status" className="text-xs text-neutral-700 dark:text-neutral-200">
          {reason}
        </p>
      ) : plan.explainsPasses ? (
        <p role="status" className="text-xs text-neutral-700 dark:text-neutral-200">
          {t('l11b.print.range.passes', {
            sheets: plan.sheets,
            passes: plan.passes.length,
            perPass,
          })}
        </p>
      ) : null}
    </div>
  )
}
