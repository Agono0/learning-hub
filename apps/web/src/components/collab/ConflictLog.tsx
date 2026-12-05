'use client'
import React from 'react'
import type { ConflictEntry } from '@learning-hub/core/collaborative'
import type { Translate } from './PresenceStack'
import './collab-lane-catalogs'

const t0: Translate = (key) => key

/** A cell value as one line of text: a list keeps its commas, an object stays readable JSON. */
export function formatConflictValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(formatConflictValue).join(', ')
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

/**
 * The conflict log (COL-011 UI): a losing value is kept, never discarded, and the person can put it
 * back. It names the row, the field, both values and who wrote the losing one.
 */
export function ConflictLog({
  conflicts,
  onKeep,
  onRestore,
  t = t0,
}: {
  conflicts: readonly ConflictEntry[]
  onKeep?: (conflict: ConflictEntry) => void
  onRestore?: (conflict: ConflictEntry) => void
  t?: Translate
}) {
  if (conflicts.length === 0) {
    return (
      <p
        data-testid="conflict-log-empty"
        className="text-sm text-neutral-500 dark:text-neutral-400"
      >
        {t('collab.conflict.empty')}
      </p>
    )
  }
  return (
    <section
      data-testid="conflict-log"
      aria-label={t('collab.conflict.title')}
      className="rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-700/60"
    >
      <h3 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('collab.conflict.title')}
      </h3>
      <ul className="mt-2 space-y-2">
        {conflicts.map((c, i) => (
          <li
            key={`${c.rowId}:${c.field}:${i}`}
            data-testid={`conflict-${c.field}`}
            className="flex flex-wrap items-center gap-2 rounded-lg bg-neutral-900/[0.03] p-2 text-sm dark:bg-white/5"
          >
            <span className="font-medium text-neutral-800 dark:text-neutral-200">
              {t('collab.conflict.row-field', { row: c.rowId, field: c.field })}
            </span>
            <span data-testid="conflict-winning" className="text-neutral-700 dark:text-neutral-300">
              {t('collab.conflict.kept', { value: formatConflictValue(c.winningValue) })}
            </span>
            <span data-testid="conflict-losing" className="text-neutral-500 dark:text-neutral-400">
              {t('collab.conflict.replaced', { value: formatConflictValue(c.losingValue) })}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('collab.conflict.by', { name: c.authorId })}
            </span>
            <span className="ms-auto flex gap-2">
              {onKeep ? (
                <button
                  type="button"
                  onClick={() => onKeep(c)}
                  className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
                >
                  {t('collab.conflict.keep')}
                </button>
              ) : null}
              {onRestore ? (
                <button
                  type="button"
                  onClick={() => onRestore(c)}
                  className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
                >
                  {t('collab.conflict.restore')}
                </button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
