'use client'

import { useCallback, useEffect, useState } from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import { scrubPath } from '@/lib/request-timing'
import {
  cachedReads,
  clearReadCache,
  describeCacheAge,
  dropCachedRead,
  type CachedReadSummary,
} from '@/lib/read-cache'

/**
 * Settings section that says what the app is holding on to.
 *
 * A read cache nobody can see is a privacy question and a trust question: the user should
 * be able to find out that a list from yesterday is stored on this device, and to throw it
 * away. Paths are shown scrubbed, because the list needs to say which screen, not which
 * record.
 *
 * Copy is English-only for now, like the rest of this settings block.
 */
/** `rq:` entries are react-query mirrors; the prefix is noise for a person reading a list. */
function label(path: string): string {
  return path.startsWith('rq:') ? path.slice(3) : scrubPath(path)
}

export function CachedReadsSection() {
  const [rows, setRows] = useState<CachedReadSummary[]>([])

  const refresh = useCallback(() => {
    setRows(cachedReads())
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white p-4 dark:bg-(--hub-panel)">
      <SectionHeader title="Saved answers" />
      <p className="mt-1 text-sm text-[var(--text-tertiary)]">
        The last answer from each screen, kept so a screen can still show something when the server
        cannot be reached. Anything older than a day is dropped on its own.
      </p>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--text-tertiary)]">Nothing saved yet.</p>
      ) : (
        <>
          <ul className="mt-3 space-y-1 text-sm">
            {rows.map((row) => (
              <li key={row.path} className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs">{label(row.path)}</span>
                <span className="text-[var(--text-tertiary)]">
                  {describeCacheAge(row.ageMs)}
                  {row.stale ? ' · old' : ''}
                </span>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => {
                    dropCachedRead(row.path)
                    refresh()
                  }}
                >
                  Forget
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-3 text-sm underline"
            onClick={() => {
              clearReadCache()
              refresh()
            }}
          >
            Forget all saved answers
          </button>
        </>
      )}
    </div>
  )
}
