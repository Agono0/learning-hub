'use client'

/**
 * Search inside the private vault (ENC-033, ENC-111). The index is built in memory from the items
 * the unlocked session already decrypted, so a search costs no network call and leaves nothing on
 * disk. A locked vault has no search box and says it is locked; it never says "no results", because
 * those are different facts and only one of them is true.
 *
 * The rules live in `@learning-hub/core/vault/search`; this component holds the query, the opt-in
 * switch and the result rows.
 */
import React, { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  buildVaultIndex,
  vaultSearchState,
  type VaultSearchDoc,
} from '@learning-hub/core/vault/search'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface VaultSearchProps {
  locked: boolean
  items: readonly VaultSearchDoc[]
  /** A query to open with, for a link that lands on a search. */
  initialQuery?: string
  /** Open with 'search inside items' already on, from the saved setting. */
  initialSearchInside?: boolean
  onOpen?: (id: string) => void
}

export function VaultSearch({
  locked,
  items,
  initialQuery = '',
  initialSearchInside = false,
  onOpen,
}: VaultSearchProps) {
  const t = useAppTranslator().t
  const [query, setQuery] = useState(initialQuery)
  const [searchInside, setSearchInside] = useState(initialSearchInside)
  const index = useMemo(
    () => (locked ? null : buildVaultIndex(items, { searchInside })),
    [locked, items, searchInside],
  )
  const state = vaultSearchState({ locked, index, query, searchInside })

  if (state.state === 'locked')
    return (
      <p role="status" className="text-sm text-tertiary">
        {t('privatevault.search.locked')}
      </p>
    )

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          type="search"
          className="input input-icon-start"
          placeholder={t('privatevault.search.placeholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t('vaultkeys.search.aria')}
        />
      </div>
      <label className="flex items-center gap-2 text-xs text-tertiary py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={searchInside}
          onChange={(event) => setSearchInside(event.target.checked)}
        />
        {t('privatevault.search.inside')}
      </label>
      {state.state === 'results' && (
        <ul className="space-y-1">
          {state.hits.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-200 px-2 py-1.5 text-start text-sm dark:border-(--hub-border)"
                onClick={() => onOpen?.(hit.id)}
              >
                <span className="truncate">{hit.title}</span>
                {/* Where it matched, never what matched (ENC-033 rule 4). */}
                <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                  {hit.matched === 'title'
                    ? t('privatevault.search.match.title')
                    : t('privatevault.search.match.content')}
                </span>
              </button>
            </li>
          ))}
          {state.hits.length === 0 && <li className="text-sm text-tertiary">{t('privatevault.search.nothing')}</li>}
        </ul>
      )}
    </div>
  )
}
