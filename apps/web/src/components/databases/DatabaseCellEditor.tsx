'use client'
import React, { useState } from 'react'
import {
  cellText,
  cellValue,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
} from '@learning-hub/core/databases/index'
const control =
  'min-h-11 w-full min-w-28 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
export function DatabaseCellEditor({
  row,
  property,
  commit,
}: {
  row: DatabaseRow
  property: DatabaseProperty
  commit: (value: CellValue) => Promise<void>
}) {
  const value = cellValue(row, property)
  const [draft, setDraft] = useState(
    typeof value === 'object' && value !== null
      ? JSON.stringify(value)
      : value === null
        ? ''
        : String(value),
  )
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const label = `${property.name} for ${row.title || 'Untitled'}`
  async function save(next: CellValue) {
    setError('')
    setBusy(true)
    try {
      await commit(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cell could not be saved')
    } finally {
      setBusy(false)
    }
  }
  if (['created_time', 'edited_time'].includes(property.type))
    return <span>{cellText(row, property)}</span>
  if (property.type === 'checkbox')
    return (
      <div>
        <input
          aria-label={label}
          type="checkbox"
          className="h-6 w-6"
          checked={value === true}
          disabled={busy}
          onChange={(e) => void save(e.target.checked)}
        />
        {error && (
          <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>
    )
  if (property.type === 'select' || property.type === 'multi_select')
    return (
      <div>
        <select
          aria-label={label}
          className={control}
          multiple={property.type === 'multi_select'}
          value={
            property.type === 'multi_select'
              ? Array.isArray(value)
                ? value
                : []
              : typeof value === 'string'
                ? value
                : ''
          }
          disabled={busy}
          onChange={(e) =>
            void save(
              property.type === 'multi_select'
                ? Array.from(e.currentTarget.selectedOptions).map((o) => o.value)
                : e.target.value || null,
            )
          }
        >
          {property.type === 'select' && <option value="">No value</option>}
          {property.config.options?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {error && <p role="alert">{error}</p>}
      </div>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        try {
          const parsed: CellValue =
            property.type === 'number'
              ? draft.trim() === ''
                ? null
                : Number(draft)
              : property.type === 'date'
                ? draft.trim() === ''
                  ? null
                  : JSON.parse(draft)
                : draft
          if (property.type === 'number' && parsed !== null && !Number.isFinite(parsed))
            throw new Error('Enter a finite number')
          void save(parsed)
        } catch {
          setError(
            property.type === 'date'
              ? 'Use a date object with start, hasTime and optional end/tz'
              : 'Enter a valid value',
          )
        }
      }}
      className="min-w-40"
    >
      <input
        className={control}
        aria-label={label}
        dir="auto"
        value={draft}
        disabled={busy}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={property.type === 'date' ? '{"start":"2026-01-01","hasTime":false}' : ''}
      />
      <button
        className="min-h-11 px-2 text-xs underline disabled:opacity-50"
        disabled={
          busy ||
          draft ===
            (typeof value === 'object' && value !== null
              ? JSON.stringify(value)
              : value === null
                ? ''
                : String(value))
        }
      >
        Save cell
      </button>
      {error && (
        <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </form>
  )
}
