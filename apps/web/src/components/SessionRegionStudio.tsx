'use client'

/**
 * Where a session runs and the check a change raises (PRM-352). One session at a time: the region it
 * last ran in, the check waiting for an answer with both places named, and the checks it raised
 * before with how each one ended.
 *
 * The rules live in `@learning-hub/core/auth`, the API answers with a check, and
 * `@/lib/session-region-controller` writes the lines.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { KnownRegion, RegionChallenge } from '@learning-hub/core/auth/index'
import { MapPin, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  answerResultKey,
  canAnswer,
  challengeLine,
  reasonKey,
  stateLabelKey,
} from '@/lib/session-region-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface RegionView {
  region: KnownRegion | null
  open: RegionChallenge | null
  challenges: RegionChallenge[]
  keepDays: number
  waitMinutes: number
}

export function SessionRegionStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()

  const [sessionId, setSessionId] = useState('')
  const [view, setView] = useState<RegionView | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [answered, setAnswered] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  // One answer per request: a slow earlier read must never overwrite a newer one.
  const seqRef = useRef(0)

  const load = useCallback(async (id: string) => {
    const seq = ++seqRef.current
    setLoading(true)
    setFailed(false)
    try {
      const next = await apiGet<RegionView>(
        `/api/auth/session-region?sessionId=${encodeURIComponent(id)}`,
      )
      if (seq === seqRef.current) setView(next)
    } catch {
      if (seq === seqRef.current) setFailed(true)
    } finally {
      if (seq === seqRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    setAnswered(null)
    setError(null)
    const id = sessionId.trim()
    if (!id) {
      seqRef.current += 1
      setView(null)
      setFailed(false)
      setLoading(false)
      return
    }
    // Typing an id is not a request per keystroke: read once the id stops changing.
    const timer = setTimeout(() => void load(id), 350)
    return () => clearTimeout(timer)
  }, [sessionId, load])

  const answer = useCallback(
    async (challengeId: string, outcome: 'confirmed' | 'failed') => {
      setBusy(true)
      setError(null)
      try {
        const body = await apiSend<{ sessionEnds: boolean }>(
          '/api/auth/session-region/confirm',
          'POST',
          { challengeId, outcome },
        )
        setAnswered(body.sessionEnds)
        await load(sessionId.trim())
      } catch {
        setError('region.error.answer')
      } finally {
        setBusy(false)
      }
    },
    [load, sessionId],
  )

  const open = view?.open ?? null
  const openLine = open ? challengeLine(open) : null

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={t('region.title')} subtitle={t('region.subtitle')} />

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('region.pick.session')}
      >
        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">{t('region.pick.session')}</span>
          <input
            className="w-full rounded-2xl border border-black/10 bg-white/70 px-3 py-2 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/15 dark:bg-white/5"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            placeholder={t('region.pick.sessionPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
          />
          <span className="text-xs text-black/55 dark:text-white/55">
            {t('region.pick.sessionHint')}
          </span>
        </label>
      </GlassPanel>

      {!sessionId.trim() ? (
        <EmptyState title={t('region.empty.title')}>
          <p>{t('region.empty.body')}</p>
        </EmptyState>
      ) : failed ? (
        <Callout tone="danger" title={t('region.error.title')}>
          <div className="flex flex-col gap-2">
            <span>{t('region.error.body')}</span>
            <Button variant="secondary" onClick={() => void load(sessionId.trim())}>
              {t('region.error.retry')}
            </Button>
          </div>
        </Callout>
      ) : loading && !view ? (
        <Skeleton className="h-24 w-full rounded-2xl" />
      ) : (
        <>
          <GlassPanel as="section" radius={16} className="p-3 sm:p-4">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-black/40 dark:text-white/40" aria-hidden />
              <p className="text-sm font-medium">{t('region.current')}</p>
            </div>
            {view?.region ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-black/60 dark:text-white/60">
                <span className="text-sm text-black/80 dark:text-white/80">
                  {view.region.region}
                </span>
                <span>
                  {t('region.seen', {
                    time: fmt.date(new Date(view.region.seenAt), { dateStyle: 'medium' }),
                  })}
                </span>
                {view.region.confirmedAt ? (
                  <Badge tone="success">{t('region.confirmedBadge')}</Badge>
                ) : (
                  <Badge tone="neutral">{t('region.unconfirmedBadge')}</Badge>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-black/55 dark:text-white/55">
                {t('region.currentNone')}
              </p>
            )}
          </GlassPanel>

          {open && openLine ? (
            <GlassPanel
              as="section"
              radius={16}
              className="border-amber-500/30 p-3 sm:p-4"
              aria-live="polite"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert
                  className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t(reasonKey(open.reason))}</p>
                  <p className="mt-1 text-xs text-black/60 dark:text-white/60">
                    {t(openLine.key, openLine.params)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {canAnswer(open) ? (
                      <>
                        <Button disabled={busy} onClick={() => void answer(open.id, 'confirmed')}>
                          {t('region.answer.me')}
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => void answer(open.id, 'failed')}
                        >
                          {t('region.answer.notMe')}
                        </Button>
                      </>
                    ) : (
                      <p className="text-xs text-black/60 dark:text-white/60">
                        {t('region.answer.closed')}
                      </p>
                    )}
                  </div>
                  {error ? (
                    <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                      {t(error)}
                    </p>
                  ) : null}
                  {answered !== null ? (
                    <p className="mt-2 flex items-center gap-1 text-xs text-black/60 dark:text-white/60">
                      <ShieldCheck className="size-3.5" aria-hidden />
                      {t(answerResultKey(answered))}
                    </p>
                  ) : null}
                </div>
              </div>
            </GlassPanel>
          ) : null}

          <GlassPanel as="section" radius={16} className="p-3 sm:p-4">
            <p className="text-sm font-medium">{t('region.history')}</p>
            {view && view.challenges.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-2">
                {view.challenges.map((challenge) => {
                  const line = challengeLine(challenge)
                  return (
                    <li key={challenge.id} className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge
                        tone={
                          challenge.state === 'confirmed'
                            ? 'success'
                            : challenge.state === 'failed'
                              ? 'danger'
                              : 'neutral'
                        }
                      >
                        {t(stateLabelKey(challenge.state))}
                      </Badge>
                      <span className="text-black/70 dark:text-white/70">
                        {t(line.key, line.params)}
                      </span>
                      <span className="text-black/45 dark:text-white/45">
                        {fmt.date(new Date(challenge.createdAt), {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-black/55 dark:text-white/55">
                {t('region.historyNone')}
              </p>
            )}
          </GlassPanel>

          {view ? (
            <p className="text-xs text-black/45 dark:text-white/45">
              {t('region.policy', { days: view.keepDays, minutes: view.waitMinutes })}
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}
