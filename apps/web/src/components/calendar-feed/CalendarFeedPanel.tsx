'use client'

/**
 * Calendar feed addresses (spec 10.54): the link a phone or desktop calendar app subscribes to.
 *
 * The address is a secret, so the panel is built around that: it is shown exactly once, when it is
 * made or rotated, with a copy button and a plain statement that it cannot be shown again. The list
 * afterwards carries the label, what the feed may show, when a calendar app last read it, and two
 * controls: a new address (the old one stops at once, which is also the recovery path) and stop.
 *
 * The screen also states the one thing the feed does not decide: reminders for the dates it carries
 * follow the calendar app's own settings, not this app's (ARE-164 rule 2).
 */
import React, { useCallback, useEffect, useState } from 'react'
import { CalendarPlus, Check, Copy, RefreshCw, Trash2 } from 'lucide-react'
import { FEED_SCOPES, type FeedScope } from '@learning-hub/core/calendar-feed'
import { Badge, Button, EmptyState, TextField } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './calendar-feed-lane-catalogs'

/** One address as the owner's list reads it: never the address itself, only its state. */
export interface FeedRow {
  id: string
  label: string
  scopes: FeedScope[]
  createdAt: number
  lastUsedAt: number | null
  revokedAt: number | null
  token: null
}

interface FeedsResponse {
  ok: boolean
  feeds: FeedRow[]
}

/** The one response that carries the address, because nothing stored does. */
interface MadeResponse extends FeedsResponse {
  feed: FeedRow
  address: string
}

const SCOPE_KEY: Record<FeedScope, string> = {
  exams: 'l11b.feed.scope.exams',
  plan: 'l11b.feed.scope.plan',
  due: 'l11b.feed.scope.due',
}

