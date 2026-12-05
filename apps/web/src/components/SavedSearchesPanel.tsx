'use client'

/**
 * SavedSearchesPanel: saved searches and recent searches under the search box (spec 17.22, QRY-001 and
 * QRY-004). A saved search keeps the typed query only. Saved searches sync through
 * /api/saved-searches (migration 229, rule 6); the list loads in an effect, never during render, so
 * server and client markup match. Recent searches stay on this device, can be cleared in one tap,
 * and can be turned off (rule: history never leaves the device). Rules live in core
 * `capture/saved-search`.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Bookmark, History, Play, Trash2, X } from 'lucide-react'
import {
  MAX_SAVED_NAME,
  MAX_QUERY_LENGTH,
  addSavedSearch,
  findByQuery,
  parseHistory,
  recordSearch,
  removeSavedSearch,
  type SavedSearch,
  type SavedSearchError,
} from '@learning-hub/core/capture/saved-search'
import { useStoredSetting } from '@/lib/settings-store'
import { deleteSavedSearch, fetchSavedSearches, postSavedSearch } from '@/lib/saved-searches'
import type { TagChip as TagChipModel } from '@learning-hub/core/search/tag-chips'
import { TagChip } from '@/components/TagChip'
import { Button } from '@/ui'
import { cx } from '@/ui/cx'
import { StartSearchSessionSheet } from '@/components/StartSearchSessionSheet'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

const HISTORY_KEY = 'lh.capture.searchHistory.v1'
const HISTORY_OFF_KEY = 'lh.capture.searchHistoryOff.v1'
/** A search joins the history after the text has sat still this long, not on every keystroke. */
const HISTORY_SETTLE_MS = 1500

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function SavedSearchesPanel({
  query,
  onApply,
}: {
  query: string
  onApply: (q: string) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [saved, setSaved] = useState<(SavedSearch & { tagChips?: TagChipModel[] })[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [historyOff, setHistoryOff] = useState(false)
  const [ready, setReady] = useState(false)
  const [naming, setNaming] = useState(false)
  /** The saved search whose start-session sheet is open, if any (spec 10.57, RQS-001). */
  const [sessionFor, setSessionFor] = useState<{ name: string; query: string } | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<SavedSearchError | 'storage' | null>(null)

  useEffect(() => {
    // The synced list becomes the panel's state. The core record's id is the name: the name is the
    // unique handle everywhere (local rule, route path and sync natural key alike).
    let cancelled = false
    void fetchSavedSearches().then((list) => {
      if (cancelled) return
      setSaved(
        list.map((s) => ({
          id: s.name,
          name: s.name,
          query: s.query,
          createdAt: s.createdAt,
          tagChips: s.tagChips,
        })),
      )
      setReady(true)
    })
    setHistory(parseHistory(read(HISTORY_KEY)))
    setHistoryOff(read(HISTORY_OFF_KEY) === true)
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback((key: string, value: unknown): boolean => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  }, [])

  // Add to history once the query has settled.
  useEffect(() => {
    if (!ready || historyOff || query.trim() === '') return
    const id = window.setTimeout(() => {
      setHistory((h) => {
        const next = recordSearch(h, query)
        persist(HISTORY_KEY, next)
        return next
      })
    }, HISTORY_SETTLE_MS)
    return () => window.clearTimeout(id)
  }, [query, ready, historyOff, persist])

  const existing = findByQuery(saved, query)

  const save = () => {
    const r = addSavedSearch(saved, { name, query }, new Date())
    if (!r.ok) return setError(r.error)
    setSaved(r.list)
    setNaming(false)
    setName('')
    setError(null)
    // The server applies the same core rules, so a refusal here means the devices disagree about
    // the list (a duplicate made elsewhere); surface it instead of failing silently.
    void postSavedSearch({ name: r.saved.name, query: r.saved.query }).then((res) => {
      if (!res.ok) setError('storage')
    })
  }

  const remove = (id: string) => {
    setSaved(removeSavedSearch(saved, id))
    void deleteSavedSearch(id)
  }

  const toggleHistory = () => {
    const off = !historyOff
    setHistoryOff(off)
    persist(HISTORY_OFF_KEY, off)
    if (off) {
      setHistory([])
      persist(HISTORY_KEY, [])
    }
  }

  const clearHistory = () => {
    setHistory([])
    persist(HISTORY_KEY, [])
  }

  const errorText: Record<SavedSearchError | 'storage', string> = {
    'empty-name': t('l6.savedSearch.errEmptyName'),
    'name-too-long': t('l6.savedSearch.errNameLong', { max: MAX_SAVED_NAME }),
    'empty-query': t('l6.savedSearch.errEmptyQuery'),
    'query-too-long': t('l6.savedSearch.errQueryLong', { max: MAX_QUERY_LENGTH }),
    'duplicate-name': t('l6.savedSearch.errDuplicate'),
    limit: t('l6.savedSearch.errLimit'),
    'not-found': t('l6.savedSearch.errStorage'),
    storage: t('l6.savedSearch.errStorage'),
  }

  const chip =
    'inline-flex max-w-full items-center gap-1 rounded-full bg-black/5 px-3 py-1 text-sm text-secondary transition-colors duration-150 hover:text-strong dark:bg-white/10'

  if (!ready) return null

  return (
    <div dir={dir} className="mt-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-tertiary">
          <Bookmark className="h-3.5 w-3.5" aria-hidden /> {t('l6.savedSearch.saved')}
        </span>
        {saved.length === 0 && (
          <span className="text-xs text-tertiary">{t('l6.savedSearch.none')}</span>
        )}
        {saved.map((s) => (
          <span key={s.id} className={cx(chip, 'ps-3 pe-1')}>
            <button
              type="button"
              className="truncate focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              title={s.query}
              onClick={() => onApply(s.query)}
            >
              {s.name}
            </button>
            {s.tagChips?.some((c) => c.status === 'dead') ? (
              <span className="flex items-center gap-1">
                {s.tagChips
                  .filter((c) => c.status === 'dead')
                  .map((c) => (
                    <TagChip
                      key={c.value}
                      chip={c}
                      deadLabel={t('tags.chip.dead', { tag: c.value })}
                    />
                  ))}
              </span>
            ) : null}
            {/* Start a session from this saved search (RQS-001). The sheet decides the mode. */}
            <button
              type="button"
              aria-label={t('l6.searchSession.startFor', { name: s.name })}
              title={t('l6.searchSession.startFor', { name: s.name })}
              onClick={() => setSessionFor({ name: s.name, query: s.query })}
              className="rounded-full p-1 text-tertiary hover:text-rose-500 inline-flex items-center justify-center min-w-6 min-h-6 -mx-[2px] -my-[2px] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:-mx-[12px] [@media(pointer:coarse)]:-my-[12px]"
            >
              <Play className="h-3 w-3" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={t('l6.savedSearch.remove', { name: s.name })}
              title={t('l6.savedSearch.removeHint')}
              onClick={() => remove(s.id)}
              className="rounded-full p-1 text-tertiary hover:text-rose-500 inline-flex items-center justify-center min-w-6 min-h-6 -mx-[2px] -my-[2px] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:-mx-[12px] [@media(pointer:coarse)]:-my-[12px]"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </span>
        ))}
        {query.trim() !== '' && !existing && !naming && (
          <Button
            variant="ghost"
            onClick={() => {
              setNaming(true)
              setError(null)
            }}
          >
            {t('l6.savedSearch.saveThis')}
          </Button>
        )}
        {existing && query.trim() !== '' && (
          <span className="text-xs text-tertiary">
            {t('l6.savedSearch.alreadySaved', { name: existing.name })}
          </span>
        )}
      </div>

      {naming && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <input
            className="input w-56"
            autoFocus
            value={name}
            maxLength={MAX_SAVED_NAME * 2}
            placeholder={t('l6.savedSearch.namePlaceholder', { max: MAX_SAVED_NAME })}
            aria-label={t('l6.savedSearch.nameLabel')}
            aria-invalid={error ? true : undefined}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setNaming(false)
            }}
          />
          <Button type="submit">{t('l6.savedSearch.save')}</Button>
          <Button variant="ghost" onClick={() => setNaming(false)}>
            {t('l6.savedSearch.cancel')}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger-text">
          {errorText[error]}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-tertiary">
          <History className="h-3.5 w-3.5" aria-hidden /> {t('l6.savedSearch.recent')}
        </span>
        {historyOff ? (
          <span className="text-xs text-tertiary">{t('l6.savedSearch.historyOff')}</span>
        ) : history.length === 0 ? (
          <span className="text-xs text-tertiary">{t('l6.savedSearch.noRecent')}</span>
        ) : (
          history.slice(0, 6).map((h) => (
            <button key={h} type="button" className={chip} onClick={() => onApply(h)}>
              <span className="truncate">{h}</span>
            </button>
          ))
        )}
        {!historyOff && history.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="flex items-center gap-1 text-xs text-tertiary hover:text-rose-500"
          >
            <Trash2 className="h-3 w-3" aria-hidden /> {t('l6.savedSearch.clear')}
          </button>
        )}
        <button
          type="button"
          onClick={toggleHistory}
          className="text-xs text-tertiary underline-offset-2 hover:text-strong hover:underline"
        >
          {historyOff ? t('l6.savedSearch.turnOn') : t('l6.savedSearch.turnOff')}
        </button>
      </div>

      <StartSearchSessionSheet
        open={sessionFor !== null}
        onClose={() => setSessionFor(null)}
        search={sessionFor}
        onWiden={(wider) => {
          setSessionFor(null)
          onApply(wider)
        }}
      />
    </div>
  )
}
