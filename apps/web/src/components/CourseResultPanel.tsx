'use client'

/**
 * The learner's own result (spec LMS-155). The released mark, the band label, the rubric values with
 * their notes, the release date and a correction only when one happened. Nothing here compares one
 * learner with another, and a held mark says only that it is not released yet.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { resultFile, type LearnerResult } from '@learning-hub/core/grading'
import { Button, Panel } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

/** One plain line for a refusal. */
export function resultErrorKey(code: unknown): string {
  if (code === 'not_found') return 'l9.result.err.missing'
  return 'l9.result.err.generic'
}

export function ResultCard({ result }: { result: LearnerResult }) {
  const t = useAppTranslator(useStoredSetting<string>('language.locale'))
  return (
    <div className="space-y-2" data-testid="result-card">
      <p className="text-sm">
        {t.t('l9.result.mark')}:{' '}
        <bdi dir="ltr">
          {result.mark} / {result.maximum}
        </bdi>
        {result.band ? ` · ${result.band}` : ''}
      </p>
      {result.releaseDate ? (
        <p className="text-xs text-faint">
          {t.t('l9.result.date')}: {result.releaseDate}
        </p>
      ) : null}
      {result.passState ? (
        <p className="text-xs text-faint">
          {result.passState === 'passed' ? t.t('l9.result.passed') : t.t('l9.result.notYet')}
        </p>
      ) : null}
      <ul className="space-y-1">
        {result.criteria.map((criterion) => (
          <li
            key={criterion.criterionId}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2"
          >
            <p className="text-sm font-medium">
              {criterion.criterionId} · {criterion.level} · {criterion.points}
            </p>
            {criterion.note ? <p className="text-xs text-faint">{criterion.note}</p> : null}
          </li>
        ))}
      </ul>
      {result.overallNote ? <p className="text-sm">{result.overallNote}</p> : null}
      {result.history.length > 0 ? (
        <ul className="space-y-1">
          {result.history.map((entry) => (
            <li key={`${entry.at}`} className="text-xs text-faint">
              {entry.previousTotal} → {entry.newTotal} · {entry.reason}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * A learner's own result. Who the learner is comes from the session on the server, never from a
 * client-supplied id, so the panel sends only the submission it is showing.
 */
export function CourseResultPanel({
  submissionId,
  locale,
}: {
  submissionId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  /** The locale the request and its formatting use: the prop, or the reader's stored choice. */
  const activeLocale = t.locale
  const [result, setResult] = useState<LearnerResult | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (submissionId === null) return
    try {
      setResult(
        await apiGet<LearnerResult>(
          `/api/curriculum/result?submissionId=${submissionId}&locale=${activeLocale}`,
        ),
      )
      setLoad('ok')
    } catch (err) {
      setNote(t.t(resultErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
      setLoad('error')
    }
  }, [submissionId, activeLocale, t])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (submissionId === null) return null

  const download = () => {
    if (!result) return
    const body = resultFile(result, {
      mark: t.t('l9.result.mark'),
      band: t.t('l9.result.band'),
      date: t.t('l9.result.date'),
    })
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `result-${result.submissionId}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.result.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.result.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.result.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.result.error')}
        </p>
      ) : result && !result.released ? (
        <p className="text-sm text-faint">
          {result.heldReason
            ? `${t.t('l9.result.held')} ${result.heldReason}`
            : t.t('l9.result.pending')}
        </p>
      ) : result ? (
        <>
          <ResultCard result={result} />
          <Button type="button" onClick={download}>
            {t.t('l9.result.download')}
          </Button>
        </>
      ) : (
        <p className="text-sm text-faint">{t.t('l9.result.empty')}</p>
      )}
    </Panel>
  )
}
