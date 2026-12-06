'use client'
import React, { useEffect, useState } from 'react'
import {
  clearRememberedMappings,
  listRememberedMappings,
  type MappingRecallResult,
  type RememberedMappingSummary,
} from '@/lib/databases-api'
import { whenLabel } from '@/lib/database-transfer-ui'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string

/**
 * DBS-312 indicator above the mapping step. "Remembered" means the saved
 * mapping fit and was applied. "Stale" means a saved mapping exists but a
 * property it used was removed or changed type, so nothing was applied and the
 * affected columns are outlined below with the reason.
 */
export function DatabaseMappingMemory({ memory, t }: { memory: MappingRecallResult; t: T }) {
  if (memory.status === 'none') return null
  if (memory.status === 'applied')
    return (
      <p role="status" data-testid="mapping-remembered" className="text-xs">
        {t('database.mapping.remembered')}
      </p>
    )
  return (
    <div
      role="status"
      data-testid="mapping-stale"
      className="space-y-1 rounded-lg border border-rose-700 p-2 text-xs text-rose-800 dark:border-rose-300 dark:text-rose-200"
    >
      <p>{t('database.mapping.stale')}</p>
      <ul className="list-disc ps-5">
        {memory.differences.map((d) => (
          <li key={d.index} className="break-words">
            {d.reason === 'property_missing'
              ? t('database.mapping.missing', { column: d.column, property: d.propertyName ?? '' })
              : t('database.mapping.typeChanged', {
                  column: d.column,
                  property: d.propertyName ?? '',
                  was: d.expectedType ?? '',
                  now: d.actualType ?? '',
                })}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Remembered mappings for this database, each clearable, plus clear all (import settings). */
export function DatabaseMappingList({
  databaseId,
  scope,
  version,
  t,
  onCleared,
}: {
  databaseId: string
  scope: string
  version: number
  t: T
  onCleared: () => void
}) {
  const [items, setItems] = useState<RememberedMappingSummary[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void version
    let live = true
    listRememberedMappings(databaseId, scope)
      .then((r) => live && setItems(r.mappings))
      .catch(() => live && setItems([]))
    return () => {
      live = false
    }
  }, [databaseId, scope, version])
  async function clear(signature?: string) {
    setError('')
    try {
      await clearRememberedMappings(databaseId, scope, signature)
      onCleared()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    }
  }
  if (items.length === 0 && !error) return null
  const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
  return (
    <details className="min-w-0 text-sm" data-testid="mapping-list">
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.mapping.title', { count: items.length })}
      </summary>
      <div className="min-w-0 space-y-2 pt-2">
        <p className="text-xs opacity-80">{t('database.mapping.help')}</p>
        <ul className="space-y-2">
          {items.map((m) => (
            <li key={m.signature} className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 break-words text-xs">
                {m.columns.join(', ')} ({t('database.mapping.mapped', { count: m.mapped })},{' '}
                {whenLabel(m.updatedAt)})
              </span>
              <button type="button" className={btn} onClick={() => void clear(m.signature)}>
                {t('database.mapping.clear')}
              </button>
            </li>
          ))}
        </ul>
        {items.length > 1 && (
          <button type="button" className={btn} onClick={() => void clear()}>
            {t('database.mapping.clearAll')}
          </button>
        )}
        {error && (
          <p dir="auto" role="alert" className="break-words text-rose-800 dark:text-rose-200">
            {error}
          </p>
        )}
      </div>
    </details>
  )
}
