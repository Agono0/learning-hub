'use client'

/**
 * Group rules and legend (spec 05.22 KNW-361): at most 10 groups, each a
 * rule on the shared condition model plus one of the 10 named tag colors.
 * First match wins, order changes by drag (up/down buttons expose the
 * same order to keyboard users). The legend lists every group with its
 * node count and letter code, so color is never the only cue (rule 6).
 */
import React, { useState } from 'react'
import {
  GRAPH_GROUP_CAP,
  GRAPH_GROUP_COLORS,
  type GraphGroup,
  type GraphGroupColor,
} from '@learning-hub/core/knowledge-graph/filter'
import { ConditionRows, defaultCondition, type Translate } from './FilterPanel'

/** The reason line the add button points at when the group cap is reached. */
export const GROUPS_CAP_REASON_ID = 'graph-groups-cap'

/**
 * aria wiring for the add-group button. It is `aria-disabled` rather than a native `disabled`
 * attribute so the cap reason stays announced; the handler keeps the click inert.
 */
export function addGroupControl(capReached: boolean): {
  'aria-disabled': boolean
  'aria-describedby': string | undefined
} {
  return {
    'aria-disabled': capReached,
    'aria-describedby': capReached ? GROUPS_CAP_REASON_ID : undefined,
  }
}

export interface GroupLegendEntry {
  name: string
  color: string
  code: string
  count: number
}

export function colorCode(name: string): string {
  return GRAPH_GROUP_COLORS.find((c) => c.name === name)?.code ?? '?'
}

export interface GroupsProps {
  t: Translate
  groups: GraphGroup[]
  onChange: (groups: GraphGroup[]) => void
  legend?: GroupLegendEntry[]
}

export function newGroup(index: number): GraphGroup {
  const color = GRAPH_GROUP_COLORS[index % GRAPH_GROUP_COLORS.length].name
  return { name: '', color, combine: 'all', conditions: [defaultCondition('tag')] }
}

export function Groups({ t, groups, onChange, legend = [] }: GroupsProps) {
  const [open, setOpen] = useState<number | null>(null)

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= groups.length) return
    const next = groups.slice()
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  const update = (i: number, patch: Partial<GraphGroup>) => {
    const next = groups.slice()
    next[i] = { ...next[i], ...patch }
    onChange(next)
  }

  return (
    <section aria-label={t('graph.groups.title')} className="text-sm" data-testid="graph-groups">
      <div className="flex items-center gap-2">
        <span className="font-medium">{t('graph.groups.title')}</span>
        <button
          type="button"
          {...addGroupControl(groups.length >= GRAPH_GROUP_CAP)}
          onClick={() => {
            if (groups.length >= GRAPH_GROUP_CAP) return
            onChange([...groups, newGroup(groups.length)])
          }}
          className="rounded border border-gray-300 px-2 py-0.5 disabled:opacity-50 dark:border-gray-700"
        >
          {t('graph.groups.add')}
        </button>
        {groups.length >= GRAPH_GROUP_CAP && (
          <span id={GROUPS_CAP_REASON_ID} className="text-xs text-gray-500">
            {t('graph.groups.cap', { cap: GRAPH_GROUP_CAP })}
          </span>
        )}
      </div>

      {groups.length > 0 && (
        <p className="mt-1 text-xs text-gray-500">{t('graph.groups.first-match')}</p>
      )}

      <ul className="mt-1">
        {groups.map((g, i) => (
          <li key={i} className="mt-1 rounded border border-gray-200 p-1 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-1">
              <span
                aria-hidden
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ background: g.color === 'gray' ? '#6b7280' : g.color }}
              >
                {colorCode(g.color)}
              </span>
              <input
                aria-label={t('graph.groups.name')}
                value={g.name}
                onChange={(e) => update(i, { name: e.target.value })}
                placeholder={t('graph.groups.name')}
                className="w-28 rounded border border-gray-300 px-1 py-0.5 dark:border-gray-700"
              />
              <select
                aria-label={t('graph.groups.color')}
                value={g.color}
                onChange={(e) => update(i, { color: e.target.value as GraphGroupColor })}
                className="rounded border border-gray-300 px-1 py-0.5 dark:border-gray-700"
              >
                {GRAPH_GROUP_COLORS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.code} · {t(`graph.groups.color.${c.name}`)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={t('graph.groups.up')}
                className="px-1 disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === groups.length - 1}
                aria-label={t('graph.groups.down')}
                className="px-1 disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="px-1 underline"
              >
                {t('graph.groups.rule')}
              </button>
              <button
                type="button"
                onClick={() => onChange(groups.filter((_, j) => j !== i))}
                aria-label={t('graph.groups.remove')}
                className="px-1 text-gray-500"
              >
                ×
              </button>
            </div>
            {open === i && (
              <ConditionRows
                t={t}
                conditions={g.conditions}
                onChange={(conditions) => update(i, { conditions })}
              />
            )}
          </li>
        ))}
      </ul>

      {legend.length > 0 && (
        <ul className="mt-2" aria-label={t('graph.groups.legend')} data-testid="group-legend">
          {legend.map((l) => (
            <li key={l.name} className="inline-flex items-center gap-1 pe-3 text-xs">
              <span
                aria-hidden
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: l.color }}
              />
              <span>
                {l.name} ({l.code}) · {t('graph.groups.legend-count', { count: l.count })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
