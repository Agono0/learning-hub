'use client'
import React, { useState } from 'react'
import {
  canonicalOperator,
  computedResultTypes,
  operatorSpec,
  operatorsFor,
  validateClause,
  type DatabaseProperty,
  type OperandKind,
  type DatabaseState,
  type FilterGroup,
  type FilterCondition,
  type FilterOperator,
} from '@learning-hub/core/databases/index'
import {
  chooseOperatorDraft,
  filterCount,
  newCondition,
  replaceFilter,
} from '@/lib/database-view-drafts'
import './databases-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'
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
  relationChoices,
}: {
  state: DatabaseState
  clause: FilterCondition
  onChange: (f: FilterCondition) => void
  onRemove: () => void
  t: Translate
  label: string
  /** Live rows of each target database, so a relation filter names a row instead of an id. */
  relationChoices?: Record<string, { id: string; title: string }[]>
}) {
  const p = state.properties.find((p) => p.id === clause.propertyId && p.deletedAt === null)!
  const resultType = computedResultTypes(state)[p.id]
  // An operator that needs an operand cannot be stored until the operand validates (DBS-415 rule
  // 5), so a chosen operator waits here while the editor shows its field. Without this, choosing
  // "contains" on a fresh clause had nowhere to live: the config was refused, the select snapped
  // back to the old operator, and the operand field never rendered at all.
  const [pendingOperator, setPendingOperator] = useState<FilterOperator | null>(null)
  const operator = pendingOperator ?? canonicalOperator(p.type, clause.operator)
  const spec = operatorSpec(operator)
  const [raw, setRaw] = useState(
    clause.value === undefined || clause.value === null
      ? ''
      : typeof clause.value === 'object'
        ? JSON.stringify(clause.value)
        : String(clause.value),
  )
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  function defaults(property: DatabaseProperty, kind: OperandKind): Partial<FilterCondition> {
    const options = property.config.options ?? []
    switch (kind) {
      case 'none':
        return {}
      case 'range':
        return { min: 0, max: 0 }
      case 'window':
        return { days: 7 }
      case 'boolean':
        return { value: false }
      case 'day':
        return { value: new Date().toISOString().slice(0, 10) }
      case 'option':
        return { value: options[0]?.id ?? null }
      case 'options':
        return { value: [] }
      case 'number':
        return { value: 0 }
      case 'row':
        return { value: null }
      default:
        return { value: '' }
    }
  }
  function commit(next: FilterCondition) {
    try {
      onChange(validateClause(p, next, resultType))
      setError('')
      setPendingOperator(null)
    } catch {
      setError(t('database.views.invalid'))
    }
  }
  function chooseProperty(id: string) {
    setRaw('')
    setError('')
    setNote(t('database.views.resetNote'))
    const next = state.properties.find((x) => x.id === id && x.deletedAt === null)!
    const first = operatorsFor(next.type, computedResultTypes(state)[id])[0] ?? 'text.is_empty'
    onChange({
      propertyId: id,
      operator: first,
      ...defaults(next, operatorSpec(first).operand),
    })
  }
  function chooseOperator(id: FilterOperator) {
    setError('')
    setNote('')
    // The select can carry a legacy short id, so canonicalize before the registry is asked for a
    // spec: operatorSpec throws on an id it does not know (DBS-415 rule 4, DBS-101).
    const { operator: next, commit: ready } = chooseOperatorDraft(p, clause, id, resultType)
    setPendingOperator(ready ? null : next)
    // Keep the operand when it still parses for the new operator; otherwise the clause stays as it
    // was until the operand for the new operator validates (DBS-415 rules 4 and 5).
    if (ready) onChange(ready)
    else setRaw('')
  }
  const options = p.config.options ?? []
  // A relation filter's operand is a row id (DBS-121). Typing an id is not a choice a person can
  // make, so the target database's live rows are offered by title; a property whose target list is
  // unknown keeps the plain field rather than pretending there are no rows.
  const rowChoices =
    p.type === 'relation' && typeof p.config.relationId === 'string' && relationChoices
      ? (relationChoices[p.config.relationId] ?? [])
      : null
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
              .filter((p) => p.deletedAt === null)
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
            value={operator}
            onChange={(e) => chooseOperator(e.target.value as FilterOperator)}
          >
            {operatorsFor(p.type, resultType).map((op) => (
              <option key={op} value={op}>
                {t(`database.views.op.${op}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {spec.operand === 'range' && (
        <div className="flex min-w-0 flex-wrap gap-2">
          <label className="grid min-w-0 flex-1 gap-1">
            {t('database.views.rangeFrom')}
            <input
              type="number"
              className={`${control} w-full`}
              aria-label={`${label} ${t('database.views.rangeFrom')}`}
              value={clause.min ?? ''}
              onChange={(e) =>
                commit({
                  ...clause,
                  operator,
                  min: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </label>
          <label className="grid min-w-0 flex-1 gap-1">
            {t('database.views.rangeTo')}
            <input
              type="number"
              className={`${control} w-full`}
              aria-label={`${label} ${t('database.views.rangeTo')}`}
              value={clause.max ?? ''}
              onChange={(e) =>
                commit({
                  ...clause,
                  operator,
                  max: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      )}
      {spec.operand === 'window' && (
        <label className="grid min-w-0 gap-1">
          {t('database.views.days')}
          <input
            type="number"
            min={1}
            className={`${control} w-full`}
            aria-label={`${label} ${t('database.views.days')}`}
            value={clause.days ?? 7}
            onChange={(e) => commit({ ...clause, operator, days: Number(e.target.value) })}
          />
        </label>
      )}
      {spec.operand === 'boolean' && (
        <select
          className={`${control} w-full`}
          aria-label={`${label} ${t('database.views.value')}`}
          value={clause.value === true ? 'true' : clause.value === false ? 'false' : 'either'}
          onChange={(e) => {
            // Tri-state (DBS-419 rule 1): "either" is the absence of a constraint, so it removes
            // the clause rather than saving a filter that matches every row.
            if (e.target.value === 'either') return onRemove()
            commit({ ...clause, operator, value: e.target.value === 'true' })
          }}
        >
          <option value="true">✓</option>
          <option value="false">✕</option>
          <option value="either">{t('database.filters.either')}</option>
        </select>
      )}
      {(spec.operand === 'option' || spec.operand === 'options') && (
        <select
          className={`${control} w-full`}
          multiple={spec.operand === 'options'}
          aria-label={`${label} ${t('database.views.value')}`}
          value={
            spec.operand === 'options'
              ? Array.isArray(clause.value)
                ? clause.value
                : []
              : typeof clause.value === 'string'
                ? clause.value
                : ''
          }
          onChange={(e) =>
            commit({
              ...clause,
              operator,
              value:
                spec.operand === 'options'
                  ? Array.from(e.currentTarget.selectedOptions).map((o) => o.value)
                  : e.target.value || null,
            })
          }
        >
          {spec.operand === 'option' && <option value="">{t('database.views.none')}</option>}
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {spec.operand === 'day' && (
        <TemporalInput
          type="date"
          className={`${control} w-full`}
          aria-label={`${label} ${t('database.views.value')}`}
          value={typeof clause.value === 'string' ? clause.value : ''}
          onChange={(e) => commit({ ...clause, operator, value: e.target.value })}
        />
      )}
      {spec.operand === 'row' && rowChoices !== null && (
        <select
          className={`${control} w-full`}
          aria-label={`${label} ${t('database.views.value')}`}
          value={typeof clause.value === 'string' ? clause.value : ''}
          onChange={(e) => commit({ ...clause, operator, value: e.target.value || null })}
        >
          <option value="">{t('database.views.none')}</option>
          {rowChoices.length === 0 && (
            <option value="" disabled>
              {t('database.relation.noTargets')}
            </option>
          )}
          {rowChoices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.title || t('database.presentation.untitled')}
            </option>
          ))}
        </select>
      )}
      {(spec.operand === 'text' ||
        spec.operand === 'number' ||
        (spec.operand === 'row' && rowChoices === null)) && (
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
            />
          </label>
          <button
            type="button"
            className={`${control} self-end`}
            onClick={() =>
              commit({
                ...clause,
                operator,
                value: spec.operand === 'number' ? (raw.trim() === '' ? null : Number(raw)) : raw,
              })
            }
          >
            {t('database.views.apply')}
          </button>
        </div>
      )}
      {spec.operand === 'text' && (
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={clause.caseSensitive === true}
              onChange={(e) => commit({ ...clause, operator, caseSensitive: e.target.checked })}
            />
            {t('database.views.caseSensitive')}
          </label>
          <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={clause.arabicLoose === true}
              onChange={(e) => commit({ ...clause, operator, arabicLoose: e.target.checked })}
            />
            {t('database.views.arabicLoose')}
          </label>
        </div>
      )}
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
  relationChoices,
}: {
  state: DatabaseState
  filter: FilterGroup
  onChange: (filter: FilterGroup) => void
  t: Translate
  /** Live rows of each target database, keyed by database id (DBS-120, DBS-121). */
  relationChoices?: Record<string, { id: string; title: string }[]>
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
                  relationChoices={relationChoices}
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
