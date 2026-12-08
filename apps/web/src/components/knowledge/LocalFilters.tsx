'use client'

/**
 * Filter row of the local graph (spec 05.47 KNW-603 rule 9 and KNW-601
 * rule 4): the text search with Arabic-insensitive matching, the saved
 * filters of the workspace, and the named-group chips that colour the
 * graph. Placed under the depth and direction chips; it shows what is
 * filtered without covering the canvas.
 */
import React from 'react'
import { normalizeArabic } from '@learning-hub/core/designer/entity-picker'
import './knowledge-lane-catalogs'

export interface LocalGraphGroupRule {
  name: string
  color: string
  code: string
  count: number
}

export interface LocalGraphNamedGroup {
  name: string
  color: string
  conditions: { field: string; op: string; value?: unknown }[]
}

export interface LocalFilterRowProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  search: string
  onSearch: (value: string) => void
  /** Saved workspace filters, already filtered to this page or global. */
  savedFilters: { id: string; name: string }[]
  activeFilterId: string | null
  onPickFilter: (id: string | null) => void
  groups: LocalGraphNamedGroup[]
  legend: LocalGraphGroupRule[]
  groupsOn: boolean
  onToggleGroups: () => void
  onEditGroups: () => void
  filteredCount: number
  totalCount: number
}

/** Arabic-insensitive title match used by the row and the canvas dimming. */
export function titleMatchesSearch(title: string, search: string): boolean {
  const needle = normalizeArabic(search.trim())
  if (!needle) return true
  return normalizeArabic(title).includes(needle)
}

export function LocalFilters(props: LocalFilterRowProps) {
  const { t } = props
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="local-graph-filters">
      <label className="text-sm">
        <span className="sr-only">{t('graph.local.search')}</span>
        <input
          type="search"
          value={props.search}
          onChange={(e) => props.onSearch(e.target.value)}
          placeholder={t('graph.local.search')}
          className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
        />
      </label>
      {props.savedFilters.length > 0 && (
        <select
          aria-label={t('graph.local.saved-filters')}
          value={props.activeFilterId ?? ''}
          onChange={(e) => props.onPickFilter(e.target.value || null)}
          className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
        >
          <option value="">{t('graph.local.no-filter')}</option>
          {props.savedFilters.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        onClick={props.onToggleGroups}
        aria-pressed={props.groupsOn}
        className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
      >
        {t('graph.local.groups')}
      </button>
      {props.groupsOn && (
        <>
          {props.legend.map((g) => (
            <span
              key={g.name}
              className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-2 py-0.5 text-xs dark:border-neutral-700"
              title={t('graph.local.group-count', { name: g.name, count: g.count })}
            >
              <span
                aria-hidden
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: g.color }}
              />
              {g.name} · {g.count}
            </span>
          ))}
          <button type="button" onClick={props.onEditGroups} className="text-xs underline">
            {t('graph.local.edit-groups')}
          </button>
        </>
      )}
      {props.filteredCount > 0 && (
        <span className="text-xs text-neutral-500" role="status">
          {t('graph.local.filtered-count', {
            count: props.filteredCount ?? 0,
            total: props.totalCount ?? 0,
          })}
        </span>
      )}
    </div>
  )
}
