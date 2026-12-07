'use client'

/**
 * Session notes and follow-ups (spec SOC-404). After a session the tutor leaves a note and up to
 * three follow-up proposals. The learner accepts one into their planner or declines it; the tutor
 * sees that the note was delivered and never whether a follow-up was accepted. Logical CSS
 * properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { NOTE_MAX } from '@learning-hub/core/tutoring/notes'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'

export interface NoteView {
  id: string
  author: string
  body: string
  createdAt: number
}

export interface FollowupView {
  id: string
  title: string
  dueAt: number | null
  link: string | null
  state?: 'proposed' | 'accepted' | 'declined'
}

export function followupStateKey(state: string | undefined): string {
  if (state === 'accepted') return 'l9.notes.accepted'
  if (state === 'declined') return 'l9.notes.declined'
  return 'l9.notes.proposed'
}

export function noteErrorKey(code: unknown): string {
  if (code === 'empty_note') return 'l9.notes.err.empty'
  if (code === 'note_too_long') return 'l9.notes.err.tooLong'
  if (code === 'bad_title') return 'l9.notes.err.badTitle'
  if (code === 'too_many_followups') return 'l9.notes.err.tooMany'
  if (code === 'already_decided') return 'l9.notes.err.decided'
  if (code === 'not_party') return 'l9.notes.err.notParty'
  return 'l9.notes.err.generic'
}

export function NoteList({ notes, t }: { notes: NoteView[]; t: Translator }) {
  if (notes.length === 0) return <p className="text-sm text-faint">{t.t('l9.notes.empty')}</p>
  return (
    <ul className="space-y-2">
      {notes.map((note) => (
        <li key={note.id} className="rounded-2xl border border-line p-3">
          <p className="text-sm">{note.body}</p>
          <p className="text-xs text-faint">{note.author}</p>
        </li>
      ))}
    </ul>
  )
}

export function FollowupList({
  followups,
  role,
  t,
  busy,
  onAccept,
  onDecline,
}: {
  followups: FollowupView[]
  role: 'tutor' | 'learner'
  t: Translator
  busy: boolean
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}) {
  if (followups.length === 0) return null
  return (
    <ul className="space-y-2" data-testid="followup-list">
      {followups.map((f) => (
        <li
          key={f.id}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-line p-3"
        >
          <span className="text-sm">{f.title}</span>
          {role === 'learner' ? (
            <span className="text-xs text-faint" data-testid="followup-state">
              {t.t(followupStateKey(f.state))}
            </span>
          ) : null}
          {role === 'learner' && f.state === 'proposed' ? (
            <>
              <Button type="button" disabled={busy} onClick={() => onAccept(f.id)}>
                {t.t('l9.notes.accept')}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => onDecline(f.id)}>
                {t.t('l9.notes.decline')}
              </Button>
            </>
          ) : null}
        </li>
      ))}
      {role === 'tutor' ? (
        <li className="text-xs text-faint" data-testid="tutor-cannot-see-acceptance">
          {t.t('l9.notes.tutorBlind')}
        </li>
      ) : null}
    </ul>
  )
}

export function TutorNotesPanel({
  sessionId,
  role,
  locale,
}: {
  sessionId: string
  role: 'tutor' | 'learner'
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [notes, setNotes] = useState<NoteView[] | null>(null)
  const [followups, setFollowups] = useState<FollowupView[] | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [draft, setDraft] = useState('')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const n = await apiGet<{ notes: NoteView[] }>(
        `/api/social/tutor-sessions?notes=${encodeURIComponent(sessionId)}`,
      )
      const f = await apiGet<{ followups: FollowupView[] }>(
        `/api/social/tutor-sessions?followups=${encodeURIComponent(sessionId)}`,
      )
      setNotes(n.notes)
      setFollowups(f.followups)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [sessionId])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const act = async (body: Record<string, unknown>, message?: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/tutor-sessions', 'POST', { ...body })
      if (message) setNote(t.t(message))
      await load()
    } catch (e) {
      setNote(
        t.t(noteErrorKey((e as { detail?: { code?: string } })?.detail?.code), { max: NOTE_MAX }),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.notes.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.notes.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.notes.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.notes.error')}
        </p>
      ) : (
        <>
          <NoteList notes={notes ?? []} t={t} />
          <FollowupList
            followups={followups ?? []}
            role={role}
            t={t}
            busy={busy}
            onAccept={(id) =>
              void act({ action: 'followup-accept', followupId: id }, 'l9.notes.acceptedDone')
            }
            onDecline={(id) =>
              void act({ action: 'followup-decline', followupId: id }, 'l9.notes.declinedDone')
            }
          />
          {role === 'tutor' ? (
            <div className="space-y-2">
              <label className="text-xs text-faint" htmlFor="note-body">
                {t.t('l9.notes.noteLabel')}
              </label>
              <textarea
                id="note-body"
                className="w-full rounded-2xl border border-line p-2 text-sm"
                value={draft}
                maxLength={1000}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button
                type="button"
                disabled={busy || draft.trim().length === 0}
                onClick={() => {
                  void act({ action: 'note-add', sessionId, body: draft }, 'l9.notes.saved')
                  setDraft('')
                }}
              >
                {t.t('l9.notes.save')}
              </Button>
              <label className="text-xs text-faint" htmlFor="followup-title">
                {t.t('l9.notes.followupLabel')}
              </label>
              <input
                id="followup-title"
                className="w-full rounded-2xl border border-line p-2 text-sm"
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                disabled={busy || title.trim().length === 0}
                onClick={() => {
                  void act({ action: 'followup-add', sessionId, title }, 'l9.notes.proposedDone')
                  setTitle('')
                }}
              >
                {t.t('l9.notes.propose')}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  )
}