export function CalendarFeedPanel({ locale }: { locale?: string }): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale ?? stored ?? 'en')
  const [feeds, setFeeds] = useState<FeedRow[]>([])
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')
  const [label, setLabel] = useState('')
  const [scopes, setScopes] = useState<FeedScope[]>(['exams'])
  const [busy, setBusy] = useState<string | null>(null)
  const [made, setMade] = useState<{ address: string; label: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [confirmStop, setConfirmStop] = useState<string | null>(null)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await apiGet<FeedsResponse>('/api/calendar-feed-tokens')
      setFeeds(res.feeds ?? [])
      setState('ok')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const toggleScope = (scope: FeedScope) => {
    setScopes((current) => {
      if (current.includes(scope)) {
        // An address that shows nothing would be a dead link, so the last part cannot be unticked.
        return current.length === 1 ? current : current.filter((s) => s !== scope)
      }
      return FEED_SCOPES.filter((s) => s === scope || current.includes(s))
    })
  }

  const create = async () => {
    const name = label.trim()
    if (!name) {
      setNote(t.t('l11b.feed.err.label'))
      return
    }
    setNote(null)
    setBusy('create')
    try {
      const res = await apiSend<MadeResponse>('/api/calendar-feed-tokens', 'POST', {
        label: name,
        scopes,
      })
      setFeeds(res.feeds ?? [])
      setMade({ address: res.address, label: name })
      setCopied(false)
      setLabel('')
      setState('ok')
    } catch {
      setNote(t.t('l11b.feed.err.create'))
    } finally {
      setBusy(null)
    }
  }

  const rotate = async (row: FeedRow) => {
    setNote(null)
    setBusy(row.id)
    try {
      const res = await apiSend<MadeResponse>(`/api/calendar-feed-tokens/${row.id}/rotate`, 'POST')
      setFeeds(res.feeds ?? [])
      setMade({ address: res.address, label: row.label })
      setCopied(false)
    } catch {
      setNote(t.t('l11b.feed.err.rotate'))
    } finally {
      setBusy(null)
    }
  }

  const stop = async (row: FeedRow) => {
    setNote(null)
    setBusy(row.id)
    try {
      const res = await apiSend<FeedsResponse>(`/api/calendar-feed-tokens/${row.id}`, 'DELETE')
      setFeeds(res.feeds ?? [])
      if (made && made.label === row.label) setMade(null)
      setConfirmStop(null)
    } catch {
      setNote(t.t('l11b.feed.err.stop'))
    } finally {
      setBusy(null)
    }
  }

  const copy = async () => {
    if (!made) return
    const url = `${origin}${made.address}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setNote(t.t('l11b.feed.err.copy'))
    }
  }

  const when = (ms: number) => new Date(ms).toLocaleDateString(t.locale)

  return (
    <section id="calendar-feed" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader icon={CalendarPlus} title={t.t('l11b.feed.title')} />
      <p className="text-xs text-tertiary">{t.t('l11b.feed.hint')}</p>
      <p className="text-xs text-tertiary" data-testid="feed-reminder-note">
        {t.t('l11b.feed.reminderNote')}
      </p>

      {made ? (
        <div className="space-y-2 rounded-2xl border border-amber-300/60 bg-amber-50/60 p-3 dark:border-amber-400/30 dark:bg-amber-400/10">
          <p className="text-sm font-semibold text-strong">
            {t.t('l11b.feed.addressFor', { label: made.label })}
          </p>
          <p className="break-all rounded-xl bg-white/70 px-3 py-2 font-mono text-xs text-secondary dark:bg-black/30">
            {`${origin}${made.address}`}
          </p>
          <p className="text-xs text-tertiary">{t.t('l11b.feed.shownOnce')}</p>
          <Button variant="secondary" onClick={() => void copy()}>
            {copied ? (
              <Check className="h-4 w-4" aria-hidden />
            ) : (
              <Copy className="h-4 w-4" aria-hidden />
            )}
            {copied ? t.t('l11b.feed.copied') : t.t('l11b.feed.copy')}
          </Button>
        </div>
      ) : null}

      {state === 'error' ? (
        <p role="alert" className="text-sm text-secondary">
          {t.t('l11b.feed.err.load')}
        </p>
      ) : null}

      {state === 'loading' ? (
        <p className="text-sm text-faint">{t.t('l11b.feed.loading')}</p>
      ) : feeds.length === 0 && state === 'ok' ? (
        <EmptyState
          icon={<CalendarPlus className="h-8 w-8" aria-hidden />}
          title={t.t('l11b.feed.empty')}
        >
          {t.t('l11b.feed.emptyBody')}
        </EmptyState>
      ) : (
        <div className="space-y-2">
          {feeds.map((row) => {
            const stopped = row.revokedAt !== null
            return (
              <div
                key={row.id}
                className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-3 sm:flex-row sm:items-center dark:border-(--hub-border)"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-strong">{row.label}</p>
                  <p className="text-xs text-tertiary">
                    {stopped
                      ? t.t('l11b.feed.stopped')
                      : t.t('l11b.feed.lastRead', {
                          when: row.lastUsedAt ? when(row.lastUsedAt) : t.t('l11b.feed.never'),
                        })}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {row.scopes.map((scope) => (
                      <Badge key={scope} tone="neutral">
                        {t.t(SCOPE_KEY[scope])}
                      </Badge>
                    ))}
                    <span className="text-xs text-faint">
                      {t.t('l11b.feed.made', { when: when(row.createdAt) })}
                    </span>
                  </div>
                </div>
                {stopped ? null : confirmStop === row.id ? (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="text-xs text-secondary">{t.t('l11b.feed.stopAsk')}</span>
                    <Button
                      variant="secondary"
                      loading={busy === row.id}
                      onClick={() => void stop(row)}
                    >
                      {t.t('l11b.feed.stopYes')}
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmStop(null)}>
                      {t.t('l11b.feed.stopNo')}
                    </Button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="secondary"
                      loading={busy === row.id}
                      onClick={() => void rotate(row)}
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden /> {t.t('l11b.feed.rotate')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setConfirmStop(row.id)}
                      aria-label={t.t('l11b.feed.stop')}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <TextField
            label={t.t('l11b.feed.labelField')}
            placeholder={t.t('l11b.feed.labelPlaceholder')}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Button onClick={() => void create()} loading={busy === 'create'}>
            <CalendarPlus className="h-4 w-4" aria-hidden /> {t.t('l11b.feed.create')}
          </Button>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold text-secondary">
            {t.t('l11b.feed.scopes')}
          </legend>
          <div className="flex flex-wrap gap-3">
            {FEED_SCOPES.map((scope) => (
              <label
                key={scope}
                className="flex items-center gap-2 text-sm text-secondary py-0.5 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={scopes.includes(scope)}
                  onChange={() => toggleScope(scope)}
                />
                {t.t(SCOPE_KEY[scope])}
              </label>
            ))}
          </div>
          <p className="text-xs text-faint">
            {t.t('l11b.feed.scopesCount', { count: scopes.length })}
          </p>
        </fieldset>
      </div>

      {note ? (
        <p role="alert" className="text-sm text-secondary">
          {note}
        </p>
      ) : null}
    </section>
  )
}
