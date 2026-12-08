'use client'

/**
 * The literature note of one source (spec 18/06 RWF-006 and RWF-012): create it, open it, insert the
 * kept highlights, and make the one review card a note can carry.
 *
 * The bar is deliberately small: it sits above the reader and never covers the page. It asks the
 * server what the source already has before offering to create anything, so the same button says
 * "create" on a source with no note and "open" on one that has it, instead of creating a second note.
 * A note whose source has been deleted and a note whose citation moved are both reported here, since
 * this is where the note is reached from.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, FileText, Plus, RefreshCw, Repeat } from 'lucide-react'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useReadingTranslator } from '@/components/reading/reading-locale'

interface NoteResponse {
  note: { id: number; title: string; fields: Record<string, string> | null } | null
  linkState?: 'linked' | 'broken'
  citation?: { changed: boolean; stored: string; current: string } | null
}

interface DeckSummary {
  id: number
  name: string
}

export function LiteratureNoteBar({ sourceId }: { sourceId: number }) {
  const { t } = useReadingTranslator()
  const [note, setNote] = useState<NoteResponse | null>(null)
  const [decks, setDecks] = useState<DeckSummary[]>([])
  const [deckId, setDeckId] = useState<number | null>(null)
  const [noteLine, setNoteLine] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // A read that threw used to land as "no note yet", which offered to create a second note, or as
  // an empty deck list, which left the review button dead with nothing said. It stays a failure.
  const [loadFailed, setLoadFailed] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<NoteResponse>(`/api/reading/${sourceId}/literature-note`)
      setNote(res)
      setLoadFailed(null)
    } catch (err) {
      setNote(null)
      setLoadFailed(err)
    }
  }, [sourceId])

  const loadDecks = useCallback(async () => {
    try {
      const res = await apiGet<{ decks: DeckSummary[] }>('/api/decks')
      setDecks(res.decks)
      setDeckId((current) => current ?? res.decks[0]?.id ?? null)
    } catch (err) {
      setDecks([])
      setLoadFailed(err)
    }
  }, [])

  useEffect(() => {
    void load()
    void loadDecks()
  }, [load, loadDecks])

  const create = async () => {
    setBusy(true)
    setNoteLine(null)
    try {
      const res = await apiSend<{ noteId: number; inserted: number }>(
        `/api/reading/${sourceId}/literature-note`,
        'POST',
        { insertHighlights: true, format: 'plain' },
      )
      setNoteLine(res.inserted > 0 ? t('l18.inbox.note.inserted', { count: res.inserted }) : null)
      await load()
    } catch {
      setNoteLine(t('l18.inbox.error'))
    } finally {
      setBusy(false)
    }
  }

  const insertQuotes = async () => {
    if (!note?.note) return
    setBusy(true)
    setNoteLine(null)
    try {
      const res = await apiSend<{ inserted: number }>(
        `/api/reading/notes/${note.note.id}/quotes`,
        'POST',
        {},
      )
      setNoteLine(
        res.inserted > 0
          ? t('l18.inbox.note.inserted', { count: res.inserted })
          : t('l18.inbox.note.none'),
      )
    } catch {
      setNoteLine(t('l18.inbox.error'))
    } finally {
      setBusy(false)
    }
  }

  const review = async () => {
    if (!note?.note || deckId === null) return
    setBusy(true)
    setNoteLine(null)
    try {
      await apiSend('/api/cards/from-note', 'POST', { noteId: note.note.id, deckId })
      setNoteLine(t('l18.inbox.review.created'))
    } catch (error) {
      // The refusal is the route's machine code, so read that. The error's own message can be a
      // fragment of a server page, and it never reaches the line the person reads.
      const code = error instanceof HubApiError ? error.code : null
      setNoteLine(
        code === 'no-quote'
          ? t('l18.inbox.review.noQuote')
          : code === 'no-title'
            ? t('l18.inbox.review.noTitle')
            : t('l18.inbox.error'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-2 py-1.5"
      data-testid="literature-note-bar"
    >
      <FileText aria-hidden className="size-4 text-tertiary" />
      {loadFailed ? (
        <span className="flex flex-wrap items-center gap-2" role="alert">
          <span className="text-sm">{t('l18.inbox.error')}</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setLoadFailed(null)
              void load()
              void loadDecks()
            }}
          >
            {t('s4.failure.retry')}
          </Button>
        </span>
      ) : note?.note ? (
        <>
          <Link href={`/notes?note=${note.note.id}`} className="text-sm hover:underline">
            {t('l18.inbox.note.open')}
          </Link>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void insertQuotes()}>
            <RefreshCw aria-hidden className="size-3.5" />
            {t('l18.inbox.note.insertQuotes')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || deckId === null}
            onClick={() => void review()}
          >
            <Repeat aria-hidden className="size-3.5" />
            {t('l18.inbox.review.title')}
          </Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void create()}>
          <Plus aria-hidden className="size-3.5" />
          {t('l18.inbox.note.create')}
        </Button>
      )}
      {note?.linkState === 'broken' ? (
        <span className="text-11 text-status-warning-text">{t('l18.inbox.note.brokenSource')}</span>
      ) : null}
      {note?.citation?.changed ? (
        <span className="text-11 text-status-warning-text">{t('l18.inbox.note.citationChanged')}</span>
      ) : null}
      {loadFailed ? (
        <span className="text-11 text-danger-text" role="alert">
          {t('l18.inbox.error')}
        </span>
      ) : null}
      {noteLine ? (
        <span className="text-11 text-tertiary" role="status">
          {noteLine}
        </span>
      ) : null}
      <BookOpen aria-hidden className="ms-auto size-3.5 text-tertiary" />
    </div>
  )
}
