'use client'

/**
 * The published form as a submitter sees it (FFM-007, FFM-006, FRS-001,
 * FRS-005). Public, no account. Reads GET /api/f/:linkId, renders each field
 * with a programmatic label and linked help, groups choice lists under a
 * group label, announces errors in a summary landmark that takes focus on a
 * failed submit, shows per-file upload state with retry and remove, solves
 * the quick check when the server asks for it, and sends the answers with an
 * idempotency key so a flaky connection never double-submits (FRS-004).
 *
 * A timed form (TMF-001) adds three things and no more: the window is
 * disclosed before anyone starts, a quiet countdown runs once the respondent
 * first touches the page, and at zero the answers on screen are sent as they
 * stand, marked as a timeout so the owner can tell them apart.
 *
 * The form's language sets the page words, digits and direction (English
 * and Arabic, `lib/form-strings.ts`). The form's own labels, help and
 * consent text come from the owner and render as written.
 */
import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { inFinalStretch, visibleFieldIds, type Challenge } from '@learning-hub/core/forms'
import { apiGet, apiSend, apiSendWithProgress, HubApiError } from '@/lib/transport'
import { formStrings, resolveFormLanguage } from '@/lib/form-strings'
import {
  describeUploadLimits,
  fieldDomId,
  fileToBase64,
  requiredErrors,
  serverErrors,
  solveInSlices,
  startFromLink,
  submitAnswers,
  uploadRefusalMessage,
  uploadReducer,
  uploadsBlockSubmit,
  type Answers,
  type PublicField,
  type PublicUploadRules,
  type UploadItem,
} from '@/lib/form-fill'
import { Button, Callout, ErrorSummary, TextArea, TextField, SelectField } from '@/ui'
import { MotionSurface } from '@/motion/MotionSurface'
import { useAnnounce } from '@/ui/LiveAnnouncer'

/**
 * FFM-004 rule 5: the token a save answered with is the only handle to the answers, and it belongs
 * on the device that saved them. Keyed by the published link, so two forms answered in one browser
 * never hand each other a draft. Storage can throw - private mode, a blocked origin, a full quota -
 * and every helper swallows it: a lost token costs the respondent the saved answers and never the
 * form itself, so none of this may break the page.
 */
const draftKey = (linkId: string) => `lh.form-draft.${linkId}`

function readStoredToken(linkId: string): string | null {
  try {
    return window.localStorage.getItem(draftKey(linkId))
  } catch {
    return null
  }
}

function storeToken(linkId: string, token: string) {
  try {
    window.localStorage.setItem(draftKey(linkId), token)
  } catch {
    // Nothing to do: the draft still exists on the server, this device just cannot find it again.
  }
}

function forgetStoredToken(linkId: string) {
  try {
    window.localStorage.removeItem(draftKey(linkId))
  } catch {
    // Nothing to do.
  }
}

interface PublicForm {
  state: 'published' | 'closed' | 'scheduled'
  title: string
  reason?: string
  /** SOP-002: a scheduled form answers with the moment and no questions. */
  opensAt?: string | null
  timezone?: string
  openingText?: string
  description?: string
  language?: string
  consentText?: string
  sensitiveDataWarning?: boolean
  fields?: PublicField[]
  uploads?: PublicUploadRules | null
  /** TMF-001 rule 1: the stated window in minutes, null when untimed. */
  timeLimitMinutes?: number | null
  /** WSC-001: the screen before question one, or null when it is skipped. */
  welcome?: {
    title: string
    body: string
    imageId: string | null
    buttonLabel: string
  } | null
  /** FTE-001: the owner's own words for how long the form takes. */
  timeEstimate?: string | null
  /** PMK-001: free-plan pages carry one credit line; a paid plan may hide it. */
  platformMark?: { show: boolean; canHide: boolean }
}

/** One timed attempt, as the start handler recorded it (TMF-001 rule 2). */
interface StartedAttempt {
  token: string
  deadline: string
}

type Phase = 'loading' | 'missing' | 'ready' | 'sent'

