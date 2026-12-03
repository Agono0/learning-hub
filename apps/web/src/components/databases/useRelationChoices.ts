'use client'
import { useEffect, useMemo, useState } from 'react'
import type { DatabaseState } from '@learning-hub/core/databases/index'
import { relationChoices as fetchRelationChoices } from '@/lib/databases-api'

/**
 * The live rows of every database a relation property points at, keyed by database id (DBS-120).
 *
 * The picker offers these as its choices, so a pick can only ever name a live row: a reference
 * that is already dangling can be repaired, never created. The filter builder reads the same map,
 * so a relation filter names a row the same way the cell does instead of asking for an id. Each
 * target database is read once per mounted surface; a failure leaves that list empty and the
 * editor says so rather than offering a choice that does not exist.
 */
export function useRelationChoices(database: DatabaseState) {
  const [choices, setChoices] = useState<Record<string, { id: string; title: string }[]>>({})
  const wanted = useMemo(
    () => [
      ...new Set(
        database.properties
          .filter((property) => property.type === 'relation')
          .map((property) => property.config.relationId)
          .filter((id): id is string => typeof id === 'string' && id.length > 0),
      ),
    ],
    [database.properties],
  )
  useEffect(() => {
    let cancelled = false
    for (const id of wanted) {
      if (choices[id]) continue
      void fetchRelationChoices(id, database.workspaceId)
        .then((body) => {
          if (cancelled || !body?.rows) return
          const rows = body.rows
          setChoices((previous) => ({
            ...previous,
            [id]: rows.map((row) => ({ id: row.id, title: row.title ?? '' })),
          }))
        })
        .catch(() => undefined)
    }
    return () => {
      cancelled = true
    }
  }, [wanted, choices, database.workspaceId])
  return choices
}
