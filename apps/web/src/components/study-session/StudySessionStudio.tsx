'use client'

/**
 * Targeted study sessions: choose cards by deck, tag, state, lapses, due
 * window and estimated recall, check the list, then open exactly those cards
 * in the review queue. Read-only until you answer a card there yourself.
 *
 * Start re-runs the same filters first. If the set changed since the preview
 * you are looking at, it shows the new list and waits instead of opening a
 * different set than the one you checked.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { SavedSelections } from './SavedSelections'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Badge, Button, Callout, Panel, SelectField, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { formatAppDateTime } from '@/lib/format'
import { SessionCard } from './SessionCard'
import {
  DUE_WINDOWS,
  EMPTY_FORM,
  MAX_SESSION_CARDS,
  SORTS,
  STATE_NAMES,
  buildSessionQuery,
  emptiedBy,
  type SessionForm,
  type StudySessionDto,
} from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './study-session-lane-catalogs'

const ENDPOINT = '/api/study-session/preview'

/** Catalog keys for the filter labels declared in ./types, in the same order. */
const DUE_KEY: Record<string, string> = {
  '': 'l7.study.due.any',
  '0': 'l7.study.due.now',
  '7': 'l7.study.due.d7',
  '30': 'l7.study.due.d30',
}
const SORT_KEY: Record<string, string> = {
  'most-overdue': 'l7.study.sort.overdue',
  'lowest-recall': 'l7.study.sort.recall',
  'most-lapses': 'l7.study.sort.lapses',
  newest: 'l7.study.sort.newest',
}
const STATE_KEY = [
  'l7.study.state.new',
  'l7.study.state.learning',
  'l7.study.state.review',
  'l7.study.state.relearning',
]

