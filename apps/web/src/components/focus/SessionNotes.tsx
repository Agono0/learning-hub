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
  highlightRanges,
  NOTE_MAX_CHARS,
  REFLECTION_AUTODISMISS_SECONDS,
  NOTE_UNDO_SECONDS,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure } from '@/lib/write-failure'
import {
  createAutosaver,
  noteLimitState,
  noteSaveErrorKey,
  offsetLabel,
  type Autosaver,
} from '@/lib/session-notes-client'
import { useAppTranslator } from '@/lib/use-app-translator'

type Tr = (key: string, params?: Record<string, string | number>) => string

/**
 * Character counter under a note field. Quiet until 90% of the limit, then it says how many
 * characters are left, and at the limit it says that longer text is cut. Announced politely
 * only when the state changes, never on every keystroke.
 */
function NoteCounter({ length, t }: { length: number; t: Tr }) {
  const state = noteLimitState(length, NOTE_MAX_CHARS)
  const tone =
    state === 'ok'
      ? 'text-tertiary'
      : state === 'near'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-rose-600 dark:text-rose-400'
  return (
    <span className="flex flex-col">
      <span className={tone}>
        <bdi dir="ltr">{t('studios.notes.count', { count: length, max: NOTE_MAX_CHARS })}</bdi>
      </span>
      <span className={`sr-only`} role="status" aria-live="polite">
        {state === 'near'
          ? t('studios.notes.left', { left: NOTE_MAX_CHARS - length })
          : state === 'at'
            ? t('studios.notes.atLimit', { max: NOTE_MAX_CHARS })
            : ''}
      </span>
      {state === 'at' && (
        <span className="text-rose-600 dark:text-rose-400">
          {t('studios.notes.atLimit', { max: NOTE_MAX_CHARS })}
        </span>
      )}
    </span>
  )
}

/** Inline save failure with the reason and a retry. The text stays in the field. */
function NoteError({ message, onRetry, t }: { message: string; onRetry?: () => void; t: Tr }) {
  return (
    <p
      role="alert"
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-rose-300/60 bg-rose-50/60 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-300"
    >
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="underline underline-offset-2">
          {t('studios.notes.retry')}
        </button>
      )}
    </p>
  )
}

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
  const { t } = useAppTranslator(locale)
  const [text, setText] = useState('')
  const areaRef = useRef<HTMLTextAreaElement | null>(null)
  const saverRef = useRef<Autosaver | null>(null)
  const saveRef = useRef(onSave)
  saveRef.current = onSave
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | { error: string }>('idle')
  const failedRef = useRef(false)
  if (saverRef.current === null) {
    saverRef.current = createAutosaver(async (v) => {
      setStatus('saving')
      try {
        await saveRef.current(v)
        failedRef.current = false
        setStatus('saved')
      } catch (e) {
        failedRef.current = true
        setStatus({ error: noteSaveErrorKey(e) })
        throw e
      }
    })
  }

  // The panel opens because the user asked, so taking focus is expected.
  useEffect(() => {
    areaRef.current?.focus()
  }, [])

  const close = useCallback(() => {
    // A failed save keeps the panel open so the text is not lost.
    void saverRef.current?.flush().then(() => {
      if (!failedRef.current) onClose()
    })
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
      {typeof status === 'object' && (
        <NoteError
          message={t(status.error, { max: NOTE_MAX_CHARS })}
          onRetry={() => void saverRef.current?.flush()}
          t={t}
        />
      )}
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-tertiary">
        <span className="flex items-start gap-3">
          <NoteCounter length={text.length} t={t} />
          <span role="status" aria-live="polite">
            {status === 'saving'
              ? t('studios.notes.saving')
              : status === 'saved'
                ? t('studios.notes.saved')
                : ''}
          </span>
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
  const { t } = useAppTranslator(locale)
  const [text, setText] = useState('')
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = () => {
    setSaving(true)
    setErrorKey(null)
    onSave(text).then(onDone, (e) => {
      setErrorKey(noteSaveErrorKey(e))
      setSaving(false)
    })
  }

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
      <div className="flex items-start justify-between gap-2 text-xs text-tertiary">
        <NoteCounter length={text.length} t={t} />
        <span role="status" aria-live="polite">
          {saving ? t('studios.notes.saving') : ''}
        </span>
      </div>
      {errorKey && (
        <NoteError message={t(errorKey, { max: NOTE_MAX_CHARS })} onRetry={save} t={t} />
      )}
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
          disabled={text.trim() === '' || saving}
          onClick={save}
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
  const { t } = useAppTranslator(locale)
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [undo, setUndo] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async (q: string) => {
    try {
      const res = await apiGet<{ notes?: NoteRow[] }>(
        `/api/session-notes${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
      )
      setNotes(res.notes ?? [])
      setListError(null)
    } catch {
      setNotes([])
      setListError('studios.notes.failed')
    } finally {
      setLoaded(true)
    }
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
    try {
      await apiSend(`/api/session-notes/${id}`, 'DELETE')
    } catch (err) {
      // The note is still there, so offering undo would be a lie.
      reportWriteFailure(err, 'that note delete')
      return
    }
    setUndo(id)
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setUndo(null), NOTE_UNDO_SECONDS * 1000)
    await load(query)
  }

  const restore = async () => {
    if (!undo) return
    try {
      await apiSend(`/api/session-notes/${undo}`, 'PATCH', { restore: true })
    } catch (err) {
      reportWriteFailure(err, 'that note restore')
      return
    }
    setUndo(null)
    await load(query)
  }

  const saveEdit = async () => {
    if (!editing || editing.text.trim() === '') return
    try {
      await apiSend(`/api/session-notes/${editing.id}`, 'PATCH', { text: editing.text })
    } catch (e) {
      // Keep the editor open with the text so nothing is lost.
      setListError(
        noteSaveErrorKey(e) === 'studios.notes.tooLong'
          ? 'studios.notes.tooLong'
          : 'studios.notes.editFailed',
      )
      return
    }
    setListError(null)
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
          <button type="button" onClick={() => void restore()} className="text-ac-text underline">
            {t('focus.notesList.undo')}
          </button>
        </p>
      )}
      {listError && (
        <NoteError
          message={t(listError, { max: NOTE_MAX_CHARS })}
          onRetry={() => void load(query)}
          t={t}
        />
      )}
      {!loaded ? (
        <p className="mt-2 text-xs text-tertiary" role="status">
          {t('studios.notes.loading')}
        </p>
      ) : notes.length === 0 ? (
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
                  <div className="flex items-start justify-between gap-2 text-xs text-tertiary">
                    <NoteCounter length={editing.text.length} t={t} />
                  </div>
                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null)
                        setListError(null)
                      }}
                    >
                      {t('focus.notesList.cancel')}
                    </button>
                    <button type="button" onClick={() => void saveEdit()} className="text-ac-text">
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
