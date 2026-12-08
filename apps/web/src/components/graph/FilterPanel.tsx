'use client'

/**
 * Filter panel (spec 05.22 KNW-360): condition rows that build a
 * GraphFilter. Fields, per-field operators and the 12-condition cap come
 * from the core model; text conditions normalize Arabic in the core
 * matcher. The panel also carries the combine choice (all/any, no
 * nesting) and the "show edges to hidden" stub toggle (rule 7).
 */
import React from 'react'
import {
  FILTER_CONDITION_CAP,
  type FilterCondition,
  type FilterField,
  type FilterOperator,
  type GraphFilter,
} from '@learning-hub/core/knowledge-graph/filter'
import './graph-lane-catalogs'

export type Translate = (key: string, vars?: Record<string, string | number>) => string

export const FIELDS: FilterField[] = [
  'title',
  'tag',
  'space',
  'kind',
  'created',
  'updated',
  'linkCount',
  'property',
]

const TEXT_OPS: FilterOperator[] = ['contains', 'equals']
const DATE_OPS: FilterOperator[] = ['before', 'after', 'withinLast']
const NUM_OPS: FilterOperator[] = ['atLeast', 'atMost']

export function operatorsFor(field: FilterField): FilterOperator[] {
  if (field === 'created' || field === 'updated') return DATE_OPS
  if (field === 'linkCount') return NUM_OPS
  return TEXT_OPS
}

export function defaultCondition(field: FilterField = 'title'): FilterCondition {
  return { field, operator: operatorsFor(field)[0], value: '' }
}

export interface ConditionRowsProps {
  t: Translate
  conditions: FilterCondition[]
  onChange: (next: FilterCondition[]) => void
}

/** The condition rows editor, shared by the filter panel and group rules. */
export function ConditionRows({ t, conditions, onChange }: ConditionRowsProps) {
  const update = (i: number, patch: Partial<FilterCondition>) => {
    const next = conditions.slice()
    const merged = { ...next[i], ...patch }
    if (patch.field && patch.field !== next[i].field) {
      merged.operator = operatorsFor(patch.field)[0]
      if (patch.field !== 'property') delete merged.propertyKey
    }
    next[i] = merged
    onChange(next)
  }
  return (
    <div data-testid="condition-rows">
      {conditions.map((c, i) => (
        <div key={i} className="mt-1 flex flex-wrap items-center gap-1">
          <select
            aria-label={t('graph.filter.field')}
            value={c.field}
            onChange={(e) => update(i, { field: e.target.value as FilterField })}
            className="rounded border border-neutral-300 px-1 py-0.5 text-sm dark:border-neutral-700"
          >
            {FIELDS.map((f) => (
              <option key={f} value={f}>
                {t(`graph.filter.field.${f}`)}
              </option>
            ))}
          </select>
          <select
            aria-label={t('graph.filter.operator')}
            value={c.operator}
            onChange={(e) => update(i, { operator: e.target.value as FilterOperator })}
            className="rounded border border-neutral-300 px-1 py-0.5 text-sm dark:border-neutral-700"
          >
            {operatorsFor(c.field).map((op) => (
              <option key={op} value={op}>
                {t(`graph.filter.op.${op}`)}
              </option>
            ))}
          </select>
          {c.field === 'property' && (
            <input
              aria-label={t('graph.filter.property-key')}
              value={c.propertyKey ?? ''}
              onChange={(e) => update(i, { propertyKey: e.target.value })}
              placeholder={t('graph.filter.property-key')}
              className="w-24 rounded border border-neutral-300 px-1 py-0.5 text-sm dark:border-neutral-700"
            />
          )}
          <input
            aria-label={t('graph.filter.value')}
            value={c.value}
            onChange={(e) => update(i, { value: e.target.value })}
            placeholder={
              c.operator === 'withinLast'
                ? t('graph.filter.value-duration')
                : t('graph.filter.value')
            }
            className="w-32 rounded border border-neutral-300 px-1 py-0.5 text-sm dark:border-neutral-700"
          />
          <button
            type="button"
            onClick={() => onChange(conditions.filter((_, j) => j !== i))}
            aria-label={t('graph.filter.remove-condition')}
            className="px-1 text-sm text-neutral-500"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={conditions.length >= FILTER_CONDITION_CAP}
        onClick={() => onChange([...conditions, defaultCondition()])}
        className="mt-1 rounded border border-neutral-300 px-2 py-0.5 text-sm disabled:opacity-50 dark:border-neutral-700"
      >
        {t('graph.filter.add-condition')}
      </button>
      {conditions.length >= FILTER_CONDITION_CAP && (
        <span className="ms-2 text-xs text-neutral-500">
          {t('graph.filter.cap', { cap: FILTER_CONDITION_CAP })}
        </span>
      )}
    </div>
  )
}

export interface FilterPanelProps {
  t: Translate
  filter: GraphFilter
  showEdgesToHidden: boolean
  onChange: (filter: GraphFilter, showEdgesToHidden: boolean) => void
  /** Set when the last applied filter matched nothing (KNW-360 rule 6). */
  matchedNothing?: boolean
}

export function FilterPanel({
  t,
  filter,
  showEdgesToHidden,
  onChange,
  matchedNothing,
}: FilterPanelProps) {
  return (
    <section
      aria-label={t('graph.filter.title')}
      className="text-sm"
      data-testid="graph-filter-panel"
    >
      <div className="flex items-center gap-2">
        <span className="font-medium">{t('graph.filter.title')}</span>
        <select
          aria-label={t('graph.filter.combine')}
          value={filter.combine}
          onChange={(e) =>
            onChange({ ...filter, combine: e.target.value as 'all' | 'any' }, showEdgesToHidden)
          }
          className="rounded border border-neutral-300 px-1 py-0.5 dark:border-neutral-700"
        >
          <option value="all">{t('graph.filter.combine.all')}</option>
          <option value="any">{t('graph.filter.combine.any')}</option>
        </select>
        <label className="inline-flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={showEdgesToHidden}
            onChange={(e) => onChange(filter, e.target.checked)}
          />
          {t('graph.filter.edges-to-hidden')}
        </label>
      </div>
      <ConditionRows
        t={t}
        conditions={filter.conditions}
        onChange={(conditions) => onChange({ ...filter, conditions }, showEdgesToHidden)}
      />
      {filter.conditions.length === 0 && (
        <p className="mt-1 text-xs text-neutral-500">{t('graph.filter.empty-draws-all')}</p>
      )}
      {matchedNothing && (
        <p className="mt-1 text-xs text-status-warning-text" role="status">
          {t('graph.filter.matched-nothing', {
            count: filter.conditions.length,
          })}
        </p>
      )}
    </section>
  )
}