export function StudySessionStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [form, setForm] = useState<SessionForm>(EMPTY_FORM)
  const [applied, setApplied] = useState<Record<string, string> | null>(null)
  const [formError, setFormError] = useState('')
  const [checking, setChecking] = useState(false)
  const [changed, setChanged] = useState(false)
  const [startError, setStartError] = useState('')
  const set = <K extends keyof SessionForm>(k: K, v: SessionForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }))
  const isOn = (i: number) => form.states.includes(i)

  const decks = useQuery({
    queryKey: ['study-session', 'decks'],
    queryFn: () => apiGet<{ decks: { id: number; name: string }[] }>('/api/decks'),
  })

  const preview = useQuery({
    queryKey: ['study-session', 'preview', applied],
    enabled: applied !== null,
    queryFn: () => apiGet<StudySessionDto>(ENDPOINT, applied ?? undefined),
  })
  const data = preview.data

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const built = buildSessionQuery(form)
    if (!built.ok) {
      setFormError(built.error)
      return
    }
    setFormError('')
    setChanged(false)
    setStartError('')
    setApplied(built.query)
  }

  async function start() {
    if (!data || !applied || data.cards.length === 0) return
    setChecking(true)
    setStartError('')
    try {
      const fresh = await apiGet<StudySessionDto>(ENDPOINT, applied)
      if (fresh.fingerprint === data.fingerprint && fresh.startHref) {
        window.location.assign(fresh.startHref)
        return
      }
      qc.setQueryData(['study-session', 'preview', applied], fresh)
      setChanged(true)
    } catch {
      // This screen's own lane carries the sentence, including what to do next: the cards may have
      // changed since the preview. The generic state-message key said less.
      setStartError(t('l7.study.startError'))
    } finally {
      setChecking(false)
    }
  }

  const stuck = data ? emptiedBy(data.funnel) : null

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4" data-testid="study-session-studio">
      <form onSubmit={submit}>
        <Panel title={t('l7.study.chooseCards')} data-testid="session-controls">
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('l7.study.deck')}
              value={form.deckId}
              onChange={(e) => set('deckId', e.target.value)}
              data-testid="session-deck"
            >
              <option value="">{t('l7.study.allDecks')}</option>
              {(decks.data?.decks ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectField>
            {decks.isError && (
              <p
                className="text-xs text-status-warning-text sm:col-span-2"
                data-testid="session-decks-failed"
              >
                {t('l7.study.decks.failed')}{' '}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => void decks.refetch()}
                >
                  {t('l7.study.decks.retry')}
                </button>
              </p>
            )}
            {decks.isSuccess && (decks.data?.decks.length ?? 0) === 0 && (
              <p className="text-xs text-tertiary sm:col-span-2" data-testid="session-decks-none">
                {t('l7.study.decks.none')}{' '}
                <Link href="/decks" className="underline underline-offset-2">
                  {t('l7.study.decks.manage')}
                </Link>
              </p>
            )}
            <TextField
              label={t('l7.study.tags')}
              value={form.tags}
              onChange={(e) => set('tags', e.target.value)}
              placeholder={t('l7.study.tagsPlaceholder')}
              data-testid="session-tags"
            />
            <TextField
              label={t('l7.study.minLapses')}
              inputMode="numeric"
              value={form.minLapses}
              onChange={(e) => set('minLapses', e.target.value)}
              data-testid="session-lapses"
            />
            <TextField
              label={t('l7.study.recallBelow')}
              inputMode="numeric"
              value={form.recallBelowPct}
              onChange={(e) => set('recallBelowPct', e.target.value)}
              data-testid="session-recall"
            />
            <SelectField
              label={t('l7.study.due')}
              value={form.dueBy}
              onChange={(e) => set('dueBy', e.target.value)}
              data-testid="session-due"
            >
              {DUE_WINDOWS.map((w) => (
                <option key={w.value} value={w.value}>
                  {DUE_KEY[w.value] ? t(DUE_KEY[w.value], { days: Number(w.value) }) : w.label}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('l7.study.order')}
              value={form.sort}
              onChange={(e) => set('sort', e.target.value)}
              data-testid="session-sort"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {SORT_KEY[s.value] ? t(SORT_KEY[s.value]) : s.label}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('l7.study.limit', { max: MAX_SESSION_CARDS })}
              inputMode="numeric"
              value={form.limit}
              onChange={(e) => set('limit', e.target.value)}
              data-testid="session-limit"
            />
          </div>
          <fieldset className="mt-3">
            <legend className="text-sm font-medium">{t('l7.study.states')}</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {STATE_NAMES.map((name, i) => (
                <label
                  key={name}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-0.5 text-sm transition-colors ${
                    isOn(i)
                      ? 'border-transparent bg-(--ac-strong) font-medium text-white shadow-sm'
                      : 'border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/5'
                  } [@media(pointer:coarse)]:min-h-11`}
                >
                  <span className="relative inline-flex shrink-0 items-center">
                    <input
                      type="checkbox"
                      className={`h-4 w-4 cursor-pointer appearance-none rounded-[4px] border-2 transition-colors ${
                        isOn(i) ? 'border-white bg-white' : 'border-current/60'
                      }`}
                      checked={isOn(i)}
                      onChange={(e) =>
                        set(
                          'states',
                          e.target.checked
                            ? [...form.states, i]
                            : form.states.filter((s) => s !== i),
                        )
                      }
                      data-testid={`session-state-${i}`}
                    />
                    <Check
                      aria-hidden
                      strokeWidth={3}
                      className={`pointer-events-none absolute start-0 top-0 h-4 w-4 text-(--ac-strong) ${
                        isOn(i) ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </span>
                  {t(STATE_KEY[i] ?? '') || name}
                </label>
              ))}
            </div>
          </fieldset>
          {formError && (
            <div className="mt-3" data-testid="session-form-error">
              <Callout tone="danger">{formError}</Callout>
            </div>
          )}
          <div className="mt-3">
            <Button type="submit" loading={preview.isFetching} data-testid="session-preview">
              {t('l7.study.preview')}
            </Button>
          </div>
          <p className="mt-2 text-xs opacity-70">{t('l7.study.previewHint')}</p>
        </Panel>
      </form>

      <SavedSelections applied={applied} />

      {applied === null && (
        <div
          className="rounded-[20px] border border-dashed border-neutral-300 px-4 py-4 dark:border-(--hub-border)"
          data-testid="session-empty"
        >
          <div className="text-sm font-medium">{t('l7.study.empty.title')}</div>
          <p className="mt-1 text-xs text-tertiary">{t('l7.study.empty.body')}</p>
        </div>
      )}
      {applied !== null && preview.isError && (
        <Callout tone="danger">{t('l7.study.buildError')}</Callout>
      )}

      {data && (
        <>
          <Panel
            title={t('l7.study.yourSession')}
            actions={
              <Badge tone="accent">
                {t('l7.study.matching', { selected: data.selected, matched: data.matched })}
              </Badge>
            }
            data-testid="session-summary"
          >
            <div className="space-y-2">
              {changed && <Callout tone="warning">{t('l7.study.changed')}</Callout>}
              {data.cards.length === 0 ? (
                <Callout tone="warning">
                  {stuck
                    ? t('l7.study.noMatch.filter', { label: stuck.label })
                    : t('l7.study.noMatch')}
                </Callout>
              ) : (
                <p className="text-sm" data-testid="session-headline">
                  {t('l7.study.headline', {
                    selected: data.selected,
                    matched: data.matched,
                    scanned: data.scanned,
                    // The count beside this goes through the translator's number formatting, so the
                    // moment goes through the app's date formatter rather than an ISO slice: the
                    // slice put Latin "2026-12-05 04:54" in an otherwise translated sentence.
                    time: formatAppDateTime(new Date(data.asOf), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }),
                  })}
                </p>
              )}
              {data.truncated && (
                <div data-testid="session-truncated">
                  <Callout tone="neutral">
                    {t('l7.study.truncated', {
                      more: data.matched - data.selected,
                      selected: data.selected,
                      max: MAX_SESSION_CARDS,
                    })}
                  </Callout>
                </div>
              )}
              <ol className="space-y-1 text-xs opacity-80" data-testid="session-funnel">
                {data.funnel.map((s) => (
                  <li key={s.key} className="flex justify-between gap-3">
                    <span>{s.label}</span>
                    <span className="tabular-nums">{s.count}</span>
                  </li>
                ))}
              </ol>
              {(data.excluded.suspended > 0 ||
                data.excluded.buried > 0 ||
                data.excluded.unreadableDue > 0) && (
                <p className="text-xs opacity-70">
                  {t('l7.study.leftOut', {
                    suspended: data.excluded.suspended,
                    buried: data.excluded.buried,
                  })}
                  {data.excluded.unreadableDue > 0
                    ? t('l7.study.leftOut.unreadable', { count: data.excluded.unreadableDue })
                    : ''}
                  .
                </p>
              )}
              {data.noRecallEstimate > 0 && (
                <p className="text-xs opacity-70">
                  {t('l7.study.noRecall', { count: data.noRecallEstimate })}
                </p>
              )}
            </div>
          </Panel>

          {data.cards.length > 0 && (
            <Panel title={t('l7.study.cardsInSession')} data-testid="session-list">
              <ol className="space-y-2">
                {data.cards.map((c) => (
                  <SessionCard key={c.id} card={c} />
                ))}
              </ol>
              <p className="mt-3 text-xs opacity-70">{t('l7.study.startHint')}</p>
              {startError && (
                <div className="mt-2" data-testid="session-start-error">
                  <Callout tone="danger">{startError}</Callout>
                </div>
              )}
              <div className="mt-3">
                <Button onClick={start} loading={checking} data-testid="session-start">
                  {t('l7.study.start', { count: data.cards.length })}
                </Button>
              </div>
            </Panel>
          )}

          <Panel title={t('l7.study.howToRead')} data-testid="session-assumptions">
            <ul className="list-disc space-y-1 ps-5 text-xs opacity-80">
              {data.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </div>
  )
}
