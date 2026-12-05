'use client'

/**
 * The first reading experience (spec 18/49 WLC-001 to WLC-007), at /reading/welcome.
 *
 * A short sample you can mark up offline, hints that show once, the system defaults and the prompt to
 * adjust them, three ways to add a first file, an accessibility screen you can skip, and a tour you can
 * replay. Everything it remembers is one blob on this device (`reading.firstread`).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend, apiUpload } from '@/lib/transport'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import {
  announceReadingAppearance,
  readSystemValues,
  useReadingAppearance,
} from '@/components/reading/use-reading-appearance'
import { formatAppNumber } from '@/lib/format'
import { FirstHint } from '@/components/reading/FirstHint'
import { ReadingEmptyState } from '@/components/reading/ReadingEmptyState'
import { readingErrorMessage } from '@/components/reading/reading-errors'
import { ReadingTour } from '@/components/reading/ReadingTour'
import {
  CONTRASTS,
  DEFAULT_A11Y,
  MOTIONS,
  TEXT_SCALES,
  chooseA11y,
  previewStyle,
  skipA11y,
} from '@learning-hub/core/firstread/a11y'
import {
  DEFAULTS_TABLE,
  shouldPromptAdjust,
  systemDefaults,
  type SystemValues,
} from '@learning-hub/core/firstread/defaults'
import {
  dismissHint,
  resetHints,
  turnHintsOff,
  type HintId,
} from '@learning-hub/core/firstread/hints'
import {
  ACCEPT_ATTRIBUTE,
  OPEN_PATHS,
  SUPPORTED_EXTENSIONS,
  checkFile,
  checkLink,
  errorKey,
  type OpenError,
} from '@learning-hub/core/firstread/open'
import { sampleDocument, type SampleAnnotationType } from '@learning-hub/core/firstread/sample'
import {
  FIRST_READ_KEY,
  parseFirstRead,
  serializeFirstRead,
  type FirstReadState,
} from '@learning-hub/core/firstread/state'
import { TOUR_IDLE, startTour, type TourState } from '@learning-hub/core/firstread/tour'
import './reading-lane-catalogs'

const HINT_FOR_TYPE: Record<SampleAnnotationType, HintId> = {
  highlight: 'select',
  note: 'note',
  bookmark: 'bookmark',
  ink: 'ink',
}

export function ReadingWelcome({ examMode = false }: { examMode?: boolean }) {
  const { t, dir, locale } = useReadingTranslator()
  // The applied appearance, so the sample wears the theme the reader is actually in.
  const applied = useReadingAppearance()

  const qc = useQueryClient()
  const [state, setState] = useState<FirstReadState | null>(null)
  const [tour, setTour] = useState<TourState>(TOUR_IDLE)
  const [error, setError] = useState<OpenError | null>(null)
  const [keepFailed, setKeepFailed] = useState<string | null>(null)
  const [requestFailed, setRequestFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)
  const [link, setLink] = useState('')
  const [showLink, setShowLink] = useState(false)
  const [prompt, setPrompt] = useState(false)
  const [system, setSystem] = useState<SystemValues | null>(null)
  const library = useQuery({
    queryKey: ['welcome-library'],
    queryFn: () => apiGet<{ sources: unknown[] }>('/api/reading?limit=1'),
  })
  const fileInput = useRef<HTMLInputElement | null>(null)

  const save = useCallback((next: FirstReadState) => {
    setState(next)
    writeDeviceStorage(FIRST_READ_KEY, serializeFirstRead(next))
    // The choice is applied as soon as it is made: the sample and any reading surface already on
    // screen re-read it instead of waiting for a reload.
    announceReadingAppearance()
  }, [])

  useEffect(() => {
    const loaded = parseFirstRead(readDeviceStorage(FIRST_READ_KEY))
    const started = loaded.startedAt === null ? { ...loaded, startedAt: Date.now() } : loaded
    setState(started)
    if (loaded.startedAt === null) writeDeviceStorage(FIRST_READ_KEY, serializeFirstRead(started))
    setSystem(readSystemValues())
  }, [])

  // Rule 2 of WLC-003: ask once, after three minutes.
  useEffect(() => {
    if (!state) return
    const check = () => {
      if (shouldPromptAdjust(state.startedAt, Date.now(), state.adjustPrompted)) setPrompt(true)
    }
    check()
    const timer = window.setInterval(check, 15_000)
    return () => window.clearInterval(timer)
  }, [state])

  if (!state || !system) return null

  const defaults = systemDefaults(system)
  const valueText = (setting: 'theme' | 'textScale' | 'language'): string =>
    setting === 'textScale'
      ? `${formatAppNumber(Math.round(defaults.textScale * 100))}%`
      : t(`wlc.defaults.value.${defaults[setting]}`)
  const sample = sampleDocument(locale)

  const addFile = async (file: File) => {
    const verdict = checkFile(file.name, file.size)
    if (!verdict.ok) {
      setRequestFailed(null)
      return setError(verdict.error)
    }
    setError(null)
    setRequestFailed(null)
    setBusy(true)
    try {
      const form = new FormData()
      form.append('file', file)
      await apiUpload('/api/reading', form)
      await qc.invalidateQueries()
      setAdded(true)
    } catch (e) {
      // The file passed the check; what failed is the request. Saying "wrong file type" here sends
      // the reader to fix a file that was never the problem.
      setRequestFailed(readingErrorMessage(e, t, 'wlc.open.error.request'))
    } finally {
      setBusy(false)
    }
  }

  const addLink = async () => {
    const verdict = checkLink(link)
    if (!verdict.ok) {
      setRequestFailed(null)
      return setError(verdict.error)
    }
    setError(null)
    setRequestFailed(null)
    setBusy(true)
    try {
      await apiSend('/api/reading/ingest', 'POST', { mode: 'url', url: link.trim() })
      await qc.invalidateQueries()
      setAdded(true)
    } catch (e) {
      setRequestFailed(readingErrorMessage(e, t, 'wlc.open.error.request'))
    } finally {
      setBusy(false)
    }
  }

  const keepSample = async () => {
    setBusy(true)
    setKeepFailed(null)
    try {
      await apiSend('/api/reading/ingest', 'POST', {
        mode: 'markdown',
        title: sample.title,
        content: sample.markdown,
      })
      await qc.invalidateQueries()
      setAdded(true)
    } catch (e) {
      // A write that fails says so. Without this the button re-enabled and the reader could not tell
      // whether the sample had been kept.
      setKeepFailed(readingErrorMessage(e, t, 'wlc.sample.keepFailed'))
    } finally {
      setBusy(false)
    }
  }

  const onDismiss = (id: HintId) => save({ ...state, hints: dismissHint(state.hints, id) })
  const onNever = () => save({ ...state, hints: turnHintsOff(state.hints) })
  const changeTour = (next: TourState) => {
    setTour(next)
    if (next.finished) save({ ...state, tourFinished: true })
  }

  return (
    <div className="space-y-6" dir={dir}>
      <section aria-label={t('wlc.sample.title')} data-testid="welcome-sample">
        <h2 className="text-base font-medium">{t('wlc.sample.title')}</h2>
        <p className="mt-1 text-xs text-tertiary">{t('wlc.sample.note')}</p>
        <article
          lang={sample.locale}
          dir={sample.locale === 'ar' ? 'rtl' : 'ltr'}
          className="lh-reading-text mt-3 space-y-3 rounded-xl border border-ac-text/15 p-4"
          style={previewStyle(state.a11y, applied?.theme ?? defaults.theme)}
        >
          <h3 className="text-sm font-medium">{sample.title}</h3>
          {sample.blocks.map((b) => (
            <div key={b.id}>
              <p data-annotation={b.annotation?.type}>
                {b.annotation?.type === 'highlight' ? <mark>{b.text}</mark> : b.text}
                {b.annotation?.type === 'bookmark' ? (
                  <span role="img" aria-label={b.annotation.label}>
                    {' '}
                    ★
                  </span>
                ) : null}
                {b.annotation?.type === 'ink' ? (
                  <svg
                    role="img"
                    aria-label={b.annotation.label}
                    viewBox="0 0 60 12"
                    className="ms-2 inline h-3 w-14"
                  >
                    <path
                      d="M2 8 C 12 0, 18 12, 28 6 S 46 2, 58 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                ) : null}
              </p>
              {b.annotation?.type === 'note' ? (
                <p className="mt-1 border-s-2 ps-2 text-xs">{b.annotation.label}</p>
              ) : null}
              {b.annotation ? (
                <FirstHint
                  id={HINT_FOR_TYPE[b.annotation.type]}
                  state={state.hints}
                  examMode={examMode}
                  onDismiss={onDismiss}
                  onNever={onNever}
                  t={t}
                />
              ) : null}
            </div>
          ))}
        </article>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="min-h-11 rounded-lg bg-ac-text/10 px-3 text-sm font-medium"
            disabled={busy}
            onClick={keepSample}
          >
            {t('wlc.sample.keep')}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg px-3 text-sm text-secondary"
            onClick={() => save({ ...state, hints: resetHints() })}
          >
            {t('wlc.hint.reset')}
          </button>
        </div>
        {keepFailed ? (
          <div role="alert" className="mt-2 text-sm text-danger-text" data-testid="welcome-keep-failed">
            <p>{keepFailed}</p>
            <button
              type="button"
              className="mt-1 min-h-11 px-2 underline"
              disabled={busy}
              onClick={() => void keepSample()}
            >
              {t('wlc.sample.keepRetry')}
            </button>
          </div>
        ) : null}
        {added ? (
          <p role="status" className="mt-2 text-sm">
            {t('wlc.added')}{' '}
            <Link href="/reading" className="underline">
              {t('wlc.added.open')}
            </Link>
          </p>
        ) : null}
      </section>

      {library.isError ? (
        <div role="alert" className="text-sm text-danger-text" data-testid="welcome-library-failed">
          <p>{t('wlc.library.failed')}</p>
          <button
            type="button"
            className="mt-1 min-h-11 px-2 underline"
            disabled={library.isFetching}
            onClick={() => void library.refetch()}
          >
            {t('wlc.library.retry')}
          </button>
        </div>
      ) : library.data && library.data.sources.length === 0 && !added ? (
        <ReadingEmptyState kind="library" />
      ) : null}

      <section aria-label={t('wlc.open.title')} data-testid="welcome-open">
        <h2 className="text-base font-medium">{t('wlc.open.title')}</h2>
        <p className="mt-1 text-xs text-tertiary">
          {t('wlc.open.types', { types: SUPPORTED_EXTENSIONS.join(' ') })}
        </p>
        <div
          className="mt-2 rounded-xl border border-dashed border-ac-text/30 p-3"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const f = e.dataTransfer?.files?.[0]
            if (f) void addFile(f)
          }}
        >
          <p className="text-xs text-secondary">{t('wlc.open.drop')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {OPEN_PATHS.map((p) =>
              p.href ? (
                <Link
                  key={p.id}
                  href={p.href}
                  className="inline-flex min-h-11 items-center rounded-lg bg-ac-text/10 px-3 text-sm font-medium"
                >
                  {t(`wlc.open.${p.id}`)}
                </Link>
              ) : (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy}
                  className="min-h-11 rounded-lg bg-ac-text/10 px-3 text-sm font-medium"
                  onClick={() =>
                    p.id === 'picker' ? fileInput.current?.click() : setShowLink(true)
                  }
                >
                  {t(`wlc.open.${p.id}`)}
                </button>
              ),
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={ACCEPT_ATTRIBUTE}
            aria-label={t('wlc.open.picker')}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void addFile(f)
              e.target.value = ''
            }}
          />
          {showLink ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                className="input min-h-11 flex-1"
                type="url"
                inputMode="url"
                dir="ltr"
                value={link}
                aria-label={t('wlc.open.linkLabel')}
                placeholder="https://"
                onChange={(e) => setLink(e.target.value)}
              />
              <button
                type="button"
                className="min-h-11 rounded-lg px-3 text-sm font-medium"
                disabled={busy}
                onClick={addLink}
              >
                {t('wlc.open.linkAdd')}
              </button>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="mt-2 text-sm text-danger-text">
              {t(errorKey(error))}
            </p>
          ) : null}
          {requestFailed ? (
            <p role="alert" className="mt-2 text-sm text-danger-text" data-testid="welcome-request-failed">
              {requestFailed}
            </p>
          ) : null}
        </div>
        <a href="#reader-tour" className="mt-2 inline-flex min-h-11 items-center text-sm underline">
          {t('wlc.open.help')}
        </a>
      </section>

      <section aria-label={t('wlc.defaults.title')} data-testid="welcome-defaults">
        <h2 className="text-base font-medium">{t('wlc.defaults.title')}</h2>
        <ul className="mt-1 text-sm text-secondary">
          {DEFAULTS_TABLE.map((row) => (
            <li key={row.setting}>
              {t(`wlc.defaults.${row.setting}`)}: {valueText(row.setting)}
            </li>
          ))}
        </ul>
        {prompt ? (
          <div role="status" className="mt-2 rounded-lg bg-ac-text/5 p-3 text-sm">
            <p>{t('wlc.defaults.prompt')}</p>
            <button
              type="button"
              className="min-h-11 px-2 underline"
              onClick={() => {
                setPrompt(false)
                save({ ...state, adjustPrompted: true })
                document.getElementById('welcome-a11y')?.scrollIntoView?.()
              }}
            >
              {t('wlc.defaults.adjust')}
            </button>
            <button
              type="button"
              className="min-h-11 px-2 underline"
              onClick={() => {
                setPrompt(false)
                save({ ...state, adjustPrompted: true })
              }}
            >
              {t('wlc.defaults.keep')}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="mt-2 min-h-11 rounded-lg px-3 text-sm text-secondary"
          onClick={() => {
            const sys = readSystemValues()
            setSystem(sys)
            // Back to the system's values: the stored choices return to their defaults.
            save({ ...state, a11y: { ...DEFAULT_A11Y, seen: state.a11y.seen } })
          }}
        >
          {t('wlc.defaults.reset')}
        </button>
      </section>

      <section id="welcome-a11y" aria-label={t('wlc.a11y.title')} data-testid="welcome-a11y">
        <h2 className="text-base font-medium">{t('wlc.a11y.title')}</h2>
        <fieldset className="mt-2">
          <legend className="text-xs text-secondary">{t('wlc.a11y.contrast')}</legend>
          <div className="flex gap-1">
            {CONTRASTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={state.a11y.contrast === c}
                className={`min-h-11 rounded-lg px-3 text-sm ${state.a11y.contrast === c ? 'bg-ac-text/10 font-medium' : 'text-secondary'}`}
                onClick={() => save({ ...state, a11y: chooseA11y(state.a11y, { contrast: c }) })}
              >
                {t(`wlc.a11y.contrast.${c}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-2">
          <legend className="text-xs text-secondary">{t('wlc.a11y.size')}</legend>
          <div className="flex flex-wrap gap-1">
            {TEXT_SCALES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={state.a11y.textScale === s}
                className={`min-h-11 rounded-lg px-3 text-sm ${state.a11y.textScale === s ? 'bg-ac-text/10 font-medium' : 'text-secondary'}`}
                onClick={() => save({ ...state, a11y: chooseA11y(state.a11y, { textScale: s }) })}
              >
                {formatAppNumber(Math.round(s * 100))}%
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-2">
          <legend className="text-xs text-secondary">{t('wlc.a11y.motion')}</legend>
          <div className="flex gap-1">
            {MOTIONS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={state.a11y.motion === m}
                className={`min-h-11 rounded-lg px-3 text-sm ${state.a11y.motion === m ? 'bg-ac-text/10 font-medium' : 'text-secondary'}`}
                onClick={() => save({ ...state, a11y: chooseA11y(state.a11y, { motion: m }) })}
              >
                {t(`wlc.a11y.motion.${m}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <p
          className="mt-2 rounded-lg p-3"
          style={previewStyle(state.a11y, applied?.theme ?? defaults.theme)}
        >
          {t('wlc.a11y.preview')}
        </p>
        <button
          type="button"
          className="mt-2 min-h-11 rounded-lg px-3 text-sm text-secondary"
          onClick={() => save({ ...state, a11y: skipA11y() })}
        >
          {t('wlc.a11y.skip')}
        </button>
        <p className="mt-1 text-xs text-tertiary">{t('wlc.a11y.later')}</p>
      </section>

      <section id="reader-tour" aria-label={t('wlc.tour.title')} data-testid="welcome-tour">
        <h2 className="text-base font-medium">{t('wlc.tour.title')}</h2>
        {tour.step === null ? (
          <button
            type="button"
            className="mt-2 min-h-11 rounded-lg bg-ac-text/10 px-3 text-sm font-medium"
            onClick={() => setTour(startTour())}
          >
            {state.tourFinished ? t('wlc.tour.replay') : t('wlc.tour.start')}
          </button>
        ) : null}
        <div className="mt-2">
          <ReadingTour state={tour} onChange={changeTour} rtl={dir === 'rtl'} t={t} />
        </div>
      </section>
    </div>
  )
}
