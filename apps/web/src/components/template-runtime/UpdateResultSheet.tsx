import React, { useState } from 'react'
import type { MergeConflict } from '@learning-hub/core/template-package'
import './template-runtime-lane-catalogs'

type T = (key: string, values?: Record<string, string | number>) => string
type Choice = 'mine' | 'new'

const shell = 'flex flex-col gap-3 text-sm text-strong'
const row =
  'flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2 dark:border-(--hub-border)'
const chosen =
  'rounded-lg bg-neutral-900 px-3 py-1 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900'
const unchosen =
  'rounded-lg border border-neutral-300 px-3 py-1 text-sm font-medium dark:border-(--hub-border)'
const secondary = unchosen

function show(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

/**
 * The result sheet (VTB-511). An update never silently overwrites the learner: every field the
 * merge had to choose on is listed here with the learner's value kept and the creator's shown next
 * to it, and the default is "keep mine", so closing the sheet without reading it changes nothing.
 * Undo goes through the same rollback the history tab uses.
 */
export function UpdateResultSheet({
  updatedCount,
  movedCount = 0,
  hiddenOldCount = 0,
  conflicts,
  t,
  onChoose,
  onUndo,
  onClose,
}: {
  updatedCount: number
  movedCount?: number
  hiddenOldCount?: number
  conflicts: MergeConflict[]
  t: T
  onChoose?: (conflict: MergeConflict, choice: Choice) => void
  onUndo?: () => void
  onClose?: () => void
}) {
  const [picked, setPicked] = useState<Record<string, Choice>>({})

  const choose = (conflict: MergeConflict, choice: Choice) => {
    setPicked((prev) => ({ ...prev, [`${conflict.nodeId}.${conflict.field}`]: choice }))
    onChoose?.(conflict, choice)
  }

  return (
    <div className={shell}>
      <p className="font-medium">{t('template.update.applied', { count: updatedCount })}</p>
      {movedCount > 0 && (
        <p className="text-neutral-600 dark:text-neutral-300">
          {t('template.update.movedByUpdate', { count: movedCount })}
        </p>
      )}
      {hiddenOldCount > 0 && (
        <p className="text-neutral-600 dark:text-neutral-300">
          {t('template.update.hiddenOldValue', { count: hiddenOldCount })}
        </p>
      )}

      {conflicts.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-medium">
            {t('template.update.conflicts', { count: conflicts.length })}
          </p>
          {conflicts.map((conflict) => {
            const key = `${conflict.nodeId}.${conflict.field}`
            const pick = picked[key] ?? 'mine'
            return (
              <div key={key} className={row}>
                <div className="flex min-w-0 flex-col">
                  <span className="text-neutral-600 dark:text-neutral-300">
                    {conflict.nodeId} · {conflict.field}
                  </span>
                  <span className="truncate">
                    {pick === 'mine' ? show(conflict.learner) : show(conflict.creator)}
                  </span>
                </div>
                <div className="ms-auto flex items-center gap-2">
                  <button
                    type="button"
                    className={pick === 'mine' ? chosen : unchosen}
                    aria-pressed={pick === 'mine'}
                    onClick={() => choose(conflict, 'mine')}
                  >
                    {t('template.update.keepMine')}
                  </button>
                  <button
                    type="button"
                    className={pick === 'new' ? chosen : unchosen}
                    aria-pressed={pick === 'new'}
                    onClick={() => choose(conflict, 'new')}
                  >
                    {t('template.update.takeNew')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="flex items-center gap-2">
        {onUndo && (
          <button type="button" className={secondary} onClick={onUndo}>
            {t('template.update.undo')}
          </button>
        )}
        {onClose && (
          <button type="button" className={secondary} onClick={onClose}>
            {t('template.release.close')}
          </button>
        )}
      </div>
    </div>
  )
}
