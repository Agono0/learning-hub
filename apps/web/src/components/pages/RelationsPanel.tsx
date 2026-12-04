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

/**
 * The relations this page sits in, read from both sides (KNW-182): what this page wrote reads as
 * its own word, what only the other page wrote reads as the inverse, and the pair that disagrees or
 * loops says so in words, not only in colour.
 */
export function RelationsView({
  rows,
  t = t0,
}: {
  rows: readonly RelationViewRow[]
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
      {rows.length === 0 ? (
        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
          {t('relations.empty')}
        </p>
      ) : (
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
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!workspaceId || !pageId) return
    let live = true
    apiGet<{ rows: RelationViewRow[] }>(`/api/pages/${encodeURIComponent(pageId)}/relations-view`, {
      workspaceId,
    })
      .then((body) => {
        if (!live) return
        setRows(body.rows)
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
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('relations.failed')}
      </p>
    )
  return <RelationsView rows={rows} t={translate} />
}
