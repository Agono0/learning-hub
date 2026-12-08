'use client'

/**
 * Notes to a course's authors, written with or without a connection (spec 20.22 LMS-216, LMS-221).
 *
 * The rules are `@learning-hub/core/courses/feedback` (what a note may be) and `feedback-queue`
 * (the offline queue: client ids, edit and withdraw before sending, refusals coming back with their
 * reason, nothing dropped for being old). This panel keeps the queue in local storage, sends each
 * pending note with its client id so a retry stores one note, and lists the learner's own notes with
 * what the author has done with them. A note has a kind and no rating; the author sees it
 * anonymously unless the learner ticks the box.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import {
  FEEDBACK_NOTE_MAX,
  KINDS,
  checkFeedbackNote,
  type NoteKind,
} from '@learning-hub/core/courses/feedback'
import {
  applyFeedbackSendResult,
  clientIdFrom,
  editQueued,
  enqueueNote,
  flushPlan,
  isQueuedNoteStale,
  restoreQueue,
  serializeQueue,
  withdrawQueued,
  QUEUE_STALE_DAYS,
  type FeedbackQueuedNote,
} from '@learning-hub/core/courses/feedback-queue'
import { Badge, Button, Callout, EmptyState, Panel, SelectField, TextArea, TextField } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { EDITION_EXAMPLE } from '@/lib/feedback-edition'
import '@/ui/lane-catalogs/subsets/src-components--lms-feedback'

const WORKSPACE_KEY = 'pages-active-workspace'
const QUEUE_KEY = 'course-feedback-queue'
const FORM_KEY = 'course-feedback-form'

interface MineNote {
  id: string
  unitId: string
  kind: NoteKind
  body: string
  state: 'pending' | 'sent' | 'read' | 'withdrawn'
  at: number
}

function newClientId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return clientIdFrom([...bytes])
}

export function LearnerFeedbackPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [queue, setQueue] = useState<FeedbackQueuedNote[]>([])
  const [damaged, setDamaged] = useState(0)
  const [mine, setMine] = useState<MineNote[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    courseId: '',
    unitId: '',
    edition: '',
    kind: 'unclear' as string,
    body: '',
    shareName: false,
  })
  const [editing, setEditing] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const sending = useRef(false)

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
    const restored = restoreQueue(readDeviceStorage(QUEUE_KEY))
    setQueue(restored.queue)
    setDamaged(restored.skipped)
    try {
      const saved = JSON.parse(window.localStorage.getItem(FORM_KEY) ?? 'null') as Partial<
        typeof form
      > | null
      if (saved)
        setForm((f) => ({
          ...f,
          courseId: saved.courseId ?? '',
          unitId: saved.unitId ?? '',
          edition: saved.edition ?? '',
        }))
    } catch {
      /* a damaged remembered form is just an empty form */
    }
    setNow(Date.now())
  }, [])

  const persist = useCallback((next: FeedbackQueuedNote[]) => {
    setQueue(next)
    return writeDeviceStorage(QUEUE_KEY, serializeQueue(next))
  }, [])

  const refresh = useCallback(async () => {
    if (!workspaceId) return
    try {
      const res = await apiGet<{ notes: MineNote[] }>('/api/course-authoring', {
        workspaceId,
        view: 'learner',
      })
      setMine(res.notes.filter((n) => n.state !== 'withdrawn'))
      setLoadError(false)
    } catch {
      setLoadError(true)
    }
  }, [workspaceId])

  const flush = useCallback(
    async (from: FeedbackQueuedNote[]) => {
      if (!workspaceId || sending.current) return
      sending.current = true
      let current = from
      try {
        for (const entry of flushPlan(current)) {
          try {
            await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', {
              action: 'feedback.send',
              courseId: entry.courseId,
              unitId: entry.unitId,
              edition: entry.edition,
              kind: entry.kind,
              body: entry.body,
              shareName: entry.shareName,
              clientId: entry.clientId,
            })
            current = applyFeedbackSendResult(current, entry.clientId, { kind: 'stored' })
          } catch (err) {
            // A 4xx is the server saying no to this note, so it comes back with the reason. Anything
            // else (no connection, a 5xx, a timeout) is not the note's fault: it stays pending.
            if (
              err instanceof HubApiError &&
              err.status >= 400 &&
              err.status < 500 &&
              err.status !== 401 &&
              err.status !== 429
            ) {
              current = applyFeedbackSendResult(current, entry.clientId, {
                kind: 'refused',
                reason: err.code ?? err.message,
              })
              continue
            }
            current = applyFeedbackSendResult(current, entry.clientId, { kind: 'offline' })
            break
          }
        }
      } finally {
        sending.current = false
        persist(current)
        await refresh()
      }
    },
    [workspaceId, persist, refresh],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])
  useEffect(() => {
    if (!workspaceId) return
    // Both calls read the queue from storage instead of the `queue` state. The state is rewritten
    // by every save, so depending on it would re-run this effect after each edit and flush again;
    // storage holds the same list and is what the reconnect path already reads. `flush` is the
    // dependency that matters, and it changes only with the workspace.
    void flush(restoreQueue(readDeviceStorage(QUEUE_KEY)).queue)
    const onOnline = () => void flush(restoreQueue(readDeviceStorage(QUEUE_KEY)).queue)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [workspaceId, flush])

  const refusalText = (reason: string) => {
    const key = reason.replace(/^feedback\./, '')
    const known = ['empty', 'too-long', 'unknown-kind', 'bad-id', 'duplicate-id']
    return known.includes(key) ? t(`lmsfb.refused.${key}`, { max: FEEDBACK_NOTE_MAX }) : reason
  }

  const count = form.body.length
  const live = checkFeedbackNote({ kind: form.kind, body: form.body })

  const save = () => {
    setNotice(null)
    setError(null)
    if (editing) {
      const edited = editQueued(queue, editing, {
        body: form.body,
        kind: form.kind,
        shareName: form.shareName,
      })
      if (!edited.ok) {
        setError(refusalText(edited.refused))
        return
      }
      setEditing(null)
      setForm((f) => ({ ...f, body: '' }))
      persist(edited.queue)
      void flush(edited.queue)
      return
    }
    const made = enqueueNote(queue, {
      clientId: newClientId(),
      courseId: form.courseId.trim(),
      unitId: form.unitId.trim(),
      edition: form.edition.trim(),
      kind: form.kind,
      body: form.body,
      shareName: form.shareName,
      at: Date.now(),
    })
    if (!made.ok) {
      setError(refusalText(made.refused))
      return
    }
    writeDeviceStorage(
      FORM_KEY,
      JSON.stringify({ courseId: form.courseId, unitId: form.unitId, edition: form.edition }),
    )
    // Clear the text and say "saved" only once the device took the queue.
    if (!writeDeviceStorage(QUEUE_KEY, serializeQueue(made.queue))) {
      setError(t('storage.writeFailed'))
      return
    }
    setForm((f) => ({ ...f, body: '' }))
    persist(made.queue)
    setNotice(t('lmsfb.saved'))
    void flush(made.queue)
  }

  const ready =
    form.courseId.trim() !== '' &&
    form.unitId.trim() !== '' &&
    form.edition.trim() !== '' &&
    live === null

  const withdrawSent = async (id: string, courseId?: string) => {
    if (!workspaceId) return
    try {
      await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', {
        action: 'feedback.withdraw',
        courseId: courseId ?? form.courseId,
        id,
      })
    } catch {
      setError(t('lmsfb.mine.cannotWithdraw'))
    }
    await refresh()
  }

  const kindLabel = (k: string) => t(`lmsfb.kind.${k}`)
  const stale = useMemo(() => queue.filter((q) => isQueuedNoteStale(q, now)), [queue, now])

  return (
    <div className="space-y-4" dir={dir} data-testid="learner-feedback">
      <Panel className="space-y-3">
        <h2 className="text-lg font-semibold">{t('lmsfb.title')}</h2>
        <p className="text-sm text-secondary">{t('lmsfb.intro')}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField
            label={t('lmsfb.course')}
            value={form.courseId}
            onChange={(e) => setForm({ ...form, courseId: e.target.value })}
          />
          <TextField
            label={t('lmsfb.unit')}
            value={form.unitId}
            onChange={(e) => setForm({ ...form, unitId: e.target.value })}
          />
          <TextField
            label={t('lmsfb.edition', { example: EDITION_EXAMPLE })}
            value={form.edition}
            onChange={(e) => setForm({ ...form, edition: e.target.value })}
          />
        </div>
        <SelectField
          label={t('lmsfb.kind')}
          value={form.kind}
          onChange={(e) => setForm({ ...form, kind: e.target.value })}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {kindLabel(k)}
            </option>
          ))}
        </SelectField>
        <TextArea
          label={t('lmsfb.body')}
          value={form.body}
          dir="auto"
          rows={4}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          error={live === 'too-long' ? refusalText('too-long') : undefined}
          hint={t('lmsfb.chars', { count, max: FEEDBACK_NOTE_MAX })}
        />
        <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={form.shareName}
            onChange={(e) => setForm({ ...form, shareName: e.target.checked })}
          />
          {t('lmsfb.shareName')}
        </label>
        {notice && <Callout tone="success">{notice}</Callout>}
        {error && <Callout tone="danger">{error}</Callout>}
        <div className="flex gap-2">
          <Button onClick={save} disabled={!ready}>
            <Send size={14} /> {editing ? t('lmsfb.queue.update') : t('lmsfb.save')}
          </Button>
          {editing && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(null)
                setForm((f) => ({ ...f, body: '' }))
              }}
            >
              {t('lmsfb.queue.cancel')}
            </Button>
          )}
        </div>
      </Panel>

      <Panel className="space-y-3" data-testid="feedback-queue">
        <h3 className="font-semibold">{t('lmsfb.queue.title')}</h3>
        {damaged > 0 && (
          <Callout tone="warning">{t('lmsfb.queue.damaged', { count: damaged })}</Callout>
        )}
        {queue.length === 0 ? (
          <EmptyState title={t('lmsfb.queue.empty')} />
        ) : (
          <>
            <p className="text-sm">{t('lmsfb.queue.count', { count: queue.length })}</p>
            {stale.length > 0 && (
              <Callout tone="info">{t('lmsfb.queue.stale', { days: QUEUE_STALE_DAYS })}</Callout>
            )}
            <ul className="space-y-2">
              {queue.map((q) => (
                <li
                  key={q.clientId}
                  className="rounded-xl border border-neutral-200 dark:border-(--hub-border) p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{kindLabel(q.kind)}</Badge>
                    {/* A text marker, never colour alone. */}
                    <span>
                      {q.state === 'refused'
                        ? t('lmsfb.queue.refused', { reason: refusalText(q.refusal ?? '') })
                        : t('lmsfb.queue.pending')}
                    </span>
                  </div>
                  <p className="mt-1" dir="auto">
                    {q.body}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEditing(q.clientId)
                        setForm({
                          ...form,
                          courseId: q.courseId,
                          unitId: q.unitId,
                          edition: q.edition,
                          kind: q.kind,
                          body: q.body,
                          shareName: q.shareName,
                        })
                      }}
                    >
                      {t('lmsfb.queue.edit')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => persist(withdrawQueued(queue, q.clientId))}
                    >
                      {t('lmsfb.queue.withdraw')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="secondary" onClick={() => void flush(queue)}>
              {t('lmsfb.queue.sendNow')}
            </Button>
          </>
        )}
      </Panel>

      <Panel className="space-y-3" data-testid="feedback-mine">
        <h3 className="font-semibold">{t('lmsfb.mine.title')}</h3>
        {loadError && (
          <Callout tone="danger">
            {t('lmsfb.load.error')}{' '}
            <Button variant="secondary" onClick={() => void refresh()}>
              {t('lmsfb.retry')}
            </Button>
          </Callout>
        )}
        {mine && mine.length === 0 && <EmptyState title={t('lmsfb.mine.empty')} />}
        {mine && mine.length > 0 && (
          <>
            <p className="text-sm">{t('lmsfb.mine.count', { count: mine.length })}</p>
            <ul className="space-y-2">
              {mine.map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-neutral-200 dark:border-(--hub-border) p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{kindLabel(n.kind)}</Badge>
                    <span>{t(`lmsfb.mine.state.${n.state}`)}</span>
                  </div>
                  <p className="mt-1" dir="auto">
                    {n.body}
                  </p>
                  {n.state === 'read' ? (
                    <p className="mt-1 text-xs text-tertiary">{t('lmsfb.mine.cannotWithdraw')}</p>
                  ) : (
                    <Button
                      className="mt-2"
                      variant="secondary"
                      onClick={() => void withdrawSent(n.id)}
                    >
                      {t('lmsfb.mine.withdraw')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
    </div>
  )
}
