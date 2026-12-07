'use client'
import React from 'react'
import type { DatabaseState } from '@learning-hub/core/databases/types'
import { propertySpec } from '@learning-hub/core/databases/properties'
import {
  inferImportType,
  type DatabaseImportInput,
  type DelimitedInput,
} from '@learning-hub/core/databases/csv-import'
import type { Translator } from '@learning-hub/core/i18n/index'
import './databases-lane-catalogs'
const control =
  'min-h-11 w-full min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'
export function DatabaseImportMapping({
  database,
  parsed,
  input,
  change,
  flagged = [],
  t,
}: {
  database: DatabaseState
  parsed: DelimitedInput
  input: DatabaseImportInput
  change: (next: DatabaseImportInput) => void
  /** Source columns whose remembered mapping no longer fits (DBS-312); outlined in rose. */
  flagged?: number[]
  t: Translator['t']
}) {
  const writable = database.properties.filter(
    (p) => p.deletedAt === null && !propertySpec(p.type).computed,
  )
  return (
    <div className="min-w-0 space-y-4">
      <fieldset className="min-w-0 space-y-2">
        <legend>{t('database.transfer.mapping')}</legend>
        {parsed.header.map((label, index) => (
          <label
            key={index}
            className={`grid min-w-0 gap-1 text-sm ${
              flagged.includes(index)
                ? 'rounded-lg border border-rose-700 p-2 dark:border-rose-300'
                : ''
            }`}
            data-flagged={flagged.includes(index) ? 'true' : undefined}
          >
            <span className="break-words">
              {index + 1}. {label} (
              {inferImportType(
                parsed.rows.map((r) => r.cells[index] ?? ''),
                input.locale,
              )}
              )
            </span>
            <select
              className={control}
              aria-label={`${t('database.transfer.mapping')} ${index + 1}`}
              value={input.mapping[index] ?? ''}
              onChange={(e) =>
                change({
                  ...input,
                  mapping: input.mapping.map((id, i) =>
                    i === index ? e.target.value || null : id,
                  ),
                })
              }
            >
              <option value="">{t('database.transfer.skip')}</option>
              {writable.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.type})
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1 text-sm">
        {t('database.transfer.key')}
        <select
          className={control}
          value={input.keyPropertyId ?? ''}
          onChange={(e) => change({ ...input, keyPropertyId: e.target.value || undefined })}
        >
          <option value="">{t('database.transfer.none')}</option>
          {writable
            .filter((p) => input.mapping.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      {input.keyPropertyId && (
        <label className="grid gap-1 text-sm">
          {t('database.transfer.duplicates')}
          <select
            className={control}
            value={input.onDuplicate}
            onChange={(e) => change({ ...input, onDuplicate: e.target.value as 'skip' | 'copy' })}
          >
            <option value="skip">{t('database.transfer.skipDuplicate')}</option>
            <option value="copy">{t('database.transfer.copyDuplicate')}</option>
          </select>
        </label>
      )}
      <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={input.createOptions}
          onChange={(e) => change({ ...input, createOptions: e.target.checked })}
        />
        {t('database.transfer.createOptions')}
      </label>
      <details className="min-w-0 rounded-lg border border-neutral-300 p-2 dark:border-neutral-600">
        <summary className="min-h-11 cursor-pointer">{t('database.transfer.sample')}</summary>
        <div
          className="max-h-72 overflow-auto"
          tabIndex={0}
          role="region"
          aria-label={t('database.transfer.sample')}
        >
          <table className="text-sm">
            <thead>
              <tr>
                {parsed.header.map((h, i) => (
                  <th key={i} className="p-2 text-start">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parsed.rows.slice(0, 20).map((row) => (
                <tr key={row.row}>
                  {row.cells.map((cell, i) => (
                    <td key={i} className="max-w-48 break-words border-t p-2">
                      {cell.slice(0, 160)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
