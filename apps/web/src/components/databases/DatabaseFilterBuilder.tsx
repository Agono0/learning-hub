'use client'
import React, { useState } from 'react'
import {
  propertySpec,
  validateCell,
  type CellValue,
  type DatabaseState,
  type FilterGroup,
  type FilterCondition,
  type FilterOperator,
} from '@learning-hub/core/databases/index'
import { filterCount, newCondition, replaceFilter } from '@/lib/database-view-drafts'
type Translate = (key: string, vars?: Record<string, string | number>) => string
const control =
  'min-h-11 min-w-0 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
function Clause({
  state,
  clause,
  onChange,
  onRemove,
  t,
  label,
}: {
  state: DatabaseState
  clause: FilterCondition
  onChange: (f: FilterCondition) => void
  onRemove: () => void
  t: Translate
  label: string
}) {
  const p = state.properties.find((p) => p.id === clause.propertyId && p.deletedAt === null)!
  const [raw, setRaw] = useState(
    clause.value === undefined || clause.value === null
      ? ''
      : typeof clause.value === 'object'
        ? JSON.stringify(clause.value)
        : String(clause.value),
  )
  const [error, setError] = useState(''),
    [note, setNote] = useState('')
  const noOperand = clause.operator === 'empty' || clause.operator === 'not_empty'
  const computed = ['created_time', 'edited_time'].includes(p.type)
  function apply(value: CellValue) {
    try {
      validateCell(p, value)
      onChange({ ...clause, value })
      setError('')
    } catch {
      setError(t('database.views.invalid'))
    }
  }
  function chooseProperty(id: string) {
    setRaw('')
    setError('')
    setNote(t('database.views.resetNote'))
    onChange({ propertyId: id, operator: 'not_empty' })
  }
  function chooseOperator(operator: FilterOperator) {
    setError('')
    setNote('')
    if (['empty', 'not_empty'].includes(operator)) {
      onChange({ propertyId: p.id, operator })
      return
    }
    let value: CellValue =
      p.type === 'checkbox'
        ? true
        : p.type === 'number' || computed
          ? 0
          : p.type === 'date'
            ? { start: new Date().toISOString().slice(0, 10), hasTime: false }
            : p.type === 'multi_select'
              ? []
              : p.type === 'select'
                ? (p.config.options?.[0]?.id ?? null)
                : ''
    if (clause.value !== undefined) {
      try {
        validateCell(p, clause.value)
        value = clause.value
      } catch {
        /* Start a valid operand for the new operator. */
      }
    }
    onChange({ propertyId: p.id, operator, value })
    setRaw(
      typeof value === 'object' && value !== null
        ? JSON.stringify(value)
        : value === null
          ? ''
          : String(value),
    )
  }
  return (
    <fieldset className="min-w-0 space-y-2 rounded-lg border border-neutral-300 p-3 dark:border-neutral-600">
      <legend className="px-1 text-xs opacity-70">{label}</legend>
      <div className="flex min-w-0 flex-wrap gap-2">
        <label className="grid min-w-0 flex-1 gap-1">
          {t('database.views.property')}
          <select
            className={control}
            aria-label={`${label} ${t('database.views.property')}`}
            value={p.id}
            onChange={(e) => chooseProperty(e.target.value)}
          >
            {state.properties
              .filter((p) => p.deletedAt === null && p.type !== 'formula')
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label className="grid min-w-0 flex-1 gap-1">
          {t('database.views.operator')}
          <select
            className={control}
            aria-label={`${label} ${t('database.views.operator')}`}
            value={clause.operator}
            onChange={(e) => chooseOperator(e.target.value as FilterOperator)}
          >
            {propertySpec(p.type).operators.map((op) => (
              <option key={op} value={op}>
                {t(`database.views.op.${op}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!noOperand &&
        (p.type === 'checkbox' ? (
          <select
            className={`${control} w-full`}
            aria-label={`${label} ${t('database.views.value')}`}
            value={String(clause.value === true)}
            onChange={(e) => apply(e.target.value === 'true')}
          >
            <option value="true">✓</option>
            <option value="false">✕</option>
          </select>
        ) : p.type === 'select' || p.type === 'multi_select' ? (
          <select
            className={`${control} w-full`}
            multiple={p.type === 'multi_select'}
            aria-label={`${label} ${t('database.views.value')}`}
            value={
              p.type === 'multi_select'
                ? Array.isArray(clause.value)
                  ? clause.value
                  : []
                : typeof clause.value === 'string'
                  ? clause.value
                  : ''
            }
            onChange={(e) =>
              apply(
                p.type === 'multi_select'
                  ? Array.from(e.currentTarget.selectedOptions).map((o) => o.value)
                  : e.target.value || null,
              )
            }
          >
            {p.type === 'select' && <option value="">{t('database.views.none')}</option>}
            {p.config.options?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex flex-wrap gap-2">
            <label className="grid min-w-0 flex-1 gap-1">
              {t('database.views.value')}
              <input
                className={`${control} w-full`}
                dir="auto"
                aria-label={`${label} ${t('database.views.value')}`}
                aria-invalid={!!error}
                value={raw}
                onChange={(e) => {
                  setRaw(e.target.value)
                  setError('')
                }}
                placeholder={p.type === 'date' ? '{"start":"2026-01-01","hasTime":false}' : ''}
              />
            </label>
            <button
              type="button"
              className={`${control} self-end`}
              onClick={() => {
                try {
                  const value: CellValue =
                    p.type === 'date'
                      ? JSON.parse(raw)
                      : p.type === 'number' || computed
                        ? raw.trim() === ''
                          ? null
                          : Number(raw)
                        : raw
                  apply(value)
                } catch {
                  setError(t('database.views.invalid'))
                }
              }}
            >
              {t('database.views.apply')}
            </button>
          </div>
        ))}
      {error && (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
      {note && (
        <p role="status" className="text-xs opacity-70">
          {note}
        </p>
      )}
      <button type="button" className={control} onClick={onRemove}>
        {t('database.views.remove')}
      </button>
    </fieldset>
  )
}
export function DatabaseFilterBuilder({
  state,
  filter,
  onChange,
  t,
}: {
  state: DatabaseState
  filter: FilterGroup
  onChange: (filter: FilterGroup) => void
  t: Translate
}) {
  const total = filterCount(filter)
  function render(group: FilterGroup, path: number[], depth: number): React.ReactNode {
    function update(next: FilterGroup) {
      onChange(path.length ? replaceFilter(filter, path, next) : next)
    }
    return (
      <fieldset
        className={`min-w-0 space-y-3 ${depth ? 'ms-2 rounded-lg border border-neutral-300 p-2 dark:border-neutral-600' : ''}`}
      >
        <legend className="sr-only">
          {t('database.views.filters')} {path.map((n) => n + 1).join('.')}
        </legend>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`${t('database.views.filters')} ${path.join('.')} ${t('database.views.group')}`}
            className={control}
            value={group.op}
            onChange={(e) => update({ ...group, op: e.target.value as 'and' | 'or' })}
          >
            <option value="and">{t('database.views.all')}</option>
            <option value="or">{t('database.views.any')}</option>
          </select>
          {path.length > 0 && (
            <button
              type="button"
              className={control}
              onClick={() => onChange(replaceFilter(filter, path, null))}
            >
              {t('database.views.remove')}
            </button>
          )}
        </div>
        {group.items.map((item, index) => {
          const nextPath = [...path, index]
          return (
            <div key={`${index}:${'op' in item ? 'group' : item.propertyId}`} className="min-w-0">
              {'op' in item ? (
                render(item, nextPath, depth + 1)
              ) : (
                <Clause
                  state={state}
                  clause={item}
                  t={t}
                  label={`${t('database.views.filters')} ${nextPath.map((n) => n + 1).join('.')}`}
                  onChange={(next) => onChange(replaceFilter(filter, nextPath, next))}
                  onRemove={() => onChange(replaceFilter(filter, nextPath, null))}
                />
              )}
            </div>
          )
        })}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={control}
            disabled={total >= 100}
            onClick={() => {
              const next = newCondition(state)
              if (next) update({ ...group, items: [...group.items, next] })
            }}
          >
            {t('database.views.addFilter')}
          </button>
          <button
            type="button"
            className={control}
            disabled={depth >= 2 || total >= 100}
            onClick={() => {
              const next = newCondition(state)
              if (next) update({ ...group, items: [...group.items, { op: 'and', items: [next] }] })
            }}
          >
            {t('database.views.addGroup')}
          </button>
          {(depth >= 2 || total >= 100) && (
            <span className="self-center text-xs opacity-70">{t('database.views.limit')}</span>
          )}
        </div>
      </fieldset>
    )
  }
  return (
    <section aria-label={t('database.views.filters')} className="min-w-0">
      <p className="mb-3 text-sm">{t('database.views.count', { count: total })}</p>
      {render(filter, [], 0)}
    </section>
  )
}
