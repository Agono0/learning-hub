'use client'

/**
 * The quick capture box on `/inbox` (spec 17.02, QCP-001 to QCP-012).
 *
 * One box, four questions answered before anything is saved: what the paste is (QCP-002), which way
 * it reads (QCP-006), whether a limit holds it (QCP-010), and whether the entry point it was opened
 * from may take it at all (QCP-007). `quickCaptureView` in `@learning-hub/core/capture/quick-capture`
 * decides all four in one fixed order; this component only renders the answer and remembers what the
 * person typed.
 *
 * What is real here and what is not:
 * - The draft, the burst counter and the day counter live on this device (QCP-004 rule 4: one draft
 *   per device). The account's own day count comes from `/api/capture/usage`, so the warning is
 *   about the account and not about this browser.
 * - Free storage comes from `navigator.storage.estimate()`, so the text-only floor is measured, not
 *   assumed.
 * - A link's title is fetched once it stops changing, at most three times, and the title is what the
 *   inbox row is filed under (QCP-009). A failed fetch keeps the raw URL; it never blocks the save.
 * - Attachments are named and measured here, but the file body is not uploaded by this box: the
 *   capture route takes text and a source URL. A file over the limit is refused before it is
 *   attached, with the limit named (QCP-002 rule 4).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  afterEnrichmentFailure,
  applyEnrichment,
  nextEnrichment,
  pendingLine,
  type InboxItemFacts,
} from '@learning-hub/core/capture/enrich'
import {
  replaceNeedsConfirm,
  restoreDecision,
  shouldWriteDraft,
  type DraftRecord,
} from '@learning-hub/core/capture/draft'
import { waitMessage } from '@learning-hub/core/capture/limits'
import type { CaptureKind } from '@learning-hub/core/capture/detect'
import type { CaptureEntry } from '@learning-hub/core/capture/lock-capture'
import { quickCapturePayload, quickCaptureView } from '@learning-hub/core/capture/quick-capture'
import { DictateButton } from '@/components/capture/DictateButton'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Panel, SelectField, TextArea } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'

const DRAFT_KEY = 'lh.capture.draft.v1'
const BURST_KEY = 'lh.capture.burst.v1'
const DAY_KEY = 'lh.capture.day.v1'
const BURST_WINDOW_MS = 60_000
const ENRICH_DEBOUNCE_MS = 800
const KINDS: readonly CaptureKind[] = ['text', 'link', 'image', 'voice', 'file']

/** The entry point the page was opened from, read once from the address (QCP-007). */
export function captureEntryFromUrl(search: string): CaptureEntry {
  const entry = new URLSearchParams(search).get('entry')
  return entry === 'lock-screen' || entry === 'widget' || entry === 'shortcut' ? entry : 'app'
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function readDraft(): DraftRecord | null {
  const raw = storage()?.getItem(DRAFT_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as DraftRecord
    return typeof parsed?.text === 'string' && typeof parsed?.savedAt === 'number' ? parsed : null
  } catch {
    return null
  }
}

function writeDraft(record: DraftRecord | null): void {
  const store = storage()
  if (!store) return
  if (record === null) store.removeItem(DRAFT_KEY)
  else store.setItem(DRAFT_KEY, JSON.stringify(record))
}

function localDay(now: number): string {
  const d = new Date(now)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** The captures in the last minute on this device (QCP-010 rule 1). */
function readBurst(now: number): number[] {
  const raw = storage()?.getItem(BURST_KEY)
  if (!raw) return []
  try {
    const list = JSON.parse(raw) as number[]
    return Array.isArray(list)
      ? list.filter((t) => typeof t === 'number' && now - t < BURST_WINDOW_MS)
      : []
  } catch {
    return []
  }
}

function readDay(now: number): number {
  const raw = storage()?.getItem(DAY_KEY)
  if (!raw) return 0
  try {
    const parsed = JSON.parse(raw) as { day?: string; count?: number }
    return parsed?.day === localDay(now) && typeof parsed.count === 'number' ? parsed.count : 0
  } catch {
    return 0
  }
}

function bumpCounters(now: number): void {
  const store = storage()
  if (!store) return
  const burst = [...readBurst(now), now]
  store.setItem(BURST_KEY, JSON.stringify(burst))
  store.setItem(DAY_KEY, JSON.stringify({ day: localDay(now), count: readDay(now) + 1 }))
}

interface LinkFacts {
  title: string | null
  summary: string | null
  /**
   * CNV-001: what the page lost on the way to text, from the same fetch that gave the title. It
   * travels with the capture so the inbox can report it; null when the answer carried none.
   */
  conversion: {
    state: string
    losses: Record<string, number>
    sourceChars: number
    textChars: number
  } | null
}

export function QuickCapturePanel({
  entry = 'app',
  lockScreenSupported = false,
  onSaved,
}: {
  entry?: CaptureEntry
  /** Whether this device offers a lock screen action at all (QCP-007 rule 5). */
  lockScreenSupported?: boolean
  onSaved?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const [text, setText] = useState('')
  const [kind, setKind] = useState<CaptureKind | null>(null)
  const [directionOverride, setDirectionOverride] = useState<'ltr' | 'rtl' | null>(null)
  const [file, setFile] = useState<{ name: string; bytes: number; isImage: boolean } | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [draftOffer, setDraftOffer] = useState<string | null>(null)
  const [askReplace, setAskReplace] = useState(false)
  const [freeBytes, setFreeBytes] = useState(Number.MAX_SAFE_INTEGER)
  const [accountToday, setAccountToday] = useState(0)
  const [facts, setFacts] = useState<LinkFacts | null>(null)
  const [enrichState, setEnrichState] = useState<'none' | 'pending' | 'done' | 'failed'>('none')
  const [retryToken, setRetryToken] = useState(0)

  const lastWrite = useRef(0)
  const latestText = useRef('')
  const draftTimer = useRef<number | null>(null)

  // The draft that survived a reload (QCP-004 rules 2 and 3), and what this device can say about
  // itself: free storage and the account's own count for today.
  useEffect(() => {
    const now = Date.now()
    const decision = restoreDecision(readDraft(), now)
    if (decision.kind === 'offer') setDraftOffer(decision.text)
    else if (decision.kind === 'drop') writeDraft(null)

    void (async () => {
      try {
        const estimate = await navigator.storage?.estimate?.()
        if (typeof estimate?.quota === 'number' && typeof estimate.usage === 'number')
          setFreeBytes(Math.max(0, estimate.quota - estimate.usage))
      } catch {
        // No estimate is not low storage: the floor stays out of the way.
      }
    })()

    const dayStart = new Date(now)
    dayStart.setHours(0, 0, 0, 0)
    void apiGet<{ usage?: { today?: number } }>('/api/capture/usage', {
      dayStart: dayStart.toISOString(),
    })
      .then((res) => setAccountToday(typeof res?.usage?.today === 'number' ? res.usage.today : 0))
      .catch(() => setAccountToday(0))
  }, [])

  const view = useMemo(
    () =>
      quickCaptureView({
        text,
        interfaceDirection: dir,
        directionOverride,
        kindOverride: kind,
        hasImage: file?.isImage ?? false,
        fileBytes: file?.bytes ?? null,
        recordingStarted: false,
        counters: {
          lastMinute: readBurst(Date.now()).length,
          today: accountToday + readDay(Date.now()),
          freeBytes,
        },
        entry,
        lockScreenSupported,
      }),
    [text, dir, directionOverride, kind, file, accountToday, freeBytes, entry, lockScreenSupported],
  )

  // QCP-004 rule 1: at most one write every 500 ms while typing, and the last text always lands.
  const scheduleDraft = useCallback((value: string) => {
    latestText.current = value
    const now = Date.now()
    const decision = shouldWriteDraft(lastWrite.current, now)
    const flush = () => {
      writeDraft({ text: latestText.current, savedAt: Date.now() })
      lastWrite.current = Date.now()
    }
    if (decision.write) {
      if (draftTimer.current !== null) window.clearTimeout(draftTimer.current)
      draftTimer.current = null
      flush()
      return
    }
    if (draftTimer.current !== null) window.clearTimeout(draftTimer.current)
    draftTimer.current = window.setTimeout(() => {
      draftTimer.current = null
      flush()
    }, decision.waitMs)
  }, [])

  /**
   * The one place this box's text changes, whether it arrived by typing or by dictation. The draft,
   * the status and the burst counter all key off this, so a spoken sentence takes the same path as
   * a pasted one - a dictated entry is a draft like any other and nothing is saved until Capture.
   */
  const applyText = useCallback(
    (next: string) => {
      setText(next)
      setStatus('idle')
      scheduleDraft(next)
    },
    [scheduleDraft],
  )

  useEffect(
    () => () => {
      if (draftTimer.current !== null) window.clearTimeout(draftTimer.current)
    },
    [],
  )

  // QCP-009: a link's details are fetched once the URL stops changing, at most three times, and a
  // failure keeps the raw URL rather than blocking the capture.
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void retryToken
    const url = view.sourceUrl
    if (url === null) {
      setFacts(null)
      setEnrichState('none')
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        let item: InboxItemFacts = {
          id: 'pending',
          kind: 'link',
          body: latestText.current,
          rawValue: url,
          enrichment: 'pending',
          attempts: 0,
          editedAt: null,
        }
        setEnrichState('pending')
        for (;;) {
          const decision = nextEnrichment(item)
          if (decision.kind !== 'run') break
          try {
            const res = await apiSend<{
              ok: boolean
              title: string
              summary: string | null
              conversion?: LinkFacts['conversion']
            }>('/api/capture/link', 'POST', { url, extract: 'title' })
            if (cancelled) return
            item = applyEnrichment(
              item,
              { title: res.title, summary: res.summary, thumbnailRef: null },
              Date.now(),
            )
            setFacts({
              title: res.title,
              summary: res.summary,
              conversion: res.conversion ?? null,
            })
            setEnrichState('done')
            break
          } catch {
            if (cancelled) return
            item = afterEnrichmentFailure(item)
            if (item.enrichment === 'failed') {
              setEnrichState('failed')
              break
            }
          }
        }
      })()
    }, ENRICH_DEBOUNCE_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [view.sourceUrl, retryToken])

  const save = useCallback(async () => {
    if (!view.canSave || status === 'saving') return
    setStatus('saving')
    try {
      await apiSend('/api/hud/capture', 'POST', {
        ...quickCapturePayload(view),
        ...(facts?.title ? { sourceTitle: facts.title } : {}),
        ...(facts?.conversion ? { conversion: facts.conversion } : {}),
      })
      writeDraft(null)
      bumpCounters(Date.now())
      setText('')
      setFile(null)
      setKind(null)
      setDirectionOverride(null)
      setFacts(null)
      setEnrichState('none')
      setStatus('saved')
      onSaved?.()
    } catch {
      setStatus('failed')
    }
  }, [view, status, facts, onSaved])

  const restore = () => {
    if (draftOffer === null) return
    if (replaceNeedsConfirm({ text, savedAt: Date.now() })) {
      setAskReplace(true)
      return
    }
    setText(draftOffer)
    setDraftOffer(null)
  }

  const heading = view.mode.showsExistingContent
    ? t('capture.quick.heading')
    : t('capture.quick.lockHeading')
  const limitLine =
    view.limit.kind === 'wait'
      ? t(waitMessage(view.limit.retryAfterMs).template, {
          seconds: waitMessage(view.limit.retryAfterMs).seconds,
        })
      : view.limit.kind === 'warn'
        ? t('capture.quick.warn', { percent: view.limit.atPercent })
        : view.limit.kind === 'allowed' && view.limit.textOnly
          ? t('capture.quick.textOnly')
          : null

  return (
    <Panel title={heading} as="section">
      <p className="text-sm opacity-80">
        {view.mode.showsExistingContent ? t('capture.quick.hint') : t('capture.quick.lockHint')}
      </p>

      {draftOffer !== null && (
        <Callout tone="info" title={t('capture.draft.restored')}>
          <div className="mt-1 flex flex-wrap gap-2">
            <Button onClick={restore}>{t('capture.quick.draftRestore')}</Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDraftOffer(null)
                writeDraft(null)
              }}
            >
              {t('capture.quick.draftDiscard')}
            </Button>
          </div>
        </Callout>
      )}

      {askReplace && (
        <Callout tone="warning" title={t('capture.quick.draftReplace')}>
          <div className="mt-1 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                if (draftOffer !== null) setText(draftOffer)
                setAskReplace(false)
                setDraftOffer(null)
              }}
            >
              {t('capture.quick.draftReplaceYes')}
            </Button>
            <Button variant="ghost" onClick={() => setAskReplace(false)}>
              {t('capture.quick.draftReplaceNo')}
            </Button>
          </div>
        </Callout>
      )}

      <TextArea
        label={t('capture.quick.heading')}
        aria-label={t('capture.quick.heading')}
        dir={view.direction}
        rows={4}
        value={text}
        placeholder={t('capture.quick.placeholder')}
        onChange={(e) => applyText(e.target.value)}
      />

      {/* The box a learner lands on is the first place capture happens, so it dictates too. */}
      <DictateButton value={text} onChange={applyText} />

      {view.mixed && (
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1 text-xs" aria-hidden>
            {view.runs
              .filter((run) => run.text.trim() !== '')
              .map((run, index) => (
                <span
                  key={`${index}-${run.direction ?? 'neutral'}`}
                  dir={run.direction ?? dir}
                  className="rounded-md bg-black/5 px-1.5 py-0.5 dark:bg-white/10"
                >
                  {run.text.length > 24 ? `${run.text.slice(0, 24)}\u2026` : run.text}
                </span>
              ))}
          </div>
          <p className="text-xs opacity-70">{t('capture.quick.mixed')}</p>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label={t('capture.quick.kindLabel')}
          value={view.kind}
          hint={t('capture.quick.detected', {
            kind: t(`capture.quick.kind.${view.detection.kind}`),
          })}
          onChange={(e) => setKind(e.target.value as CaptureKind)}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`capture.quick.kind.${k}`)}
            </option>
          ))}
        </SelectField>

        <SelectField
          label={t('capture.quick.directionLabel')}
          value={directionOverride ?? 'auto'}
          onChange={(e) =>
            setDirectionOverride(
              e.target.value === 'auto' ? null : (e.target.value as 'ltr' | 'rtl'),
            )
          }
        >
          <option value="auto">{t('capture.quick.directionAuto')}</option>
          <option value="ltr">{t('capture.quick.directionLtr')}</option>
          <option value="rtl">{t('capture.quick.directionRtl')}</option>
        </SelectField>

        {view.mode.allowedKinds.includes('file') && (
          <label className="btn btn-ghost cursor-pointer">
            {t('capture.quick.attach')}
            <input
              type="file"
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0]
                if (!picked) return
                setFile({
                  name: picked.name,
                  bytes: picked.size,
                  isImage: picked.type.startsWith('image/'),
                })
                setKind(null)
              }}
            />
          </label>
        )}
      </div>

      {file !== null && (
        <p className="text-xs opacity-70">{t('capture.quick.attached', { name: file.name })}</p>
      )}

      {view.refusal !== null && (
        <Callout tone="danger">
          {t(view.refusal.template, {
            limitMb: Math.round(view.refusal.limitBytes / (1024 * 1024)),
          })}
        </Callout>
      )}

      {view.entryRefusal !== null && (
        <Callout tone="warning">{t(view.entryRefusal.template)}</Callout>
      )}

      {limitLine !== null && (
        <Callout tone={view.limit.kind === 'wait' ? 'danger' : 'warning'}>{limitLine}</Callout>
      )}

      {view.sourceUrl !== null && enrichState === 'pending' && (
        <p className="text-xs opacity-70">
          {t(
            pendingLine({
              id: 'pending',
              kind: 'link',
              body: text,
              rawValue: view.sourceUrl,
              enrichment: 'pending',
              attempts: 0,
              editedAt: null,
            }).template,
            { rawValue: view.sourceUrl },
          )}
        </p>
      )}
      {enrichState === 'done' && facts?.title && (
        <p dir="auto" className="text-xs opacity-70">
          {facts.title}
        </p>
      )}
      {enrichState === 'failed' && (
        <Callout tone="warning">
          {t('capture.quick.enrichFailed')}
          <div className="mt-1">
            <Button variant="ghost" onClick={() => setRetryToken((n) => n + 1)}>
              {t('capture.quick.enrichRetry')}
            </Button>
          </div>
        </Callout>
      )}

      <div className="flex items-center gap-2">
        <Button onClick={() => void save()} disabled={!view.canSave || status === 'saving'}>
          {status === 'saving' ? t('capture.quick.saving') : t('capture.quick.save')}
        </Button>
        {status === 'saved' && (
          <span className="text-sm opacity-80">{t('capture.quick.saved')}</span>
        )}
        {status === 'failed' && (
          <span role="alert" className="text-sm text-danger-text">
            {t('capture.quick.failed')}
          </span>
        )}
      </div>
    </Panel>
  )
}