export function PublishedForm({
  linkId,
  languageOverride,
  prefill,
}: {
  linkId: string
  languageOverride?: string | null
  /** FPF-001: the link's `prefill.<field id>` values, read by the page. */
  prefill?: Record<string, string> | null
}) {
  const [form, setForm] = useState<PublicForm | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [answers, setAnswers] = useState<Answers>({})
  // FPF-002: what the link filled, kept only to mark the field and to send the
  // originals back for the comparison. The server never stores the values.
  const [prefilled, setPrefilled] = useState<Answers>({})
  const [errors, setErrors] = useState<{ fieldId: string; message: string }[]>([])
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [reference, setReference] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [started, setStarted] = useState<StartedAttempt | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [sentByClock, setSentByClock] = useState(false)
  const [spent, setSpent] = useState(false)
  /** FFM-004: the token this device holds for this form, and the answers it read back. */
  const [draftToken, setDraftToken] = useState<string | null>(null)
  const [savedDraft, setSavedDraft] = useState<Answers | null>(null)
  const [savingDraft, setSavingDraft] = useState(false)
  const [draftNotice, setDraftNotice] = useState('')
  const resumeAsked = useRef(false)
  const startAsked = useRef(false)
  const expiryFired = useRef(false)
  const deliverRef = useRef<(o?: { skipRequiredCheck?: boolean; byClock?: boolean }) => void>(
    () => {},
  )
  const [welcomeDone, setWelcomeDone] = useState(false)
  const [uploads, dispatch] = useReducer(uploadReducer, [] as UploadItem[])
  const files = useRef(new Map<string, File>())
  const idempotencyKey = useRef(globalThis.crypto.randomUUID())
  const linkBase = `/api/f/${encodeURIComponent(linkId)}`
  const announce = useAnnounce()
  const spoken = useRef('')

  useEffect(() => {
    let alive = true
    apiGet<PublicForm>(linkBase)
      .then((f) => {
        if (!alive) return
        setForm(f)
        setPhase('ready')
        // FPF-001: the link fills only what the owner allowed, and only what the
        // person would still see; the same rules the server uses to mark it.
        const start = startFromLink(f.fields ?? [], prefill ?? {})
        setAnswers(start.answers)
        setPrefilled(start.answers)
      })
      .catch(() => alive && setPhase('missing'))
    return () => {
      alive = false
    }
  }, [linkBase, prefill])

  const timed = form?.timeLimitMinutes ?? null
  const fields = useMemo(() => form?.fields ?? [], [form])
  const visible = useMemo(() => visibleFieldIds(fields, answers), [fields, answers])

  /**
   * FFM-004 rule 5: a saved draft is reachable only with the token the save answered with, and a
   * returning respondent is offered their answers rather than having them written over what the
   * link prefilled. A timed form never asks: the save route refuses one outright (TMF-001 rule 6),
   * so there is nothing this device could be holding.
   */
  useEffect(() => {
    if (!form || phase !== 'ready' || timed || resumeAsked.current) return
    const token = readStoredToken(linkId)
    if (!token) return
    resumeAsked.current = true
    let alive = true
    apiSend<{ formId: string; answers: Answers; expiresAt: string }>('/api/forms/draft', 'POST', {
      token,
    })
      .then((draft) => {
        if (!alive) return
        if (!draft.answers || Object.keys(draft.answers).length === 0) {
          forgetStoredToken(linkId)
          return
        }
        setDraftToken(token)
        setSavedDraft(draft.answers)
      })
      .catch((error) => {
        // Expired, spent or never existed: the read answers not-found, so the token goes rather
        // than being asked for again on every visit.
        if (error instanceof HubApiError && error.status === 404) forgetStoredToken(linkId)
      })
    return () => {
      alive = false
    }
  }, [form, phase, timed, linkId])

  /** Upload every queued file, one at a time (the server rate-limits). */
  useEffect(() => {
    const next = uploads.find((u) => u.status === 'queued')
    if (!next || uploads.some((u) => u.status === 'uploading')) return
    const file = files.current.get(next.key)
    if (!file) return
    dispatch({ type: 'start', key: next.key })
    void (async () => {
      try {
        // Real progress: bytes of the request that have left the browser.
        const res = await apiSendWithProgress<{ uploadId: string }>(
          `${linkBase}/upload`,
          {
            filename: file.name,
            mime: file.type || 'application/octet-stream',
            dataBase64: await fileToBase64(file),
          },
          (fraction) => dispatch({ type: 'progress', key: next.key, fraction }),
        )
        dispatch({ type: 'done', key: next.key, uploadId: res.uploadId })
      } catch (e) {
        dispatch({
          type: 'fail',
          key: next.key,
          error:
            e instanceof HubApiError && e.detail
              ? uploadRefusalMessage(e.detail, t)
              : t.uploadFailedNetwork,
        })
      }
    })()
  }, [uploads, linkBase])

  // The page language sets the words, the digits and the direction. A `lang` parameter on the
  // link overrides it per visitor (DBS-304 rule 1).
  const t = formStrings(resolveFormLanguage(form?.language, languageOverride))
  const dir = t.dir

  /**
   * TMF-001 rule 2: the clock starts on the respondent's first interaction,
   * not on the page load, so a slow connection never spends their minutes.
   * The start is server state, so a refresh or a second tab buys nothing.
   */
  function beginAttempt() {
    const limit = form?.timeLimitMinutes ?? null
    if (!limit || startAsked.current || spent || phase !== 'ready') return
    startAsked.current = true
    void apiSend<{ token: string; deadline: string; remainingMs: number }>(
      `${linkBase}/start`,
      'POST',
      {},
    )
      .then((r) => {
        setStarted({ token: r.token, deadline: r.deadline })
        setRemaining(r.remainingMs)
      })
      .catch(() => {
        // Nothing was started server-side, so the next interaction may retry.
        startAsked.current = false
        setNotice(t.timedStartFailed)
      })
  }

  // Rule 3: the countdown runs off the recorded deadline with no network at
  // all, so a dropped connection cannot stop the clock from being honest.
  useEffect(() => {
    // Nothing to count once the answers are sent: the interval stops with the
    // phase, so a delivered response is never sent a second time by the clock.
    if (!started || phase !== 'ready') return
    const tick = () => {
      const left = Math.max(0, Date.parse(started.deadline) - Date.now())
      setRemaining(left)
      // Rule 4: at zero the page sends what exists, once, and the server
      // marks the response as a timeout rather than a deliberate send.
      if (left === 0 && !expiryFired.current) {
        expiryFired.current = true
        deliverRef.current({ skipRequiredCheck: true, byClock: true })
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [started, phase])

  function addFiles(list: FileList | null) {
    if (!list) return
    const items: UploadItem[] = []
    for (const file of Array.from(list)) {
      const key = globalThis.crypto.randomUUID()
      files.current.set(key, file)
      items.push({ key, name: file.name, size: file.size, status: 'queued' })
    }
    dispatch({ type: 'add', items })
  }

  async function send(challenge?: { c: Challenge; solution: string }) {
    const body = {
      answers: submitAnswers(fields, answers, visible),
      idempotencyKey: idempotencyKey.current,
      _hp: honeypot || undefined,
      uploadIds: uploads.flatMap((u) => (u.uploadId ? [u.uploadId] : [])),
      challenge: challenge?.c,
      solution: challenge?.solution,
      // TMF-001 rule 2: the attempt is what the server times the response
      // against. Absent on an untimed form.
      attemptToken: started?.token,
      // FPF-002 rule 3: the originals, only for the comparison. Absent when the
      // link filled nothing.
      prefillOriginals: Object.keys(prefilled).length > 0 ? prefilled : undefined,
      // FFM-004 rule 6: the submit deletes the draft this token identifies, so the row cannot
      // outlive the response it was saved for. Without it the draft stays resumable for the whole
      // retention window after the form has been answered.
      draftToken: draftToken ?? undefined,
    }
    return apiSend<{
      ok: boolean
      reference: string
      submittedBy?: 'person' | 'timeout' | null
    }>(`${linkBase}/submit`, 'POST', body)
  }

  /**
   * Send the answers. The expiry path (`byClock`) skips the client-side
   * required check on purpose: at zero the respondent is not there to fix
   * anything, and the server decides what a partial answer set is worth.
   */
  async function deliver(options: { skipRequiredCheck?: boolean; byClock?: boolean } = {}) {
    setNotice('')
    if (!options.skipRequiredCheck) {
      const missing = requiredErrors(fields, answers, visible, t)
      if (missing.length > 0) {
        setErrors(missing)
        setAttempt((n) => n + 1)
        return
      }
    }
    setErrors([])
    setBusy(true)
    try {
      let res
      try {
        res = await send()
      } catch (e) {
        // FRS-005 rule 4: a quick check before the hard limit. Solve it
        // here and send once more, same idempotency key.
        const challenge =
          e instanceof HubApiError && e.status === 429
            ? (e.detail as { challenge?: Challenge } | undefined)?.challenge
            : undefined
        if (!challenge) throw e
        res = await send({ c: challenge, solution: await solveInSlices(challenge) })
      }
      setReference(res.reference)
      // Rule 4: the server says how the response came to exist, and the page
      // repeats it, because a response sent by the clock deserves a word.
      setSentByClock(res.submittedBy === 'timeout' || options.byClock === true)
      setPhase('sent')
      // The submit deleted the draft (rule 6), so this device stops offering answers that are gone.
      forgetStoredToken(linkId)
      setDraftToken(null)
      setSavedDraft(null)
      setDraftNotice('')
    } catch (e) {
      if (e instanceof HubApiError && e.status === 400 && e.detail) {
        const d = e.detail as {
          errors?: Record<string, { message: string }>
          formError?: string | null
        }
        const list = serverErrors(fields, d.errors)
        if (list.length > 0) {
          setErrors(list)
          setAttempt((n) => n + 1)
        } else setNotice(d.formError ?? t.checkAnswers)
      } else if (
        e instanceof HubApiError &&
        e.status === 409 &&
        (e.detail as { code?: string } | undefined)?.code === 'attempt_spent'
      ) {
        // The attempt was already spent elsewhere (a second tab, a retry):
        // the answers stay on screen but this clock is over.
        setSpent(true)
        setNotice(t.timedAttemptSpent)
      } else if (e instanceof HubApiError && e.status === 409) {
        // SOP-001 rule 2: the moment arrived late on this device's clock, or
        // the owner set one while the page was open. The server is the truth.
        const detail = e.detail as { opensAt?: string | null } | undefined
        setForm((f) => (f ? { ...f, state: 'scheduled', opensAt: detail?.opensAt ?? null } : f))
      } else if (e instanceof HubApiError && e.status === 410) {
        setForm((f) => (f ? { ...f, state: 'closed', reason: 'switch' } : f))
      } else {
        setNotice(e instanceof HubApiError && e.status === 429 ? t.tooManyTries : t.sendFailed)
      }
    } finally {
      setBusy(false)
    }
  }

  deliverRef.current = deliver

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    void deliver()
  }

  /**
   * FFM-004 rule 5: save what is on screen without sending it. No required-field check - a draft
   * is the half-filled form, which is the whole reason someone saves one - and the answers go
   * through the same helper the submit uses, so a field the form hides is not saved.
   */
  async function saveDraft() {
    setDraftNotice('')
    setSavingDraft(true)
    try {
      const saved = await apiSend<{ saved: boolean; token: string; retentionDays: number }>(
        `${linkBase}/draft`,
        'POST',
        { token: draftToken ?? undefined, answers: submitAnswers(fields, answers, visible) },
      )
      storeToken(linkId, saved.token)
      setDraftToken(saved.token)
      setDraftNotice(t.draftSaved)
    } catch (error) {
      if (error instanceof HubApiError && error.status === 429) setNotice(t.tooManyTries)
      else if (error instanceof HubApiError && error.status === 409) setNotice(t.draftClosed)
      else setNotice(t.draftSaveFailed)
    } finally {
      setSavingDraft(false)
    }
  }

  /** Take the saved answers back onto the page, keeping anything the link already filled. */
  function useSavedDraft() {
    if (!savedDraft) return
    const known = new Set(fields.map((f) => f.id))
    setAnswers((prev) => {
      const next: Answers = { ...prev }
      for (const [id, value] of Object.entries(savedDraft))
        if (known.has(id)) next[id] = value
      return next
    })
    setSavedDraft(null)
    setDraftNotice('')
  }

  /** Start again: the device stops holding the token, and the row expires on its own. */
  function dropSavedDraft() {
    forgetStoredToken(linkId)
    setDraftToken(null)
    setSavedDraft(null)
    setDraftNotice('')
  }

  // LNS-002 rule 9: a polite region that appears together with its own text is not reliably
  // announced, so the confirmation goes through the app-level announcer as well.
  const sentMessage = phase === 'sent' && form ? t.sentBody(form.title) : ''
  useEffect(() => {
    if (!sentMessage || spoken.current === sentMessage) return
    spoken.current = sentMessage
    announce(sentMessage)
  }, [sentMessage, announce])

  if (phase === 'loading')
    return (
      <p role="status">{formStrings(resolveFormLanguage(undefined, languageOverride)).loading}</p>
    )
  if (phase === 'missing' || !form)
    return (
      <main className="mx-auto max-w-xl p-4">
        <h1 className="text-xl font-semibold">{t.notAvailable}</h1>
        <p>{t.notAvailableBody}</p>
      </main>
    )
  if (form.state === 'scheduled')
    return (
      <main dir={dir} lang={t.lang} className="mx-auto max-w-xl p-4">
        <MotionSurface id="forms.pre-open" as="section" className="space-y-2">
          <h1 className="text-xl font-semibold">{form.title}</h1>
          {form.description ? <p>{form.description}</p> : null}
          <p role="status">
            {t.opensAt(form.openingText || (form.opensAt ?? ''), form.timezone ?? '')}
          </p>
          <p className="text-sm text-tertiary">{t.opensAtHint}</p>
        </MotionSurface>
      </main>
    )
  if (form.state === 'closed')
    return (
      <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-2 p-4">
        <h1 className="text-xl font-semibold">{form.title}</h1>
        <p>
          {t.closed[(form.reason as 'switch' | 'date' | 'count') ?? 'switch'] ?? t.closed.switch}
        </p>
      </main>
    )
  // WSC-001: one screen in front of the questions, with the start button as
  // its only action (rule 6: the decline is closing the tab).
  if (form.welcome && !welcomeDone)
    return (
      <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-4 p-4 text-center">
        <h1 className="text-xl font-semibold" dir="auto">
          {form.welcome.title || form.title}
        </h1>
        {/* FTE-001 rule 3: the estimate sits where the decision to start is
            made, and nowhere else on the page. */}
        {form.timeEstimate ? (
          <p dir="auto" className="text-sm text-tertiary">
            {form.timeEstimate}
          </p>
        ) : null}
        {form.welcome.body ? (
          <p dir="auto" className="whitespace-pre-line text-start">
            {form.welcome.body}
          </p>
        ) : null}
        <Button onClick={() => setWelcomeDone(true)}>{form.welcome.buttonLabel || t.start}</Button>
      </main>
    )

  if (phase === 'sent')
    return (
      <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-2 p-4">
        <h1 className="text-xl font-semibold">{t.sentTitle}</h1>
        <p aria-hidden="true">{t.sentBody(form.title)}</p>
        {/* TMF-001 rule 4: the respondent hears that the clock, not they, sent it. */}
        {sentByClock ? <Callout tone="warning">{t.timedSentByClock}</Callout> : null}
        <p className="text-sm text-tertiary">
          {t.reference}: <bdi dir="ltr">{reference}</bdi>
        </p>
      </main>
    )

  // The final-stretch window lives in core, so the surface cannot drift from
  // the number its test asserts.
  const clockState = started
    ? {
        open: (remaining ?? 0) > 0,
        remainingMs: remaining ?? 0,
        expired: (remaining ?? 0) <= 0,
        deadline: started.deadline,
      }
    : null
  const finalStretch = clockState ? inFinalStretch(clockState) : false
  const expired = clockState?.expired ?? false

  const errorFor = (f: PublicField) => errors.find((e) => e.fieldId === fieldDomId(f.id))?.message
  const set = (id: string, v: unknown) => setAnswers((a) => ({ ...a, [id]: v }))

  return (
    <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-xl font-semibold">{form.title}</h1>
      {/* NJS-001 (spec 14.122): a reader with scripts off gets this page's HTML
          and nothing else, so the way to answer is a link they can follow. */}
      <noscript>
        <p>
          <a href={`/api/f/${linkId}/plain`}>{formStrings(form.language).noScriptLink}</a>
        </p>
      </noscript>
      {form.description ? <p dir="auto">{form.description}</p> : null}
      {form.sensitiveDataWarning ? <Callout tone="warning">{t.sensitive}</Callout> : null}
      {timed ? (
        // The countdown is registered as a still surface on purpose: the one
        // number a respondent must be able to read never moves.
        <MotionSurface id="forms.timed-countdown" as="div" className="space-y-1">
          {started ? (
            <>
              {/* Rule 3: plain text, no pulse, no colour until the final minute. */}
              <p
                role="timer"
                aria-live="off"
                className={
                  finalStretch ? 'text-sm font-medium text-status-warning-text' : 'text-sm'
                }
              >
                {t.timedRemaining(t.clockText(remaining ?? 0))}
              </p>
              {finalStretch ? <Callout tone="warning">{t.timedFinalMinute}</Callout> : null}
              {expired ? <Callout tone="warning">{t.timedExpired}</Callout> : null}
            </>
          ) : (
            // Rule 1: the minutes, what happens at zero, and that it cannot be
            // paused, all stated before the first question is touched.
            <Callout tone="neutral" title={t.timedTitle(timed)}>
              <p>{t.timedAtZero}</p>
              <p>{t.timedCannotPause}</p>
            </Callout>
          )}
        </MotionSurface>
      ) : null}
      <ErrorSummary errors={errors} attempt={attempt} title={t.errorsToFix(errors.length)} />
      {savedDraft ? (
        <Callout tone="neutral" title={t.draftFoundTitle}>
          <p>{t.draftFoundBody}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={useSavedDraft}>
              {t.draftUse}
            </Button>
            <Button type="button" variant="ghost" onClick={dropSavedDraft}>
              {t.draftDiscard}
            </Button>
          </div>
        </Callout>
      ) : null}
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-4"
        aria-label={form.title}
        // Rule 2: any first interaction with the page, not the load, starts it.
        onFocusCapture={beginAttempt}
        onChangeCapture={beginAttempt}
      >
        {fields.map((f) => {
          if (!visible.has(f.id)) return null
          const id = fieldDomId(f.id)
          const error = errorFor(f)
          const common = {
            id,
            label: f.label,
            hint:
              [f.help, prefilled[f.id] !== undefined ? t.prefilledHint : '']
                .filter(Boolean)
                .join(' ') || undefined,
            error: error ? `${t.errorPrefix}: ${error}` : undefined,
            required: f.required,
            requiredLabel: t.required,
            disabled: f.readOnly,
          }
          if (f.type === 'text')
            return (
              <TextArea
                key={f.id}
                {...common}
                rows={3}
                maxLength={f.rules.maxChars}
                value={String(answers[f.id] ?? '')}
                onChange={(e) => set(f.id, e.target.value)}
              />
            )
          // RSF-001: a number field with a stated scale is a rating, and the
          // respondent taps one point. One point, no zero, no halves.
          if (f.type === 'number' && f.rules.scale) {
            const scale = f.rules.scale
            const shape = f.rules.shape ?? 'stars'
            const chosen = Number(answers[f.id] ?? 0)
            const points = Array.from({ length: scale }, (_, i) => i + 1)
            return (
              <fieldset
                key={f.id}
                className="space-y-2"
                aria-describedby={f.help ? `${id}-hint` : undefined}
                aria-invalid={error ? true : undefined}
              >
                <legend className="label">
                  {f.label}
                  {f.required ? ` (${t.required})` : ''}
                </legend>
                {f.help ? (
                  <p id={`${id}-hint`} dir="auto" className="text-xs text-tertiary">
                    {f.help}
                  </p>
                ) : null}
                {/* The row runs low to high from the reading edge, so in Arabic
                    the high end sits at the reading start. Native radios give
                    one tap and arrow keys for free. */}
                <div
                  dir="ltr"
                  role="radiogroup"
                  aria-label={f.label}
                  className="flex flex-col gap-1 sm:flex-row sm:flex-wrap"
                >
                  {points.map((point) => (
                    <label
                      key={point}
                      className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[12px] border border-neutral-200 px-2 py-0.5 dark:border-(--hub-panel-2) [@media(pointer:coarse)]:min-h-11"
                    >
                      <input
                        type="radio"
                        name={id}
                        value={point}
                        checked={chosen === point}
                        disabled={f.readOnly}
                        aria-label={t.ratingPoint(point, scale)}
                        onChange={() => set(f.id, point)}
                      />
                      <span aria-hidden="true">{shape === 'stars' ? '★' : t.num(point)}</span>
                    </label>
                  ))}
                </div>
                {shape === 'bar' && (f.rules.lowLabel || f.rules.highLabel) ? (
                  <div className="flex justify-between text-xs text-tertiary">
                    <span dir="auto">{f.rules.lowLabel}</span>
                    <span dir="auto">{f.rules.highLabel}</span>
                  </div>
                ) : null}
                <p className="text-xs text-tertiary">{t.ratingScale(scale)}</p>
                {error ? (
                  <p
                    role="alert"
                    id={`${id}-error`}
                    dir="auto"
                    className="text-xs text-danger-text"
                  >
                    {t.errorPrefix}: {error}
                  </p>
                ) : null}
              </fieldset>
            )
          }
          if (f.type === 'number')
            return (
              <TextField
                key={f.id}
                {...common}
                type="number"
                inputMode="decimal"
                min={f.rules.min}
                max={f.rules.max}
                value={String(answers[f.id] ?? '')}
                onChange={(e) => set(f.id, e.target.value)}
              />
            )
          if (f.type === 'date')
            return (
              <TextField
                key={f.id}
                {...common}
                type="date"
                value={String(answers[f.id] ?? '')}
                onChange={(e) => set(f.id, e.target.value)}
              />
            )
          if (f.type === 'select')
            return (
              <SelectField
                key={f.id}
                {...common}
                value={String(answers[f.id] ?? '')}
                onChange={(e) => set(f.id, e.target.value)}
              >
                <option value="">{t.chooseOne}</option>
                {f.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            )
          if (f.type === 'multi_select' || f.type === 'checkbox')
            return (
              <fieldset
                key={f.id}
                className="space-y-1"
                aria-describedby={f.help ? `${id}-hint` : undefined}
                aria-invalid={error ? true : undefined}
              >
                {/* Group label: the question is announced before the options (FFM-007 rule 2). */}
                <legend className="label">
                  {f.label}
                  {f.required ? ` (${t.required})` : ''}
                </legend>
                {f.help ? (
                  <p id={`${id}-hint`} dir="auto" className="text-xs text-tertiary">
                    {f.help}
                  </p>
                ) : null}
                {f.type === 'checkbox' ? (
                  <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                    <input
                      id={id}
                      type="checkbox"
                      checked={answers[f.id] === true}
                      disabled={f.readOnly}
                      onChange={(e) => set(f.id, e.target.checked)}
                    />
                    {t.yes}
                  </label>
                ) : (
                  f.options.map((o, i) => {
                    const chosen = Array.isArray(answers[f.id]) ? (answers[f.id] as string[]) : []
                    return (
                      <label
                        key={o.id}
                        className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11"
                      >
                        <input
                          id={i === 0 ? id : undefined}
                          type="checkbox"
                          checked={chosen.includes(o.id)}
                          disabled={f.readOnly}
                          onChange={(e) =>
                            set(
                              f.id,
                              e.target.checked
                                ? [...chosen, o.id]
                                : chosen.filter((v) => v !== o.id),
                            )
                          }
                        />
                        {o.label}
                      </label>
                    )
                  })
                )}
                {error ? (
                  <p
                    role="alert"
                    id={`${id}-error`}
                    dir="auto"
                    className="text-xs text-danger-text"
                  >
                    {t.errorPrefix}: {error}
                  </p>
                ) : null}
              </fieldset>
            )
          return (
            <TextField
              key={f.id}
              {...common}
              maxLength={f.rules.maxChars}
              value={String(answers[f.id] ?? '')}
              onChange={(e) => set(f.id, e.target.value)}
            />
          )
        })}

        {form.uploads ? (
          <fieldset className="space-y-2">
            <legend className="label">{t.attachFiles}</legend>
            <p id="ff-files-limits" className="text-xs text-tertiary">
              {describeUploadLimits(form.uploads, t)}
            </p>
            <input
              id="ff-files"
              type="file"
              multiple
              accept={form.uploads.acceptedMimes.join(',')}
              aria-describedby="ff-files-limits"
              className="min-h-11"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <ul className="space-y-2" aria-label={t.files}>
              {uploads.map((u) => (
                <li key={u.key} className="flex flex-wrap items-center gap-2">
                  <span dir="auto" className="min-w-0 break-all">
                    {u.name}
                  </span>
                  {/* Text carries the state; colour is never the only signal. */}
                  <span role="status">
                    {u.status === 'queued' && t.waiting}
                    {u.status === 'uploading' && (
                      <>
                        <progress
                          aria-label={t.uploadingName(u.name)}
                          max={100}
                          value={Math.round((u.progress ?? 0) * 100)}
                        />{' '}
                        {t.uploading} {t.num(Math.round((u.progress ?? 0) * 100))}%
                      </>
                    )}
                    {u.status === 'done' && t.uploaded}
                    {u.status === 'failed' && t.failed(u.error ?? '')}
                  </span>
                  {u.status === 'failed' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => dispatch({ type: 'retry', key: u.key })}
                    >
                      {t.retry(u.name)}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      files.current.delete(u.key)
                      dispatch({ type: 'remove', key: u.key })
                    }}
                  >
                    {t.remove(u.name)}
                  </Button>
                </li>
              ))}
            </ul>
          </fieldset>
        ) : null}

        {/* Honeypot (FRS-005 rule 1): out of sight and out of the tab order. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            {t.honeypotLabel}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </label>
        </div>

        {form.consentText ? (
          <p dir="auto" className="text-sm">
            {form.consentText}
          </p>
        ) : null}
        {notice ? <Callout tone="danger">{notice}</Callout> : null}
        {/* FFM-004: a draft is offered on a published form only. A closed form takes no save, and a
            timed one refuses one (TMF-001 rule 6), so the control would be a promise the server
            does not keep. */}
        {form.state === 'published' && !timed ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              loading={savingDraft}
              disabled={busy || spent || savingDraft}
              onClick={() => void saveDraft()}
            >
              {t.draftSave}
            </Button>
            {draftNotice ? (
              <p role="status" className="text-xs text-tertiary">
                {draftNotice}
              </p>
            ) : null}
          </div>
        ) : null}
        <Button
          type="submit"
          loading={busy}
          disabled={busy || spent || uploadsBlockSubmit(uploads)}
        >
          {t.send}
        </Button>
        {uploadsBlockSubmit(uploads) ? (
          <p className="text-xs text-tertiary">{t.sendBlocked}</p>
        ) : null}
      </form>
      {/* The credit belongs on the page and nowhere else (PMK-001 rules 4 and
          5). One line, a link, the page's own language and direction. */}
      {form.platformMark?.show ? (
        <footer className="pt-6 text-center text-xs text-tertiary">
          <span dir="auto">{t.madeWith} </span>
          <a
            href="https://learninghub.app"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline"
          >
            {t.madeWithLink}
          </a>
        </footer>
      ) : null}
    </main>
  )
}
