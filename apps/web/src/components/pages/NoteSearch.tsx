'use client'
import React, { useState } from 'react'
import type { NoteHit } from '@learning-hub/core/note-system/index'
import { noteSearch } from '@/lib/notes-system-api'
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
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<NoteHit[] | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [seen, setSeen] = useState(0)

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
