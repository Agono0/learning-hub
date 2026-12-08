'use client'
import React, { useEffect, useRef, useState } from 'react'
import type { DatabaseState, CellValue, DatabaseRow } from '@learning-hub/core/databases/index'
import type { BulkRowChange, BulkRowsInput } from '@learning-hub/core/databases/bulk-rows'
import { propertySpec } from '@learning-hub/core/databases/properties'
import { useStoredSetting } from '@/lib/settings-store'
import { bulkDatabase, type BulkResponse } from '@/lib/databases-api'
import { DatabaseCellEditor } from './DatabaseCellEditor'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { bulkRefusalText } from '@/lib/database-refusal'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseBulkActions({
  database,
  selected,
  changed,
  restore = false,
}: {
  database: DatabaseState
  selected: string[]
  changed: () => void
  restore?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale'),
    { t } = useAppTranslator(locale)
  const properties = database.properties.filter(
    (p) => p.deletedAt === null && !propertySpec(p.type).computed,
  )
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? ''),
    [mode, setMode] = useState<'set' | 'clear' | 'add' | 'remove'>('set')
  const [value, setValue] = useState<CellValue | undefined>(),
    [pending, setPending] = useState<{ input: BulkRowsInput; result: BulkResponse } | null>(null)
  const [last, setLast] = useState<BulkResponse | null>(null),
    [undos, setUndos] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const generation = useRef(0)
  const property = properties.find((p) => p.id === propertyId) ?? properties[0]
  useEffect(() => {
    generation.current++
    setPending(null)
  }, [selected.join(','), database])
  function reset() {
    generation.current++
    setPending(null)
    setLast(null)
    setError('')
  }
  async function preview(change: BulkRowChange) {
    setBusy(true)
    reset()
    const current = generation.current
    try {
      const input = { rowIds: [...selected], change }
      const result = await bulkDatabase(database.id, database.workspaceId, input)
      if (current === generation.current) setPending({ input, result })
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }
  async function commit() {
    if (!pending) return
    setBusy(true)
    setError('')
    try {
      const result = await bulkDatabase(
        database.id,
        database.workspaceId,
        pending.input,
        pending.result.plan.fingerprint,
      )
      setLast(result)
      setPending(null)
      if (result.undoToken) setUndos((ids) => [...ids, result.undoToken!].slice(-50))
      changed()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
      setPending(null)
    } finally {
      setBusy(false)
    }
  }
  async function undo() {
    const undoToken = undos.at(-1)
    if (!undoToken) return
    setBusy(true)
    reset()
    try {
      const result = await bulkDatabase(database.id, database.workspaceId, { undoToken })
      setLast(result)
      setUndos((ids) => ids.slice(0, -1))
      changed()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }
  const plan = pending?.result.plan ?? last?.plan
  const fakeRow = property
    ? ({
        id: 'bulk',
        pageId: '',
        title: property.type === 'title' ? String(value ?? '') : '',
        values: { [property.id]: value ?? null },
        position: '',
        createdAt: 0,
        updatedAt: 0,
        deletedAt: null,
      } satisfies DatabaseRow)
    : null
  return (
    <section
      className="min-w-0 space-y-3 rounded-xl border border-neutral-300 p-3 dark:border-neutral-600"
      aria-label={t('database.bulk.title')}
    >
      <h3 className="font-semibold">{t('database.bulk.title')}</h3>
      <p className="text-xs opacity-80">{t('database.bulk.limit')}</p>
      {selected.length > 0 && (
        <>
          {!restore && property && (
            <fieldset disabled={busy} className="min-w-0 space-y-3">
              <label className="grid gap-1 text-sm">
                {t('database.bulk.property')}
                <select
                  aria-label={t('database.bulk.property')}
                  className={control}
                  value={property.id}
                  onChange={(e) => {
                    setPropertyId(e.target.value)
                    setMode('set')
                    setValue(undefined)
                    reset()
                  }}
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                {t('database.bulk.mode')}
                <select
                  aria-label={t('database.bulk.mode')}
                  className={control}
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value as typeof mode)
                    reset()
                  }}
                >
                  {(
                    [
                      'set',
                      'clear',
                      ...(property.type === 'multi_select' ? ['add', 'remove'] : []),
                    ] as const
                  ).map((m) => (
                    <option key={m} value={m}>
                      {t(`database.bulk.${m}`)}
                    </option>
                  ))}
                </select>
              </label>
              {mode !== 'clear' && fakeRow && (
                <>
                  <p className="text-xs">{t('database.bulk.useValue')}</p>
                  <DatabaseCellEditor
                    key={`${property.id}:${mode}`}
                    row={fakeRow}
                    property={property}
                    t={t}
                    active
                    /*
                     * Deliberately false at every call site: a grid holds many editors at once, so
                     * focus follows the click rather than the mount. DatabaseCellEditor defaults to
                     * true for a lone editor.
                     */
                    autoFocus={false}
                    commit={async (next) => {
                      setValue(next)
                      reset()
                    }}
                  />
                  {value !== undefined && (
                    <p className="text-xs" role="status">
                      {t('database.bulk.valueReady')}
                    </p>
                  )}
                </>
              )}
              <button
                type="button"
                className={control}
                disabled={mode !== 'clear' && value === undefined}
                onClick={() =>
                  void preview({
                    kind: 'cell',
                    propertyId: property.id,
                    mode,
                    ...(value === undefined ? {} : { value }),
                  })
                }
              >
                {t('database.bulk.preview')}
              </button>
            </fieldset>
          )}
          <button
            type="button"
            className={control}
            disabled={busy}
            onClick={() => void preview({ kind: restore ? 'restore' : 'trash' })}
          >
            {t(restore ? 'database.bulk.restore' : 'database.bulk.trash')}
          </button>
        </>
      )}
      {plan && (
        <div className="space-y-2 rounded-lg border p-2">
          <p role="status" className="text-sm">
            {t('database.bulk.review', {
              count: plan.succeeded.length ?? 0,
              refused: plan.refused.length ?? 0,
              pages: plan.affectedPages ?? 0,
            })}
          </p>
          {last && <p className="text-sm">{t('database.bulk.applied')}</p>}
          {plan.refused.length > 0 && (
            <ul className="max-h-40 overflow-auto text-sm" aria-label={t('database.bulk.refused')}>
              {plan.refused.map((r) => (
                <li key={r.rowId} className="break-words">
                  {r.rowId}:{' '}
                  {t(
                    r.code === 'undo_conflict'
                      ? 'database.bulk.conflict'
                      : r.code === 'locked'
                        ? 'database.bulk.locked'
                        : 'database.bulk.invalid',
                  )}
                  <span className="block text-xs" dir="auto">
                    {bulkRefusalText(r, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {pending && (
            <button
              type="button"
              className={control}
              disabled={busy || plan.succeeded.length === 0}
              onClick={() => void commit()}
            >
              {t('database.bulk.confirm')}
            </button>
          )}
        </div>
      )}
      {error && (
        <p dir="auto" role="alert" className="break-words text-sm text-danger-text">
          {error}
        </p>
      )}
      {undos.length > 0 && (
        <button type="button" className={control} disabled={busy} onClick={() => void undo()}>
          {t('database.bulk.undo')}
        </button>
      )}
      <p className="text-xs opacity-75">{t('database.bulk.undoNote')}</p>
    </section>
  )
}
