'use client'
import React, { useEffect, useState } from 'react'
import {
  askAboutResults,
  copyResultSnippet,
  exportSearchResults,
  noteSearch,
  type NoteSearchHit,
} from '@/lib/notes-system-api'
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
import { SearchResultRow } from '@/components/search/SearchResultRow'
import { SearchResultsToolbar } from '@/components/search/SearchResultsToolbar'
import type { SearchExportFormat } from '@learning-hub/core/search/export'
import { shareTarget } from '@learning-hub/core/search/share'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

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
  const { t: tL6 } = useAppTranslator(locale)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<NoteSearchHit[] | null>(null)
  const [truncated, setTruncated] = useState(false)
  /** Rows the route dropped because this reader may not open them; the toolbar says so. */
  const [leftOut, setLeftOut] = useState(0)
  const [format, setFormat] = useState<SearchExportFormat>('markdown')
  const [answer, setAnswer] = useState('')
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
      setLeftOut(r.leftOutCount)
      setAnswer('')
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  /** Export what is on screen. The rows go to the route, never the query, so the file matches. */
  async function exportRows(next: SearchExportFormat) {
    if (!workspaceId || !hits?.length) return
    try {
      const r = await exportSearchResults(workspaceId, query, next, hits)
      if (!r.ok) {
        onError(tL6(r.messageKey))
        return
      }
      const url = URL.createObjectURL(new Blob([r.body], { type: r.mimeType }))
      const link = document.createElement('a')
      link.href = url
      link.download = r.fileName
      link.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  /** Ask about what is on screen. The route drops any page this reader may not open. */
  async function ask() {
    if (!workspaceId || !hits?.length) return
    try {
      const r = await askAboutResults(workspaceId, query, hits)
      setAnswer(r.ok ? [r.answer, r.footer].filter(Boolean).join('\n\n') : r.message)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  /** Copy through the copy route, so the attribution and the no-copy rule are the server's. */
  async function copyRow(row: { pageId: string; title: string; snippet: string }) {
    if (!workspaceId) return
    try {
      // The copy route refuses with its own message id (403 not readable or no-copy, 404 gone,
      // 409 not current), so a refusal arrives here as a thrown error, not a false result.
      const r = await copyResultSnippet(workspaceId, row.pageId, row.title, row.snippet)
      await navigator.clipboard?.writeText(r.text)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  /** Share puts the page at the block on the clipboard; access is decided when it is opened. */
  async function shareRow(row: { pageId: string; blockId: string | null; canShare: boolean }) {
    const target = shareTarget(row)
    if (target.hidden) return
    await navigator.clipboard?.writeText(`${window.location.origin}${target.path}`)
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
      {hits && hits.length > 0 ? (
        <SearchResultsToolbar
          rowCount={hits.length}
          leftOutCount={leftOut}
          format={format}
          t={tL6}
          onExport={(next) => {
            setFormat(next)
            void exportRows(next)
          }}
          onAsk={() => void ask()}
        />
      ) : null}
      <ul className="m-0 list-none p-0">
        {hits?.map((h) => (
          <SearchResultRow
            key={h.id}
            query={query}
            t={tL6}
            result={{
              pageId: h.id,
              blockId: null,
              title: h.title,
              snippet: h.snippet,
              canCopy: h.canCopy,
              canShare: h.canShare,
            }}
            onOpen={async (row) => {
              if (await mayLeave()) onOpenPage(row.pageId)
            }}
            onCopy={(row) => void copyRow(row)}
            onShare={(row) => void shareRow(row)}
          />
        ))}
      </ul>
      {answer ? (
        <p className="whitespace-pre-line text-sm" dir="auto" role="status">
          {answer}
        </p>
      ) : null}
      {truncated && <p className="text-sm opacity-70">{t('notes.search.truncated')}</p>}
    </section>
  )
}
