'use client'
import React, { useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { RelationRow } from '@learning-hub/core/knowledge-graph/link-inverse'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  'link.type.related': 'related',
  'link.type.supports': 'supports',
  'link.type.contradicts': 'contradicts',
  'link.type.refines': 'refines',
  'link.type.parent-of': 'parent of',
  'link.type.prereq': 'requires before it',
  'link.inverse.related': 'related',
  'link.inverse.supports': 'supported by',
  'link.inverse.contradicts': 'contradicted by',
  'link.inverse.refines': 'refined by',
  'link.inverse.parent-of': 'child of',
  'link.inverse.prereq': 'requires before',
  'link.relation.mutual': 'Mutual',
  'link.relation.contradiction': 'These two notes disagree',
  'link.relation.cycle': 'This prerequisite loops',
  'relations.title': 'Relations',
  'relations.empty': 'No typed relations on this page yet.',
  'relations.untitled': 'Untitled page',
  'relations.failed': 'The relations could not be read.',
  'relations.pinned-title': 'Pinned pages',
  'relations.pinned.out': 'Pinned from this page',
  'relations.pinned.in': 'Pinned from the other page',
  'relations.pinned.both': 'Pinned both ways',
  'relations.pinned.one-way': 'one way',
  'relations.pinned.trashed': 'In the trash',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export type RelationViewRow = RelationRow & { otherTitle: string | null }

/** One stored relation edge touching the page (KNW-531): a pinned page, either side, or both. */
export interface RelationEdgeRow {
  otherId: string
  otherTitle: string | null
  propertyName: string
  direction: 'out' | 'in' | 'both'
  dimmed: boolean
}

/**
 * The relations this page sits in, read from both sides (KNW-182): what this page wrote reads as
 * its own word, what only the other page wrote reads as the inverse, and the pair that disagrees or
 * loops says so in words, not only in colour.
 */
export function RelationsView({
  rows,
  edges = [],
  t = t0,
}: {
  rows: readonly RelationViewRow[]
  edges?: readonly RelationEdgeRow[]
  t?: Translate
}) {
  return (
    <section
      data-testid="relations-panel"
      aria-label={t('relations.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('relations.title')}
      </h2>
      {rows.length === 0 && edges.length === 0 ? (
        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
          {t('relations.empty')}
        </p>
      ) : null}
      {rows.length === 0 ? null : (
        <ul className="mt-2 space-y-2">
          {rows.map((row) => (
            <li
              key={`${row.direction}:${row.otherId}:${row.type}`}
              data-direction={row.direction}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-700 dark:text-neutral-300"
            >
              <span className="text-neutral-500 dark:text-neutral-400">{t(row.labelKey)}</span>
              <span className="font-medium">{row.otherTitle ?? t('relations.untitled')}</span>
              {row.mutual ? (
                <span className="rounded-full border border-neutral-300 px-2 dark:border-neutral-600">
                  {t('link.relation.mutual')}
                </span>
              ) : null}
              {row.warning === 'contradiction' ? (
                <span role="status" className="text-amber-700 dark:text-amber-400">
                  {t('link.relation.contradiction')}
                </span>
              ) : null}
              {row.cycle ? (
                <span role="status" className="text-amber-700 dark:text-amber-400">
                  {t('link.relation.cycle')}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {edges.length === 0 ? null : (
        <div className="mt-3">
          <h3 className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            {t('relations.pinned-title')}
          </h3>
          <ul className="mt-1 space-y-1">
            {edges.map((edge) => (
              <li
                key={`${edge.otherId}:${edge.propertyName}`}
                data-direction={edge.direction}
                data-dimmed={edge.dimmed ? 'true' : 'false'}
                className={`flex flex-wrap items-center gap-x-2 text-xs text-neutral-700 dark:text-neutral-300 ${edge.dimmed ? 'opacity-60' : ''}`}
              >
                <span className="font-medium">{edge.otherTitle ?? t('relations.untitled')}</span>
                <span className="text-neutral-500 dark:text-neutral-400">
                  {t(`relations.pinned.${edge.direction}`)}
                  {edge.propertyName === 'pinned-one-way'
                    ? `, ${t('relations.pinned.one-way')}`
                    : ''}
                </span>
                {edge.dimmed ? (
                  <span className="text-amber-700 dark:text-amber-400">
                    {t('relations.pinned.trashed')}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/** The panel as the app mounts it: this page's relations from the route. */
export function RelationsPanel({
  workspaceId = '',
  pageId = '',
  refreshKey = 0,
  t,
}: {
  workspaceId?: string
  pageId?: string
  /** Changes when a link type was saved, so the panel reads the other side again. */
  refreshKey?: number
  t?: Translate
}) {
  const translate = t ?? t0
  const [rows, setRows] = useState<RelationViewRow[]>([])
  const [edges, setEdges] = useState<RelationEdgeRow[]>([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void refreshKey
    if (!workspaceId || !pageId) return
    let live = true
    apiGet<{ rows: RelationViewRow[]; edges: RelationEdgeRow[] }>(
      `/api/pages/${encodeURIComponent(pageId)}/relations-view`,
      {
        workspaceId,
      },
    )
      .then((body) => {
        if (!live) return
        setRows(body.rows)
        setEdges(body.edges)
        setFailed(false)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [workspaceId, pageId, refreshKey])
  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-danger-text">
        {translate('relations.failed')}
      </p>
    )
  return <RelationsView rows={rows} edges={edges} t={translate} />
}
