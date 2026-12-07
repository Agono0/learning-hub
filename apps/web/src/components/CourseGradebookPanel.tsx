'use client'

/**
 * The course gradebook (spec LMS-008). Categories carry weights, the weights are stated with their
 * sum, a set that misses 100 says so and still computes, the missing grade rule is chosen rather
 * than assumed, periods limit what counts, and every weight change shows who made it.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface CategoryScore {
  categoryId: string | null
  label: string
  earned: number
  maximum: number
  percent: number | null
  counted: number
  skipped: number
}

export interface GradebookView {
  courseId: number
  categories: { id: string; label: string; weight: number }[]
  periods: { id: string; label: string; from: number; to: number }[]
  items: {
    id: string
    label: string
    categoryId: string | null
    points: number | null
    maximum: number
    excluded?: boolean
  }[]
  missing: string
  weights: number
  warning: string | null
  total: {
    percent: number | null
    categories: CategoryScore[]
    uncategorised: CategoryScore | null
    warning: string | null
  }
  history: { action: string; detail: string; actorId: string; at: number }[]
}

/** One plain line for a refusal. */
export function gradebookErrorKey(code: unknown): string {
  if (code === 'periods_overlap') return 'l9.gb.err.overlap'
  if (code === 'bad_rule') return 'l9.gb.err.rule'
  if (code === 'not_found') return 'l9.gb.err.missing'
  return 'l9.gb.err.generic'
}

/** The weights line: the sum, and the warning with the rule the total still uses. */
export function WeightsLine({ view, locale }: { view: GradebookView; locale?: string }) {
  const t = useAppTranslator(locale)
  return (
    <div className="space-y-1" data-testid="weights-line">
      <p className="text-sm">
        {t.t('l9.gb.weights')}: {view.weights}
      </p>
      {view.warning ? <p className="text-xs text-faint">{view.warning}</p> : null}
    </div>
  )
}

const input =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

export function CourseGradebookPanel({
  courseId,
  locale,
}: {
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [view, setView] = useState<GradebookView | null>(null)
  const [rows, setRows] = useState<{ label: string; weight: string }[]>([
    { label: '', weight: '100' },
  ])
  const [missing, setMissing] = useState('skip')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /** Re-seed the weights form from a server view, so the inputs show what was stored. */
  const seedRows = useCallback((res: GradebookView) => {
    if (res.categories.length > 0) {
      setRows(
        res.categories.map((category) => ({
          label: category.label,
          weight: String(category.weight),
        })),
      )
    }
  }, [])

  const refresh = useCallback(async () => {
    if (courseId === null) return
    try {
      const res = await apiGet<GradebookView>(`/api/curriculum/gradebook?courseId=${courseId}`)
      setView(res)
      setMissing(res.missing)
      seedRows(res)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId, seedRows])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (courseId === null) return null

  const act = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      const res = await apiSend<GradebookView>('/api/curriculum/gradebook', 'POST', payload)
      setView(res)
      // The server answers with the stored weights, which can differ from what was typed (it
      // clamps and normalises). The form shows what was stored, not what was sent.
      seedRows(res)
      setNote(t.t(done))
    } catch (err) {
      setNote(t.t(gradebookErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.gb.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.gb.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.gb.loading')}
        </p>
      ) : load === 'error' ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-faint">
            {t.t('l9.gb.error')}
          </p>
          <Button variant="ghost" className="text-xs" onClick={() => void refresh()}>
            {t.t('l9.gb.retry')}
          </Button>
        </div>
      ) : view ? (
        <>
          <WeightsLine view={view} locale={t.locale} />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void act(
                {
                  action: 'categories',
                  courseId,
                  categories: rows
                    .filter((row) => row.label.trim().length > 0)
                    .map((row) => ({ label: row.label, weight: Number(row.weight) })),
                },
                'l9.gb.saved',
              )
            }}
            className="space-y-2"
          >
            {rows.map((row, index) => (
              <div key={index} className="flex flex-wrap items-end gap-2">
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.gb.category')}
                  <input
                    value={row.label}
                    onChange={(e) =>
                      setRows(
                        rows.map((entry, i) =>
                          i === index ? { ...entry, label: e.target.value } : entry,
                        ),
                      )
                    }
                    className={input}
                  />
                </label>
                <label className="w-24 space-y-1 text-xs text-faint">
                  {t.t('l9.gb.weight')}
                  <input
                    type="number"
                    value={row.weight}
                    onChange={(e) =>
                      setRows(
                        rows.map((entry, i) =>
                          i === index ? { ...entry, weight: e.target.value } : entry,
                        ),
                      )
                    }
                    className={input}
                  />
                </label>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRows([...rows, { label: '', weight: '0' }])}
                className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
              >
                {t.t('l9.gb.add')}
              </button>
              <Button type="submit" disabled={busy}>
                {t.t('l9.gb.save')}
              </Button>
            </div>
          </form>
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.gb.missing')}
            <select
              value={missing}
              onChange={(e) => {
                setMissing(e.target.value)
                void act({ action: 'missing', courseId, rule: e.target.value }, 'l9.gb.ruleSaved')
              }}
              className={input}
            >
              <option value="skip">{t.t('l9.gb.missing.skip')}</option>
              <option value="zero">{t.t('l9.gb.missing.zero')}</option>
            </select>
          </label>
          <div className="space-y-1">
            <p className="text-sm">
              {t.t('l9.gb.total')}: {view.total.percent ?? t.t('l9.gb.noTotal')}
            </p>
            <ul className="space-y-1">
              {view.total.categories.map((score) => (
                <li
                  key={score.categoryId ?? 'none'}
                  className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                >
                  {score.label} ·{' '}
                  <bdi dir="ltr">
                    {score.earned}/{score.maximum}
                  </bdi>
                  {score.percent === null ? '' : ` · ${score.percent}%`}
                  {score.skipped > 0 ? ` · ${t.t('l9.gb.skipped')} ${score.skipped}` : ''}
                </li>
              ))}
            </ul>
          </div>
          {view.history.length > 0 ? (
            <ul className="space-y-1">
              {view.history.map((entry) => (
                <li key={`${entry.at}-${entry.action}`} className="text-xs text-faint">
                  {entry.action} · {entry.detail} · {entry.actorId}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-faint">{t.t('l9.gb.empty')}</p>
      )}
    </Panel>
  )
}
