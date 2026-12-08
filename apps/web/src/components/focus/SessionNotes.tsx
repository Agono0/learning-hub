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
import Link from 'next/link'
import {
  highlightRanges,
  REFLECTION_AUTODISMISS_SECONDS,
  NOTE_UNDO_SECONDS,
} from '@learning-hub/core/focus/session-notes'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/session-notes'
import {
  deleteOffline,
  planFlush,
  readQueue,
  syncWarningKey,
  unsyncedDays,
  upsertQueued,
  writeLocal,
  writeQueue,
  type QueuedNote,
  type QueueStorage,
} from '@learning-hub/core/focus/notes/note-sync'
import {
  attachBody,
  offerAttach,
  subjectDisplay,
  type SessionSubject,
} from '@learning-hub/core/focus/notes/note-subject'
import {
  clearSharedNotes,
  readSharedNotes,
  saveSharedNote,
  visibleNotes,
  type SharedStoreNote,
} from '@learning-hub/core/focus/notes/shared-device-notes'
import { AUTH_REQUIRED_EVENT, apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import {
  createAutosaver,
  noteLimitState,
  noteSaveErrorKey,
  offsetLabel,
  type Autosaver,
} from '@/lib/session-notes-client'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type Tr = (key: string, params?: Record<string, string | number>) => string

/** Fired on `window` after the local queue or the shared-device store changed. */
export const NOTES_CHANGED_EVENT = 'lh:focus-notes-changed'

function deviceStorage(kind: 'local' | 'session'): QueueStorage | null {
  try {
    if (typeof window === 'undefined') return null
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

function announceChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(NOTES_CHANGED_EVENT))
}

interface NoteRow {
  id: string
  sessionId: string | null
  kind: string
  body: string
  offsetSeconds: number
  inBreak: boolean
  subjectLabel: string | null
  subjectId?: string | null
  subjectKind?: string | null
  createdAt: string
  editedAt: string | null
}

function postQueued(n: QueuedNote) {
  return apiSend('/api/session-notes', 'POST', {
    id: n.id,
    text: n.text,
    kind: 'note',
    offsetSeconds: n.offsetSeconds,
    inBreak: n.inBreak,
  })
}

async function runFlush(storage: QueueStorage | null): Promise<boolean> {
  if (readQueue(storage).length === 0) return false
  let remote: NoteRow[]
  try {
    remote = (await apiGet<{ notes?: NoteRow[] }>('/api/session-notes')).notes ?? []
  } catch {
    return false // offline or refused: everything stays queued
  }
  const byId = new Map(remote.map((r) => [r.id, r]))
  let changed = false
  for (const local of readQueue(storage)) {
    const row = byId.get(local.id)
    const plan = planFlush(
      local,
      row ? { id: row.id, text: row.body, updatedAt: row.editedAt ?? row.createdAt } : null,
    )
    try {
      if (plan.action === 'delete') await apiSend(`/api/session-notes/${plan.id}`, 'DELETE')
      else if (plan.action === 'write') await postQueued(plan.note)
      else if (plan.action === 'conflict') {
        await postQueued(plan.shown)
        await postQueued(plan.conflictCopy)
      } else await postQueued(plan.conflictCopy)
    } catch {
      continue // this note stays queued; the next reconnect tries again
    }
    // An edit made while this one was in flight is a different updatedAt and stays queued.
    const rest = readQueue(storage).filter(
      (n) => !(n.id === local.id && n.updatedAt === local.updatedAt),
    )
    writeQueue(storage, rest)
    changed = true
  }
  if (changed) announceChange()
  return changed
}

let flushing: Promise<boolean> | null = null

/** Sends the queued notes once. Two callers at the same moment share one run. */
export function flushNoteQueue(
  storage: QueueStorage | null = deviceStorage('local'),
): Promise<boolean> {
  if (!flushing) {
    flushing = runFlush(storage).finally(() => {
      flushing = null
    })
  }
  return flushing
}

/** Flushes the queue on mount and each time the browser comes back online. */
function useQueueFlush(enabled: boolean, onSynced?: () => void) {
  const syncedRef = useRef(onSynced)
  syncedRef.current = onSynced
  useEffect(() => {
    if (!enabled) return
    const run = () => {
      void flushNoteQueue().then((changed) => {
        if (changed) syncedRef.current?.()
      })
    }
    run()
    window.addEventListener('online', run)
    return () => window.removeEventListener('online', run)
  }, [enabled])
}

/**
 * The shared-device toggle, with a flag for when the stored value has been read. The setting hook
 * answers with the registry default until after mount, and a shared device must never act on that
 * default: nothing is fetched or sent until `ready` is true.
 */
function useSharedDevice(): { sharedOn: boolean; ready: boolean } {
  const sharedOn = useStoredSetting<boolean>('focus.shared.enabled') === true
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return { sharedOn, ready }
}

/**
 * Clears the shared-device store when the session is over or the account loses its sign-in
 * (AMB-2605 rule 3). Does nothing while the shared toggle is off.
 */
export function useSharedNotesClear(sharedOn: boolean, sessionActive: boolean) {
  useEffect(() => {
    if (sharedOn && !sessionActive) {
      clearSharedNotes(deviceStorage('session'), 'session-end')
      announceChange()
    }
  }, [sharedOn, sessionActive])
  useEffect(() => {
    if (!sharedOn) return
    const onAuth = () => {
      clearSharedNotes(deviceStorage('session'), 'sign-out')
      announceChange()
    }
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuth)
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, onAuth)
  }, [sharedOn])
}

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
        : 'text-danger-text'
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
        <span className="text-danger-text">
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
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-danger-strong/60 bg-danger-soft px-3 py-2 text-xs text-danger-text"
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
  noteId,
  sessionKey = 'current',
  sessionActive = true,
  sessionStartedAt,
  inBreak = false,
  subject = null,
}: {
  locale: string
  /** Saves the whole text of this note (called on pauses and on close). */
  onSave(text: string): Promise<void>
  onClose(): void
  /** The id `onSave` writes under. Needed to attach: the PATCH must address that same note. */
  noteId?: string
  /** The running session's key; the shared-device store is read back by it. */
  sessionKey?: string
  sessionActive?: boolean
  /** Epoch ms the session started, for the note's offset. */
  sessionStartedAt?: number
  inBreak?: boolean
  /** Set when the session started from a deck, course or reading (AMB-2603 rule 1). */
  subject?: SessionSubject | null
}) {
  const { t } = useAppTranslator(locale)
  const { sharedOn, ready } = useSharedDevice()
  useSharedNotesClear(sharedOn, sessionActive)
  const idRef = useRef(noteId ?? `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  const sharedRef = useRef(sharedOn)
  sharedRef.current = sharedOn
  const [text, setText] = useState(
    () => readQueue(deviceStorage('local')).find((n) => n.id === idRef.current)?.text ?? '',
  )
  const areaRef = useRef<HTMLTextAreaElement | null>(null)
  const saverRef = useRef<Autosaver | null>(null)
  const saveRef = useRef(onSave)
  saveRef.current = onSave
  const [status, setStatus] = useState<
    'idle' | 'saving' | 'saved' | 'queued' | 'local' | { error: string }
  >('idle')
  const [attached, setAttached] = useState(false)
  const [attachError, setAttachError] = useState(false)
  const failedRef = useRef(false)
  useQueueFlush(ready && !sharedOn, () => setStatus((s) => (s === 'queued' ? 'saved' : s)))

  const writeOnDevice = (v: string): boolean => {
    const now = new Date().toISOString()
    const base = {
      id: idRef.current,
      offsetSeconds:
        sessionStartedAt === undefined ? 0 : Math.max(0, (Date.now() - sessionStartedAt) / 1000),
      inBreak,
      sessionKey,
      createdAt: now,
    }
    if (sharedRef.current) {
      const note: SharedStoreNote = {
        ...base,
        sessionId: sessionKey,
        text: v,
        deviceLabel: null,
        kept: false,
      }
      const ok = saveSharedNote(deviceStorage('session'), note)
      announceChange()
      return ok
    }
    const storage = deviceStorage('local')
    const queued: QueuedNote = {
      ...writeLocal({ id: base.id, text: v, updatedAt: now }),
      kind: 'note',
      offsetSeconds: base.offsetSeconds,
      inBreak,
      sessionKey,
      queuedAt: now,
      baseAt: null,
    }
    return writeQueue(storage, upsertQueued(readQueue(storage), queued))
  }

  const dropQueued = () => {
    const storage = deviceStorage('local')
    writeQueue(
      storage,
      readQueue(storage).filter((n) => n.id !== idRef.current),
    )
    announceChange()
  }

  if (saverRef.current === null) {
    saverRef.current = createAutosaver(async (v) => {
      setStatus('saving')
      // Rule 1: the text is on this device before any request is made.
      const onDevice = writeOnDevice(v)
      if (sharedRef.current) {
        failedRef.current = !onDevice
        setStatus(onDevice ? 'local' : { error: 'focus.notes.localFailed' })
        if (!onDevice) throw new Error('local write refused')
        return
      }
      try {
        await saveRef.current(v)
        dropQueued()
        failedRef.current = false
        setStatus('saved')
      } catch (e) {
        if (onDevice && noteSaveErrorKey(e) !== 'studios.notes.tooLong') {
          // Kept on this device and sent again on reconnect, so the panel may close.
          failedRef.current = false
          setStatus('queued')
          return
        }
        if (onDevice) dropQueued()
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

  const canOfferAttach =
    !sharedOn &&
    noteId !== undefined &&
    offerAttach({ sessionStartedFromSubject: Boolean(subject), alreadyAttached: attached })

  const attach = async () => {
    if (!subject) return
    setAttachError(false)
    try {
      await apiSend(`/api/session-notes/${idRef.current}`, 'PATCH', attachBody(subject))
      setAttached(true)
    } catch {
      setAttachError(true)
    }
  }

  const detach = async () => {
    setAttachError(false)
    try {
      await apiSend(`/api/session-notes/${idRef.current}`, 'PATCH', { subject: null })
      setAttached(false)
    } catch {
      setAttachError(true)
    }
  }

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="w-full max-w-xl p-3"
      aria-label={t('focus.notes.panel')}
    >
      {sharedOn && (
        <p className="mb-2 text-xs text-tertiary">{t('focus.notesList.sharedNotice')}</p>
      )}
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
      {(canOfferAttach || attached) && subject && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {attached ? (
            <>
              <span>{t('focus.notes.attached', { label: subject.label })}</span>
              <button type="button" onClick={() => void detach()} className="underline">
                {t('focus.notes.detach')}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={status !== 'saved'}
              onClick={() => void attach()}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 disabled:opacity-50 dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
            >
              {t('focus.notes.attach', { label: subject.label })}
            </button>
          )}
          {attachError && (
            <span role="alert" className="text-danger-text">
              {t('focus.notes.attachFailed')}
            </span>
          )}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-tertiary">
        <span className="flex items-start gap-3">
          <NoteCounter length={text.length} t={t} />
          <span role="status" aria-live="polite">
            {status === 'saving'
              ? t('studios.notes.saving')
              : status === 'saved'
                ? t('studios.notes.saved')
                : status === 'queued'
                  ? t('focus.notes.queued')
                  : status === 'local'
                    ? t('focus.notes.localOnly')
                    : ''}
          </span>
        </span>
        <button
          type="button"
          onClick={close}
          className="rounded-lg bg-hub-accent px-3 py-1.5 text-white [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
        >
          {t('focus.notes.done')}
        </button>
      </div>
    </GlassPanel>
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
          className="rounded-lg border border-neutral-300 px-3 py-1.5 dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
        >
          {t('focus.reflection.skip')}
        </button>
        <button
          type="button"
          disabled={text.trim() === '' || saving}
          onClick={save}
          className="rounded-lg bg-hub-accent px-3 py-1.5 text-white disabled:opacity-50 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
        >
          {t('focus.reflection.save')}
        </button>
      </div>
    </section>
  )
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
export function SessionNotesList({
  locale,
  sessionActive = false,
  sessionKey = 'current',
}: {
  locale: string
  /**
   * Whether a session is running. On a shared device the list is hidden unless it is, and
   * shows only that session's notes (AMB-2605 rule 6).
   */
  sessionActive?: boolean
  sessionKey?: string
}) {
  const { t } = useAppTranslator(locale)
  const { sharedOn, ready } = useSharedDevice()
  useSharedNotesClear(sharedOn, sessionActive)
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [queued, setQueued] = useState<QueuedNote[]>([])
  const [shared, setShared] = useState<SharedStoreNote[]>([])
  const [clearedCount, setClearedCount] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [undo, setUndo] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const readLocal = useCallback(() => {
    setQueued(readQueue(deviceStorage('local')))
    setShared(readSharedNotes(deviceStorage('session')))
  }, [])

  const load = useCallback(
    async (q: string) => {
      readLocal()
      try {
        const res = await apiGet<{ notes?: NoteRow[] }>(
          `/api/session-notes${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
        )
        setNotes(res.notes ?? [])
        setListError(null)
      } catch {
        setNotes([])
        setListError(readQueue(deviceStorage('local')).length > 0 ? null : 'studios.notes.failed')
      } finally {
        setLoaded(true)
      }
    },
    [readLocal],
  )

  useEffect(() => {
    if (!ready) return
    // Nothing is fetched on a shared device: the account's past notes are never requested.
    if (sharedOn) {
      readLocal()
      setLoaded(true)
      return
    }
    void load(query)
  }, [load, query, sharedOn, ready, readLocal])

  useQueueFlush(ready && !sharedOn, () => void load(query))

  useEffect(() => {
    window.addEventListener(NOTES_CHANGED_EVENT, readLocal)
    return () => window.removeEventListener(NOTES_CHANGED_EVENT, readLocal)
  }, [readLocal])

  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current)
    },
    [],
  )

  /** A request that never reached the server (no status) is queued; a refusal is reported. */
  const isOffline = (err: unknown) => (err as { status?: unknown } | null)?.status === undefined

  const queueFor = (row: NoteRow, text: string, pendingDelete: boolean) => {
    const storage = deviceStorage('local')
    const base = readQueue(storage).find((n) => n.id === row.id)
    const now = new Date().toISOString()
    const note: QueuedNote = {
      ...writeLocal({ id: row.id, text, updatedAt: now }),
      pendingDelete,
      synced: false,
      kind: 'note',
      offsetSeconds: row.offsetSeconds,
      inBreak: row.inBreak,
      sessionKey: base?.sessionKey ?? row.sessionId ?? 'current',
      queuedAt: now,
      baseAt: row.editedAt ?? row.createdAt,
    }
    const next = pendingDelete
      ? upsertQueued(
          readQueue(storage),
          deleteOffline({ ...(base ?? note), ...note, pendingDelete: true }) as QueuedNote,
        )
      : upsertQueued(readQueue(storage), note)
    writeQueue(storage, next)
    readLocal()
  }

  const remove = async (row: NoteRow) => {
    try {
      await apiSend(`/api/session-notes/${row.id}`, 'DELETE')
    } catch (err) {
      if (isOffline(err)) {
        // Rule 6: the delete stays visible and marked until it syncs.
        queueFor(row, row.body, true)
        return
      }
      // The note is still there, so offering undo would be a lie.
      reportWriteFailure(err, 'failure.what.noteDelete')
      return
    }
    setUndo(row.id)
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setUndo(null), NOTE_UNDO_SECONDS * 1000)
    await load(query)
  }

  const undoPendingDelete = (id: string) => {
    const storage = deviceStorage('local')
    writeQueue(
      storage,
      readQueue(storage).filter((n) => n.id !== id),
    )
    readLocal()
  }

  const restore = async () => {
    if (!undo) return
    try {
      await apiSend(`/api/session-notes/${undo}`, 'PATCH', { restore: true })
    } catch (err) {
      reportWriteFailure(err, 'failure.what.noteRestore')
      return
    }
    setUndo(null)
    await load(query)
  }

  const saveEdit = async (row: NoteRow) => {
    if (!editing || editing.text.trim() === '') return
    try {
      await apiSend(`/api/session-notes/${editing.id}`, 'PATCH', { text: editing.text })
    } catch (e) {
      if (isOffline(e)) {
        queueFor(row, editing.text, false)
        setListError(null)
        setEditing(null)
        return
      }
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

  /** Server rows with the local queue laid over them: unsynced edits, new notes, pending deletes. */
  const rows: Array<NoteRow & { pending?: QueuedNote }> = (() => {
    const q = query.trim().toLowerCase()
    const byId = new Map(queued.map((n) => [n.id, n]))
    const merged = notes.map((n) => {
      const local = byId.get(n.id)
      return local ? { ...n, body: local.text, pending: local } : n
    })
    const known = new Set(notes.map((n) => n.id))
    const fresh = queued
      .filter((n) => !known.has(n.id) && (q === '' || n.text.toLowerCase().includes(q)))
      .map((n) => ({
        id: n.id,
        sessionId: null,
        kind: 'note',
        body: n.text,
        offsetSeconds: n.offsetSeconds,
        inBreak: n.inBreak,
        subjectLabel: null,
        createdAt: n.queuedAt,
        editedAt: null,
        pending: n,
      }))
    return [...fresh, ...merged]
  })()

  if (sharedOn) {
    const mine = sessionActive ? visibleNotes(shared, sessionKey) : []
    return (
      <section className="mt-4 w-full max-w-xl text-sm" aria-label={t('focus.notesList.title')}>
        <h3 className="font-medium">{t('focus.notesList.title')}</h3>
        {!sessionActive ? (
          <p className="mt-2 text-xs text-tertiary">{t('focus.notesList.sharedHidden')}</p>
        ) : (
          <>
            <p className="mt-1 text-xs text-tertiary">{t('focus.notesList.sharedNotice')}</p>
            {mine.length === 0 ? (
              <p className="mt-2 text-xs text-tertiary">{t('focus.notesList.empty')}</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {mine.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-lg border border-neutral-200 p-2 dark:border-neutral-800"
                  >
                    <p className="whitespace-pre-wrap">{n.text}</p>
                    <p className="mt-1 text-xs text-tertiary">
                      {t('focus.notesList.at', { time: offsetLabel(n.offsetSeconds) })}
                      {n.inBreak ? ` · ${t('focus.notesList.break')}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="mt-2 text-xs underline"
              onClick={() => {
                const report = clearSharedNotes(deviceStorage('session'), 'manual')
                setClearedCount(report.removedCount)
                readLocal()
                announceChange()
              }}
            >
              {t('focus.notesList.sharedClear')}
            </button>
          </>
        )}
        {clearedCount !== null && (
          <p className="mt-2 text-xs" role="status">
            {t('focus.notesList.sharedCleared')}
          </p>
        )}
      </section>
    )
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
      ) : rows.length === 0 ? (
        <p className="mt-2 text-xs text-tertiary">{t('focus.notesList.empty')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {rows.map((n) => {
            const subject = subjectDisplay(n)
            const warning = n.pending ? syncWarningKey(unsyncedDays(n.pending, Date.now())) : null
            return (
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
                      <button
                        type="button"
                        onClick={() => void saveEdit(n)}
                        className="text-ac-text"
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
                      {n.editedAt
                        ? ` · ${t('focus.notesList.edited', { time: new Date(n.editedAt).toLocaleString(locale) })}`
                        : ''}
                      {subject ? (
                        <>
                          {' · '}
                          {subject.href ? (
                            <Link href={subject.href} className="text-ac-text underline">
                              {subject.label}
                            </Link>
                          ) : (
                            <span>{subject.label}</span>
                          )}
                        </>
                      ) : null}
                      {n.id.includes('-conflict-') ? ` · ${t('focus.notesList.conflict')}` : ''}
                      {n.pending ? ` · ${t('focus.notesList.unsynced')}` : ''}
                    </p>
                    {n.pending?.pendingDelete && (
                      <p className="mt-1 text-xs" role="status">
                        {t('focus.notesList.deletePending')}{' '}
                        <button
                          type="button"
                          onClick={() => undoPendingDelete(n.id)}
                          className="text-ac-text underline"
                        >
                          {t('focus.notesList.undo')}
                        </button>
                      </p>
                    )}
                    {warning && (
                      <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                        {t(warning)}
                      </p>
                    )}
                    <div className="mt-1 flex gap-3 text-xs">
                      {!n.pending?.pendingDelete && (
                        <button
                          type="button"
                          onClick={() => setEditing({ id: n.id, text: n.body })}
                        >
                          {t('focus.notesList.edit')}
                        </button>
                      )}
                      {!n.pending?.pendingDelete && (
                        <button type="button" onClick={() => void remove(n)}>
                          {t('focus.notesList.delete')}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
