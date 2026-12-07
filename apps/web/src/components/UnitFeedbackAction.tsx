'use client'

/**
 * The Feedback action on a unit page (spec 20.22 LMS-216: "a Feedback action on the unit page and a
 * my-notes list").
 *
 * The unit is fixed by the page, so the learner writes the note where the confusion happened instead
 * of naming a unit id on another screen. The rules are the same ones the notes page uses: the kinds,
 * the 1000 character limit with the count, the queue that keeps a note written offline, and the
 * client id that makes a retry store one note. This action writes into the same queue, so a note
 * started here is listed and can be withdrawn on the notes page.
 *
 * The edition is the one field the page cannot supply: this app keeps no course edition, so the
 * learner states which one they are reading, prefilled with what they last entered.
 */
import React, { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import {
  FEEDBACK_NOTE_MAX,
  KINDS,
  checkFeedbackNote,
  type NoteKind,
} from '@learning-hub/core/courses/feedback'
import {
  applyFeedbackSendResult,
  clientIdFrom,
  enqueueNote,
  restoreQueue,
  serializeQueue,
  type FeedbackQueuedNote,
} from '@learning-hub/core/courses/feedback-queue'
import { Button, Callout, Panel, SelectField, TextArea, TextField } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { EDITION_EXAMPLE } from '@/lib/feedback-edition'
import { sendQueuedNote } from '@/lib/feedback-send'
import '@/ui/lane-catalogs/subsets/src-components--lms-feedback'

const WORKSPACE_KEY = 'pages-active-workspace'
const QUEUE_KEY = 'course-feedback-queue'
const FORM_KEY = 'course-feedback-form'

function newClientId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return clientIdFrom([...bytes])
}

export function UnitFeedbackAction({
  courseId,
  unitId,
  locale,
  startOpen = false,
}: {
  courseId: string
  unitId: string
  locale?: string
  /** Open on arrival, for a link that points at the action. */
  startOpen?: boolean
}) {
  const { t, dir } = useAppTranslator(locale)
  const [open, setOpen] = useState(startOpen)
  const [kind, setKind] = useState<NoteKind>('unclear')
  const [body, setBody] = useState('')
  const [edition, setEdition] = useState('')
  const [shareName, setShareName] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const rememberedEdition = () => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(FORM_KEY) ?? 'null') as {
        edition?: string
      } | null
      return saved?.edition ?? ''
    } catch {
      return ''
    }
  }

  const refusalText = (reason: string) => {
    const known = ['empty', 'too-long', 'unknown-kind', 'bad-id', 'duplicate-id']
    return known.includes(reason)
      ? t(`lmsfb.refused.${reason}`, { max: FEEDBACK_NOTE_MAX })
      : reason
  }

  const save = async () => {
    setNotice(null)
    setError(null)
    const editionValue = (edition || rememberedEdition()).trim()
    if (editionValue === '') {
      setError(t('lmsfb.unit.needEdition', { example: EDITION_EXAMPLE }))
      return
    }
    const stored = restoreQueue(readDeviceStorage(QUEUE_KEY))
    const clientId = newClientId()
    const made = enqueueNote(stored.queue, {
      clientId,
      courseId,
      unitId,
      edition: editionValue,
      kind,
      body,
      shareName,
      at: Date.now(),
    })
    if (!made.ok) {
      setError(refusalText(made.refused))
      return
    }
    writeDeviceStorage(FORM_KEY, JSON.stringify({ courseId, unitId, edition: editionValue }))
    // Saved first, then sent: a note written offline is still here when the page is closed. The
    // text is cleared and "saved" is said only once the device took the queue; on a full or blocked
    // device the note stays in the field and the person is told nothing was saved.
    if (!writeDeviceStorage(QUEUE_KEY, serializeQueue(made.queue))) {
      setError(t('storage.writeFailed'))
      return
    }
    setBody('')
    setNotice(t('lmsfb.saved'))
    const workspaceId = readDeviceStorage(WORKSPACE_KEY)
    if (!workspaceId) return
    const entry = made.queue.find((q: FeedbackQueuedNote) => q.clientId === clientId)
    if (!entry) return
    const outcome = await sendQueuedNote(workspaceId, entry)
    const settled = applyFeedbackSendResult(
      made.queue,
      entry.clientId,
      outcome.kind === 'stored'
        ? { kind: 'stored' }
        : outcome.kind === 'offline'
          ? { kind: 'offline' }
          : { kind: 'refused', reason: outcome.reason },
    )
    // The note was already sent or refused. If this write fails the queue still shows it unsent and
    // it is offered again; the server stores a client id once, so that cannot create a second copy.
    writeDeviceStorage(QUEUE_KEY, serializeQueue(settled))
    if (outcome.kind === 'stored') setNotice(t('lmsfb.sentNow'))
    else if (outcome.kind === 'refused') setError(refusalText(outcome.reason))
  }

  if (!open) {
    return (
      <Panel className="space-y-2" dir={dir} data-testid="unit-feedback-action">
        <p className="text-sm text-secondary">{t('lmsfb.unit.hint')}</p>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <MessageSquarePlus className="me-2 size-4" aria-hidden />
          {t('lmsfb.unit.action')}
        </Button>
      </Panel>
    )
  }

  const live = checkFeedbackNote({ kind, body })
  return (
    <Panel className="space-y-3" dir={dir} data-testid="unit-feedback-action">
      <h3 className="font-semibold">{t('lmsfb.unit.action')}</h3>
      <p className="text-sm text-secondary">{t('lmsfb.unit.hint')}</p>
      <SelectField
        label={t('lmsfb.kind')}
        value={kind}
        onChange={(e) => setKind(e.target.value as NoteKind)}
      >
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {t(`lmsfb.kind.${k}`)}
          </option>
        ))}
      </SelectField>
      <TextArea
        label={t('lmsfb.body')}
        value={body}
        dir="auto"
        rows={4}
        onChange={(e) => setBody(e.target.value)}
        error={live === 'too-long' ? refusalText('too-long') : undefined}
        hint={t('lmsfb.chars', { count: body.length, max: FEEDBACK_NOTE_MAX })}
      />
      <TextField
        label={t('lmsfb.edition', { example: EDITION_EXAMPLE })}
        value={edition}
        onChange={(e) => setEdition(e.target.value)}
      />
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={shareName}
          onChange={(e) => setShareName(e.target.checked)}
        />
        {t('lmsfb.shareName')}
      </label>
      {notice && <Callout tone="info">{notice}</Callout>}
      {error && <Callout tone="warning">{error}</Callout>}
      <div className="flex gap-2">
        <Button onClick={() => void save()} disabled={live !== null}>
          {t('lmsfb.save')}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {t('lmsfb.queue.cancel')}
        </Button>
      </div>
    </Panel>
  )
}
