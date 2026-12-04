'use client'

/**
 * What a viewer of a shared plan sees (19.14, PLN-232). Pure props, so the markup is checked in a test.
 *
 * The payload names every field that may go out, so this panel renders only what it is given: a
 * countdown has no block titles, and the excluded list is shown as the page's own statement of what
 * was left out rather than as an absence the viewer has to guess at.
 */
import React, { useState } from 'react'

export interface SharedPayloadView {
  mode: 'plan' | 'countdown'
  publishedAt: number
  title?: string
  courseName?: string
  examDate?: string
  daysRemaining?: number
  blocks?: { title: string; dailyTarget?: number }[]
  completion?: { done: number; total: number }
  coverage?: { percent: number | null; covered?: number; total?: number; reason?: string }
  minimal?: boolean
  copyAllowed: boolean
  notes: string[]
  excluded: string[]
}

export interface SharedPlanPanelProps {
  payload: SharedPayloadView
  copied: boolean
  busy: boolean
  lang: 'en' | 'ar'
  onCopy: () => void
  t: { t: (key: string, vars?: Record<string, string>) => string }
}

export function SharedPlanPanel({
  payload,
  copied,
  busy,
  lang,
  onCopy,
  t,
}: SharedPlanPanelProps) {
  const [confirming, setConfirming] = useState(false)
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <header>
        <h1 className="text-2xl font-semibold">
          {payload.mode === 'countdown'
            ? t.t('planShare.view.countdownTitle')
            : (payload.title ?? t.t('planShare.view.title'))}
        </h1>
        {payload.courseName ? <p className="text-sm opacity-70">{payload.courseName}</p> : null}
        {payload.examDate ? (
          <p className="mt-1 text-sm">
            {t.t('planShare.view.exam', {
              date: payload.examDate,
              days: String(payload.daysRemaining ?? 0),
            })}
          </p>
        ) : null}
      </header>

      {payload.mode === 'countdown' ? (
        <section className="rounded-xl border p-4">
          {payload.coverage && payload.coverage.percent !== null ? (
            <p className="text-3xl font-semibold">{`${payload.coverage.percent}%`}</p>
          ) : (
            <p className="text-sm opacity-70">{t.t('planShare.view.noCoverage')}</p>
          )}
          <p className="mt-1 text-xs opacity-60">{t.t('planShare.view.coverageNote')}</p>
        </section>
      ) : (
        <section className="space-y-2">
          {(payload.blocks ?? []).map((block, i) => (
            <div
              key={`${block.title}-${i}`}
              className="flex items-baseline justify-between rounded-xl border p-3"
            >
              <span>{block.title}</span>
              {block.dailyTarget !== undefined ? (
                <span className="text-sm opacity-70">
                  {t.t('planShare.view.minutes', { n: String(block.dailyTarget) })}
                </span>
              ) : null}
            </div>
          ))}
          {payload.completion ? (
            <p className="text-sm opacity-70">
              {t.t('planShare.view.completion', {
                done: String(payload.completion.done),
                total: String(payload.completion.total),
              })}
            </p>
          ) : null}
        </section>
      )}

      {payload.excluded.length > 0 ? (
        <p className="text-xs opacity-60">
          {t.t('planShare.view.excluded', {
            fields: payload.excluded
              .map((field) => t.t(`planShare.field.${field}`))
              .join(t.t('planShare.view.excludedSeparator')),
          })}
        </p>
      ) : null}
      <p className="text-xs opacity-60">{t.t('planShare.view.readOnly')}</p>

      {payload.copyAllowed ? (
        confirming ? (
          <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
            <p className="text-sm">{t.t('planShare.view.copyReplaces')}</p>
            <button
              type="button"
              className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-50"
              disabled={busy || copied}
              onClick={onCopy}
            >
              {t.t('planShare.view.copyConfirm')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-50"
            disabled={busy || copied}
            onClick={() => setConfirming(true)}
          >
            {copied ? t.t('planShare.view.copied') : t.t('planShare.view.copy')}
          </button>
        )
      ) : (
        <p className="text-sm opacity-70">{t.t('planShare.view.copyOff')}</p>
      )}
    </main>
  )
}
