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
 * The form's language sets the page words, digits and direction (English
 * and Arabic, `lib/form-strings.ts`). The form's own labels, help and
 * consent text come from the owner and render as written.
 */
import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { visibleFieldIds, type Challenge } from '@learning-hub/core/forms'
import { apiGet, apiSend, apiSendWithProgress, HubApiError } from '@/lib/transport'
import { formStrings } from '@/lib/form-strings'
import {
  describeUploadLimits,
  fieldDomId,
  fileToBase64,
  requiredErrors,
  serverErrors,
  solveInSlices,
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

interface PublicForm {
  state: 'published' | 'closed'
  title: string
  reason?: string
  description?: string
  language?: string
  consentText?: string
  sensitiveDataWarning?: boolean
  fields?: PublicField[]
  uploads?: PublicUploadRules | null
}

type Phase = 'loading' | 'missing' | 'ready' | 'sent'

export function PublishedForm({ linkId }: { linkId: string }) {
  const [form, setForm] = useState<PublicForm | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [answers, setAnswers] = useState<Answers>({})
  const [errors, setErrors] = useState<{ fieldId: string; message: string }[]>([])
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [reference, setReference] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [uploads, dispatch] = useReducer(uploadReducer, [] as UploadItem[])
  const files = useRef(new Map<string, File>())
  const idempotencyKey = useRef(globalThis.crypto.randomUUID())
  const linkBase = `/api/f/${encodeURIComponent(linkId)}`

  useEffect(() => {
    let alive = true
    apiGet<PublicForm>(linkBase)
      .then((f) => {
        if (!alive) return
        setForm(f)
        setPhase('ready')
      })
      .catch(() => alive && setPhase('missing'))
    return () => {
      alive = false
    }
  }, [linkBase])

  const fields = useMemo(() => form?.fields ?? [], [form])
  const visible = useMemo(() => visibleFieldIds(fields, answers), [fields, answers])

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

  // The page language sets the words, the digits and the direction.
  const t = formStrings(form?.language)
  const dir = t.dir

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
    }
    return apiSend<{ ok: boolean; reference: string }>(`${linkBase}/submit`, 'POST', body)
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setNotice('')
    const missing = requiredErrors(fields, answers, visible, t)
    if (missing.length > 0) {
      setErrors(missing)
      setAttempt((n) => n + 1)
      return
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
      setPhase('sent')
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
      } else if (e instanceof HubApiError && e.status === 410) {
        setForm((f) => (f ? { ...f, state: 'closed', reason: 'switch' } : f))
      } else {
        setNotice(e instanceof HubApiError && e.status === 429 ? t.tooManyTries : t.sendFailed)
      }
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'loading') return <p role="status">{formStrings(undefined).loading}</p>
  if (phase === 'missing' || !form)
    return (
      <main className="mx-auto max-w-xl p-4">
        <h1 className="text-xl font-semibold">{t.notAvailable}</h1>
        <p>{t.notAvailableBody}</p>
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
  if (phase === 'sent')
    return (
      <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-2 p-4">
        <h1 className="text-xl font-semibold">{t.sentTitle}</h1>
        <p role="status">{t.sentBody(form.title)}</p>
        <p className="text-sm text-tertiary">
          {t.reference}: <bdi dir="ltr">{reference}</bdi>
        </p>
      </main>
    )

  const errorFor = (f: PublicField) => errors.find((e) => e.fieldId === fieldDomId(f.id))?.message
  const set = (id: string, v: unknown) => setAnswers((a) => ({ ...a, [id]: v }))

  return (
    <main dir={dir} lang={t.lang} className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-xl font-semibold">{form.title}</h1>
      {form.description ? <p dir="auto">{form.description}</p> : null}
      {form.sensitiveDataWarning ? <Callout tone="warning">{t.sensitive}</Callout> : null}
      <ErrorSummary errors={errors} attempt={attempt} title={t.errorsToFix(errors.length)} />
      <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label={form.title}>
        {fields.map((f) => {
          if (!visible.has(f.id)) return null
          const id = fieldDomId(f.id)
          const error = errorFor(f)
          const common = {
            id,
            label: f.label,
            hint: f.help || undefined,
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
                      className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[12px] border border-neutral-200 px-2 dark:border-(--hub-panel-2)"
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
                  <div dir="ltr" className="flex justify-between text-xs text-tertiary">
                    <span dir="auto">{f.rules.lowLabel}</span>
                    <span dir="auto">{f.rules.highLabel}</span>
                  </div>
                ) : null}
                <p className="text-xs text-tertiary">{t.ratingScale(scale)}</p>
                {error ? (
                  <p id={`${id}-error`} dir="auto" className="text-xs text-danger-text">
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
                  <label className="flex min-h-11 items-center gap-2">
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
                      <label key={o.id} className="flex min-h-11 items-center gap-2">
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
                  <p id={`${id}-error`} dir="auto" className="text-xs text-danger-text">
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
        <Button type="submit" loading={busy} disabled={busy || uploadsBlockSubmit(uploads)}>
          {t.send}
        </Button>
        {uploadsBlockSubmit(uploads) ? (
          <p className="text-xs text-tertiary">{t.sendBlocked}</p>
        ) : null}
      </form>
    </main>
  )
}
