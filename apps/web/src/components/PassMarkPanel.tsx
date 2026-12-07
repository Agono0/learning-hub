'use client'

/**
 * The pass mark of a course (spec LMS-027, LMS-225). A percent with up to two decimals. Staff set
 * or clear it, and the screen says in one sentence what it does: scores at or above it pass, and
 * nothing already stored changes. After a change it states how many issued certificates are under
 * the new mark, and that none was re-issued or revoked. Everyone else sees the mark in force.
 */
import { formatAppNumber } from '@/lib/format'
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface PassMarkData {
  hasExam: boolean
  specMark: number | null
  ownMark: number | null
  effective: number | null
  history: { at: number; before: number | null; after: number | null; certificatesBelow: number }[]
}

// The app's own number entry point (rule one of check-number-formatting): it
// carries the locale, the digits and the invalid-number dash. The `locale`
// argument stays for callers that already pass it; the formatter owns the value.
export const pct = (f: number, _locale?: string) =>
  formatAppNumber(f, { style: 'percent', maximumFractionDigits: 2 })

export function PassMarkSummary({
  v,
  t,
  locale,
}: {
  v: PassMarkData
  t: Translator
  locale?: string
}) {
  return (
    <div className="space-y-1 text-sm" data-testid="pass-mark-summary">
      <p>
        {v.effective === null
          ? t.t('l9.pm.none')
          : t.t('l9.pm.now', { mark: pct(v.effective, locale) })}
      </p>
      <p className="text-xs text-faint">
        {v.ownMark === null
          ? t.t('l9.pm.fromSpec')
          : t.t('l9.pm.own', { spec: v.specMark === null ? '-' : pct(v.specMark, locale) })}
      </p>
      <p className="text-xs text-faint">{t.t('l9.pm.effect')}</p>
    </div>
  )
}

export function PassMarkHistory({
  rows,
  t,
  locale,
}: {
  rows: PassMarkData['history']
  t: Translator
  locale?: string
}) {
  if (rows.length === 0) return null
  return (
    <ul className="space-y-1 text-xs text-faint" data-testid="pass-mark-history">
      {rows.map((r) => (
        <li key={`${r.at}-${r.after}`}>
          {t.t('l9.pm.change', {
            date: new Date(r.at).toLocaleDateString(t.locale, { timeZone: 'UTC' }),
            before: r.before === null ? '-' : pct(r.before, locale),
            after: r.after === null ? '-' : pct(r.after, locale),
            n: r.certificatesBelow,
          })}
        </li>
      ))}
    </ul>
  )
}

export function PassMarkPanel({ courseId, locale }: { courseId: number; locale?: string }) {
  const t = useAppTranslator(locale)
  const [data, setData] = useState<PassMarkData | null>(null)
  const [staff, setStaff] = useState(false)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<{ staff: boolean; view: PassMarkData }>(
        `/api/curriculum/pass-mark?courseId=${courseId}`,
      )
      setData(res.view)
      setStaff(res.staff)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])
  useEffect(() => {
    void refresh()
  }, [refresh])

  const save = async (percent: number | null) => {
    setBusy(true)
    try {
      const res = await apiSend<{ result: { certificatesBelow: number; issued: number } }>(
        '/api/curriculum/pass-mark',
        'POST',
        { courseId, percent },
      )
      setNote(t.t('l9.pm.saved', { n: res.result.certificatesBelow, issued: res.result.issued }))
      setText('')
      await refresh()
    } catch {
      setNote(
        t.t('l9.pm.err', {
          min: formatAppNumber(0),
          max: formatAppNumber(100),
        }),
      )
    } finally {
      setBusy(false)
    }
  }

  if (load === 'ok' && data && !data.hasExam) return null
  const parsed = Number(text)
  const valid = text.trim() !== '' && Number.isFinite(parsed) && parsed > 0 && parsed <= 100
  return (
    <Panel className="space-y-3 rounded-3xl" dir={t.dir} data-testid="pass-mark">
      <h2 className="text-base font-semibold">{t.t('l9.pm.title')}</h2>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.pm.loading')}
        </p>
      ) : load === 'error' || !data ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.pm.loadError')}
        </p>
      ) : (
        <>
          <PassMarkSummary v={data} t={t} locale={locale} />
          {staff ? (
            <div className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-sm">
                <span className="block text-xs text-faint">{t.t('l9.pm.field')}</span>
                <input
                  inputMode="decimal"
                  dir="ltr"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="[@media(pointer:coarse)]:min-h-11 w-28 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current"
                />
              </label>
              <Button
                type="button"
                disabled={busy || !valid}
                onClick={() => void save(Math.round(parsed * 100) / 100)}
              >
                {t.t('l9.pm.save')}
              </Button>
              {data.ownMark !== null ? (
                <Button type="button" disabled={busy} onClick={() => void save(null)}>
                  {t.t('l9.pm.clear')}
                </Button>
              ) : null}
            </div>
          ) : null}
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
            {note}
          </p>
          {staff ? <PassMarkHistory rows={data.history} t={t} locale={locale} /> : null}
        </>
      )}
    </Panel>
  )
}
