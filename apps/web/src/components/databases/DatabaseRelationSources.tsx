'use client'
import React, { useEffect, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'

/**
 * What points at this row (DBS-120 rule 4).
 *
 * A relation that only reads forwards is half a relation: this is the reverse side, read from
 * the same cells the grid already renders through the relations route. It shows row titles, and
 * says so plainly when nothing links here rather than rendering an empty list.
 */
export function DatabaseRelationSources({
  databaseId,
  propertyId,
  rowId,
  titleOf,
  t,
}: {
  databaseId: string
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
    void fetch(
      `/api/databases/${databaseId}/relations?propertyId=${propertyId}&targetRowId=${rowId}`,
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { sources?: string[] } | null) => {
        if (!cancelled && Array.isArray(body?.sources)) setSources(body.sources)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [databaseId, propertyId, rowId])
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
