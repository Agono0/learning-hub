'use client'
import React, { useEffect, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { relationSources } from '@/lib/databases-api'
import './databases-lane-catalogs'

/**
 * What points at this row (DBS-120 rule 4).
 *
 * A relation that only reads forwards is half a relation: this is the reverse side, read from
 * the same cells the grid already renders through the relations route. It shows row titles, and
 * says so plainly when nothing links here rather than rendering an empty list.
 */
export function DatabaseRelationSources({
  databaseId,
  workspaceId,
  propertyId,
  rowId,
  titleOf,
  t,
}: {
  databaseId: string
  workspaceId: string
  propertyId: string
  rowId: string
  /** The title of a source row id, or '' when the grid does not have it. */
  titleOf: (id: string) => string
  t: Translator['t']
}) {
  const [sources, setSources] = useState<string[] | null>(null)
  useEffect(() => {
    let cancelled = false
    setSources(null)
    void relationSources(databaseId, workspaceId, propertyId, rowId)
      .then((body) => {
        if (!cancelled && Array.isArray(body?.sources)) setSources(body.sources)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [databaseId, workspaceId, propertyId, rowId])
  if (sources === null) return null
  if (sources.length === 0)
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {t('database.relation.noSources')}
      </p>
    )
  return (
    <ul aria-label={t('database.relation.sources')} className="text-xs">
      {sources.map((id) => (
        <li key={id}>{titleOf(id) || t('database.presentation.untitled')}</li>
      ))}
    </ul>
  )
}

/**
 * The reverse side, opened from a relation cell (DBS-120 rule 4).
 *
 * The grid reads forwards by default; this is the disclosure that answers "and what points at
 * it". It stays closed until asked, because the answer costs one read per linked row and most
 * cells are read, not investigated.
 */
export function DatabaseRelationSourcesToggle({
  databaseId,
  workspaceId,
  propertyId,
  targets,
  titleOf,
  t,
}: {
  databaseId: string
  workspaceId: string
  propertyId: string
  targets: readonly string[]
  titleOf: (id: string) => string
  t: Translator['t']
}) {
  const [open, setOpen] = useState(false)
  if (targets.length === 0) return null
  return (
    <div className="text-xs">
      <button
        type="button"
        className="rounded border border-neutral-300 px-1.5 text-xs dark:border-neutral-600"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
      >
        {t('database.relation.sources')}
      </button>
      {open && (
        <div className="mt-1 space-y-1">
          {targets.map((id) => (
            <div key={id}>
              <p className="font-medium">{titleOf(id) || t('database.presentation.untitled')}</p>
              <DatabaseRelationSources
                databaseId={databaseId}
                workspaceId={workspaceId}
                propertyId={propertyId}
                rowId={id}
                titleOf={titleOf}
                t={t}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
