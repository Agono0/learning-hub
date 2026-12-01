'use client'
import React, { useEffect, useMemo, useState } from 'react'
import type { NoteHit } from '@learning-hub/core/note-system/index'
import { createTranslator } from '@learning-hub/core'
import { noteSearch } from '@/lib/notes-system-api'
import {
  addSavedSearch,
  deleteSavedSearch,
  fetchSavedSearches,
  hasSavedName,
  isQuerySaved,
  patchSavedSearch,
  postSavedSearch,
  removeSavedSearch,
  type SavedSearch,
} from '@/lib/saved-searches'
import { useStoredSetting } from '@/lib/settings-store'
import { useNotesText } from './useNotesText'

interface Props {
  workspaceId: string
  classes: string
  /** Text pushed in from the tag pane or the properties panel (a `#tag` or `[name:value]`). */
  seed: { query: string; n: number } | null
  mayLeave: () => Promise<boolean>
  onOpenPage: (id: string) => void
  onError: (message: string) => void
}

/**
 * Search over note text, titles, tags and typed properties with one query line, for example
 * `meeting #project/alpha [status:open] -draft`. Results show a snippet around the first match.
 */
export function NoteSearch({ workspaceId, classes, seed, mayLeave, onOpenPage, onError }: Props) {
  const { t } = useNotesText()
  const locale = useStoredSetting<string>('language.locale')
  const { t: tL6 } = useMemo(() => createTranslator(locale), [locale])
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<NoteHit[] | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [seen, setSeen] = useState(0)
  const [saved, setSaved] = useState<SavedSearch[]>([])
  const [saveName, setSaveName] = useState('')

  // Saved searches sync through /api/saved-searches (migration 229). They load in an effect, never
  // at render, so server and browser markup match on first paint. The list shows name and query
  // only; the server's createdAt is dropped here because nothing in this box displays it.
  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    void fetchSavedSearches(workspaceId).then((list) => {
      if (!cancelled) setSaved(list.map(({ name, query }) => ({ name, query })))
    })
    return () => {
      cancelled = true
    }
  }, [workspaceId])

  // Save the typed query under the given name (the query itself when the name is blank). A name
  // that already exists updates its stored query, matching the local list rule.
  async function save() {
    if (!query.trim()) return
    const effectiveName = (saveName.trim() || query.trim()).slice(0, 80)
    const existed = hasSavedName(saved, effectiveName)
    setSaved(addSavedSearch(saved, saveName, query))
    setSaveName('')
    const r = existed
      ? await patchSavedSearch(effectiveName, { query: query.trim() })
      : await postSavedSearch({ name: effectiveName, query: query.trim() })
    if (!r.ok) onError(tL6('l6.savedSearch.errStorage'))
  }

  function removeSaved(name: string) {
    setSaved(removeSavedSearch(saved, name))
    void deleteSavedSearch(name)
  }

  async function run(text: string) {
    if (!workspaceId) return
    try {
      const r = await noteSearch(workspaceId, text)
      setHits(r.hits)
      setTruncated(r.truncated)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }
  // A new seed (the user picked a tag or a property elsewhere) fills the box and runs the search.
  if (seed && seed.n !== seen) {
    setSeen(seed.n)
    setQuery(seed.query)
    void run(seed.query)
  }

  return (
    <section
      aria-label={t('notes.search.title')}
      className="my-3 border-t pt-3"
      data-testid="note-search"
    >
      <h2 className="text-sm font-medium">{t('notes.search.title')}</h2>
      <form
        className="my-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void run(query)
        }}
      >
        <input
          type="search"
          dir="auto"
          aria-label={t('notes.search.title')}
          placeholder={t('notes.search.placeholder')}
          className={`${classes} min-w-0 flex-1`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className={classes} type="submit">
          {t('notes.search.go')}
        </button>
      </form>
      <div className="my-2" data-testid="saved-searches">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <input
            dir="auto"
            aria-label={t('notes.search.saveName')}
            placeholder={t('notes.search.saveName')}
            className={`${classes} min-w-0 flex-1`}
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
          />
          <button
            className={classes}
            type="submit"
            disabled={!query.trim() || isQuerySaved(saved, query)}
          >
            {t('notes.search.save')}
          </button>
        </form>
        <h3 className="mt-2 text-sm font-medium">{t('notes.search.saved')}</h3>
        {saved.length === 0 ? (
          <p className="text-sm opacity-70">{t('notes.search.noSaved')}</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {saved.map((s) => (
              <li key={s.name} className="flex items-center gap-2">
                <button
                  className="min-h-11 flex-1 truncate text-start text-sm underline"
                  dir="auto"
                  aria-label={`${t('notes.search.runSaved')} ${s.name}`}
                  onClick={() => {
                    setQuery(s.query)
                    void run(s.query)
                  }}
                >
                  {s.name}
                </button>
                <button
                  className="min-h-11 min-w-11 text-sm"
                  aria-label={`${t('notes.search.removeSaved')} ${s.name}`}
                  onClick={() => removeSaved(s.name)}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hits && hits.length === 0 && <p className="text-sm opacity-70">{t('notes.search.none')}</p>}
      {hits?.map((h) => (
        <button
          key={h.id}
          dir="auto"
          className="mt-1 block min-h-11 w-full text-start text-sm"
          onClick={async () => {
            if (await mayLeave()) onOpenPage(h.id)
          }}
        >
          <span className="block font-medium underline">{h.title || h.id}</span>
          <span className="block opacity-70">{h.snippet}</span>
        </button>
      ))}
      {truncated && <p className="text-sm opacity-70">{t('notes.search.truncated')}</p>}
    </section>
  )
}
