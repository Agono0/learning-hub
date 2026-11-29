'use client'

/**
 * Session notes UI (spec 08 file 26): the in-session note panel
 * (AMB-2600), the end reflection (AMB-2601) and the notes list
 * (AMB-2602, 2606).
 *
 * All three are plain-text and local to the account. Nothing here
 * measures, ranks or sends the text anywhere except the notes API, and
 * the list header says so in two plain sentences (AMB-2606 rule 5).
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  createTranslator,
  highlightRanges,
  NOTE_MAX_CHARS,
  REFLECTION_AUTODISMISS_SECONDS,
  NOTE_UNDO_SECONDS,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { createAutosaver, offsetLabel, type Autosaver } from '@/lib/session-notes-client'

/**
 * Note panel shown beside the running timer. Opened by the "n" key or
 * the button, closed by Esc or Done. The timer is never touched, so a
 * note costs no focus time (AMB-2600 rule 1).
 */
export function SessionNotePanel({
  locale,
  onSave,
  onClose,
}: {
  locale: string
  /** Saves the whole text of this note (called on pauses and on close). */
  onSave(text: string): Promise<void>
  onClose(): void
}) {
  const { t } = createTranslator(locale)
  const [text, setText] = useState('')
  const areaRef = useRef<HTMLTextAreaElement | null>(null)
  const saverRef = useRef<Autosaver | null>(null)
  const saveRef = useRef(onSave)
  saveRef.current = onSave
  if (saverRef.current === null) saverRef.current = createAutosaver((v) => saveRef.current(v))

  // The panel opens because the user asked, so taking focus is expected.
  useEffect(() => {
    areaRef.current?.focus()
  }, [])

  const close = useCallback(() => {
    void saverRef.current?.flush().then(onClose)
  }, [onClose])

  return (
    <section className="panel w-full max-w-xl p-3" aria-label={t('focus.notes.panel')}>
      <textarea
        ref={areaRef}
        value={text}
        maxLength={NOTE_MAX_CHARS}
        placeholder={t('focus.notes.placeholder')}
        aria-label={t('focus.notes.panel')}
        onChange={(e) => {
          setText(e.target.value)
          saverRef.current?.change(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }}
        className="h-28 w-full resize-none rounded-lg border border-neutral-300 bg-transparent p-2 text-sm dark:border-neutral-700"
      />
      <div className="mt-2 flex items-center justify-between text-xs text-tertiary">
        <span>
          {text.length} / {NOTE_MAX_CHARS}
        </span>
        <button
          type="button"
          onClick={close}
          className="rounded-lg bg-hub-accent px-3 py-1.5 text-white"
        >
          {t('focus.notes.done')}
        </button>
      </div>
    </section>
  )
}

/**
 * The once-per-session reflection (AMB-2601). Skipping, or the 60
 * second auto-dismiss, saves nothing at all.
 */
export function ReflectionPrompt({
  locale,
  onSave,
  onDone,
}: {
  locale: string
  onSave(text: string): Promise<void>
  onDone(): void
}) {
  const { t } = createTranslator(locale)
  const [text, setText] = useState('')

  useEffect(() => {
    const id = setTimeout(onDone, REFLECTION_AUTODISMISS_SECONDS * 1000)
    return () => clearTimeout(id)
  }, [onDone])

  return (
    <section
      className="panel mt-3 flex flex-col gap-2 p-3"
      aria-label={t('focus.reflection.title')}
    >
      <p className="text-sm">{t('focus.reflection.title')}</p>
      <textarea
        value={text}
        maxLength={NOTE_MAX_CHARS}
        placeholder={t('focus.reflection.placeholder')}
        aria-label={t('focus.reflection.title')}
        onChange={(e) => setText(e.target.value)}
        className="h-20 w-full resize-none rounded-lg border border-neutral-300 bg-transparent p-2 text-sm dark:border-neutral-700"
      />
      <div className="flex justify-end gap-2 text-xs">
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
        >
          {t('focus.reflection.skip')}
        </button>
        <button
          type="button"
          disabled={text.trim() === ''}
          onClick={() => void onSave(text).then(onDone)}
          className="rounded-lg bg-hub-accent px-3 py-1.5 text-white disabled:opacity-50"
        >
          {t('focus.reflection.save')}
        </button>
      </div>
    </section>
  )
}

interface NoteRow {
  id: string
  sessionId: string | null
  kind: string
  body: string
  offsetSeconds: number
  inBreak: boolean
  subjectLabel: string | null
  createdAt: string
  editedAt: string | null
}

/** Body text with the searched words marked (ranges computed by core). */
function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = query.trim() === '' ? [] : highlightRanges(text, query)
  if (ranges.length === 0) return <>{text}</>
  const parts: ReactNode[] = []
  let at = 0
  ranges.forEach(([from, to], i) => {
    if (from > at) parts.push(text.slice(at, from))
    parts.push(<mark key={i}>{text.slice(from, to)}</mark>)
    at = to
  })
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

/**
 * Notes list: newest first, search, edit with an "edited" mark, delete
 * with a 10 second undo (AMB-2602). Notes of discarded sessions show
 * with no session link instead of vanishing.
 */
export function SessionNotesList({ locale }: { locale: string }) {
  const { t } = createTranslator(locale)
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [undo, setUndo] = useState<string | null>(null)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async (q: string) => {
    const res = await apiGet<{ notes?: NoteRow[] }>(
      `/api/session-notes${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
    ).catch(() => ({ notes: [] as NoteRow[] }))
    setNotes(res.notes ?? [])
  }, [])

  useEffect(() => {
    void load(query)
  }, [load, query])

  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current)
    },
    [],
  )

  const remove = async (id: string) => {
    await apiSend(`/api/session-notes/${id}`, 'DELETE')
    setUndo(id)
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setUndo(null), NOTE_UNDO_SECONDS * 1000)
    await load(query)
  }

  const restore = async () => {
    if (!undo) return
    await apiSend(`/api/session-notes/${undo}`, 'PATCH', { restore: true })
    setUndo(null)
    await load(query)
  }

  const saveEdit = async () => {
    if (!editing || editing.text.trim() === '') return
    await apiSend(`/api/session-notes/${editing.id}`, 'PATCH', { text: editing.text })
    setEditing(null)
    await load(query)
  }

  return (
    <section className="mt-4 w-full max-w-xl text-sm" aria-label={t('focus.notesList.title')}>
      <h3 className="font-medium">{t('focus.notesList.title')}</h3>
      <p className="mt-1 text-xs text-tertiary">{t('focus.notesList.privacy')}</p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('focus.notesList.search')}
        aria-label={t('focus.notesList.search')}
        className="mt-2 w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1.5 dark:border-neutral-700"
      />
      {undo && (
        <p className="mt-2 text-xs" role="status">
          {t('focus.notesList.deleted')}{' '}
          <button
            type="button"
            onClick={() => void restore()}
            className="text-hub-accent underline"
          >
            {t('focus.notesList.undo')}
          </button>
        </p>
      )}
      {notes.length === 0 ? (
        <p className="mt-2 text-xs text-tertiary">{t('focus.notesList.empty')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {notes.map((n) => (
            <li
              key={n.id}
              className="rounded-lg border border-neutral-200 p-2 dark:border-neutral-800"
            >
              {editing?.id === n.id ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    value={editing.text}
                    maxLength={NOTE_MAX_CHARS}
                    aria-label={t('focus.notesList.edit')}
                    onChange={(e) => setEditing({ id: n.id, text: e.target.value })}
                    className="h-20 w-full resize-none rounded-lg border border-neutral-300 bg-transparent p-2 dark:border-neutral-700"
                  />
                  <div className="flex justify-end gap-2 text-xs">
                    <button type="button" onClick={() => setEditing(null)}>
                      {t('focus.notesList.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveEdit()}
                      className="text-hub-accent"
                    >
                      {t('focus.notesList.save')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="whitespace-pre-wrap">
                    <Highlighted text={n.body} query={query} />
                  </p>
                  <p className="mt-1 text-xs text-tertiary">
                    {n.kind === 'reflection'
                      ? t('focus.notesList.reflection')
                      : t('focus.notesList.at', { time: offsetLabel(n.offsetSeconds) })}
                    {n.inBreak ? ` · ${t('focus.notesList.break')}` : ''}
                    {n.sessionId ? '' : ` · ${t('focus.notesList.unattached')}`}
                    {n.subjectLabel ? ` · ${n.subjectLabel}` : ''}
                    {n.editedAt
                      ? ` · ${t('focus.notesList.edited', { time: new Date(n.editedAt).toLocaleString(locale) })}`
                      : ''}
                  </p>
                  <div className="mt-1 flex gap-3 text-xs">
                    <button type="button" onClick={() => setEditing({ id: n.id, text: n.body })}>
                      {t('focus.notesList.edit')}
                    </button>
                    <button type="button" onClick={() => void remove(n.id)}>
                      {t('focus.notesList.delete')}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
