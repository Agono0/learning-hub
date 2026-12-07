'use client'

/**
 * The course marking scale (spec LMS-150 to LMS-152). A teacher sets the scale once per course: its
 * kind, its bands in words, the rounding rule and whether half marks are allowed. The learner reads
 * the same scale as one line before submitting. Once a mark is released the scale is held, and the
 * refusal names how many released marks would be affected.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface Band {
  from: number
  to: number
  label: string
}

export interface ScaleView {
  courseId: number
  scale: { kind: string; bands: Band[]; rounding: string; halfMarks: boolean } | null
  line: string | null
  releasedMarks: number
  canChange: boolean
  threshold: number | null
  thresholdOptions: number[]
}

const KINDS = ['points', 'percentage', 'four_level'] as const
const ROUNDING = ['half_up', 'half_even'] as const

/** One plain line for a refusal. */
export function scaleErrorKey(code: unknown): string {
  if (code === 'ranking_language') return 'l9.scale.err.ranking'
  if (code === 'label_required') return 'l9.scale.err.label'
  if (code === 'bad_bands') return 'l9.scale.err.bands'
  if (code === 'marks_released') return 'l9.scale.err.locked'
  if (code === 'bad_rounding') return 'l9.scale.err.rounding'
  if (code === 'half_not_allowed') return 'l9.scale.err.half'
  if (code === 'no_scale') return 'l9.scale.err.none'
  if (code === 'not_a_boundary') return 'l9.scale.err.boundary'
  return 'l9.scale.err.generic'
}

/** What the learner reads before submitting and on the result page. */
export function ScaleLine({ line, t }: { line: string | null; t: Translator }) {
  return (
    <p className="text-xs text-faint" data-testid="scale-line">
      {line ?? t.t('l9.scale.notSet')}
    </p>
  )
}

const input =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

export function CourseMarkScalePanel({
  courseId,
  assignmentId = null,
  locale,
}: {
  courseId: number | null
  assignmentId?: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [view, setView] = useState<ScaleView | null>(null)
  const [kind, setKind] = useState<string>('percentage')
  const [rounding, setRounding] = useState<string>('half_up')
  const [halfMarks, setHalfMarks] = useState(false)
  const [threshold, setThreshold] = useState<string>('')
  const [bands, setBands] = useState<Band[]>([
    { from: 0, to: 50, label: t.t('l9.scale.band.notYet') },
    { from: 50, to: 101, label: t.t('l9.scale.band.ready') },
  ])
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [criteria, setCriteria] = useState<{ id: string; label: string; levels: string }[]>([
    { id: 'accuracy', label: '', levels: 'weak:4, good:12' },
  ])
  const [rubricTotal, setRubricTotal] = useState<number | null>(null)
  const [rubricError, setRubricError] = useState<unknown>(null)

  const refresh = useCallback(async () => {
    if (courseId === null) return
    try {
      const res = await apiGet<ScaleView>(`/api/curriculum/marks?courseId=${courseId}`)
      setView(res)
      if (res.scale) {
        setKind(res.scale.kind)
        setRounding(res.scale.rounding)
        setHalfMarks(res.scale.halfMarks)
        setThreshold(res.threshold === null ? '' : String(res.threshold))
        if (res.scale.bands.length > 0) setBands(res.scale.bands)
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  // The rubric is its own read, and the retry has to be the same read: the scale's loader asks a
  // different question and would leave the failed rubric unanswered.
  const loadRubric = useCallback(async () => {
    if (assignmentId === null) return
    try {
      const res = await apiGet<{
        rubric: {
          criteria: { id: string; label: string; levels: { id: string; points: number }[] }[]
          totalPoints: number
        } | null
      }>(`/api/curriculum/marks?assignmentId=${assignmentId}`)
      if (res.rubric) {
        setCriteria(
          res.rubric.criteria.map((criterion) => ({
            id: criterion.id,
            label: criterion.label,
            levels: criterion.levels.map((level) => `${level.id}:${level.points}`).join(', '),
          })),
        )
        setRubricTotal(res.rubric.totalPoints)
      }
      setRubricError(null)
    } catch (e) {
      // A rubric total of none is a claim about the assignment. A read that failed cannot make it,
      // and this is not the scale's own load: say what did not load and offer the read again.
      setRubricTotal(null)
      setRubricError(e)
    }
  }, [assignmentId])

  useEffect(() => {
    void loadRubric()
  }, [loadRubric])

  if (courseId === null) return null

  const save = async () => {
    setBusy(true)
    try {
      const res = await apiSend<ScaleView>('/api/curriculum/marks', 'POST', {
        action: 'scale',
        courseId,
        kind,
        bands: kind === 'points' ? [] : bands,
        rounding,
        halfMarks,
        passThreshold: threshold === '' ? null : Number(threshold),
      })
      setView(res)
      setNote(t.t('l9.scale.saved'))
    } catch (err) {
      const detail = (err as { detail?: { code?: string; affected?: number } })?.detail
      setNote(
        detail?.code === 'marks_released' && detail.affected
          ? `${t.t('l9.scale.err.locked')} ${detail.affected}`
          : t.t(scaleErrorKey(detail?.code)),
      )
    } finally {
      setBusy(false)
    }
  }

  const saveRubric = async () => {
    if (assignmentId === null) return
    setBusy(true)
    try {
      const parsed = criteria
        .filter((criterion) => criterion.levels.trim().length > 0)
        .map((criterion) => ({
          id: criterion.id,
          label: criterion.label || criterion.id,
          levels: criterion.levels
            .split(',')
            .map((pair) => pair.trim())
            .filter(Boolean)
            .map((pair) => {
              const [levelId, points] = pair.split(':')
              return {
                id: (levelId ?? '').trim(),
                label: (levelId ?? '').trim(),
                points: Number(points),
              }
            }),
        }))
      const res = await apiSend<{ rubric: { totalPoints: number } }>(
        '/api/curriculum/marks',
        'POST',
        {
          action: 'rubric',
          assignmentId,
          criteria: parsed,
        },
      )
      setRubricTotal(res.rubric.totalPoints)
      setNote(t.t('l9.scale.rubric.saved'))
    } catch (err) {
      const detail = (err as { detail?: { code?: string } })?.detail
      setNote(t.t(scaleErrorKey(detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.scale.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.scale.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.scale.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.scale.error')}
        </p>
      ) : (
        <>
          <ScaleLine line={view?.line ?? null} t={t} />
          {view && !view.canChange ? (
            <p className="text-xs text-faint">
              {t.t('l9.scale.locked')} {view.releasedMarks}
            </p>
          ) : null}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
            className="space-y-3"
          >
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.scale.kind')}
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className={input}
                disabled={!view?.canChange && view !== null}
              >
                {KINDS.map((entry) => (
                  <option key={entry} value={entry}>
                    {t.t(`l9.scale.kind.${entry}`)}
                  </option>
                ))}
              </select>
            </label>
            {kind !== 'points'
              ? bands.map((band, index) => (
                  <div key={`${band.from}-${band.to}`} className="flex flex-wrap items-end gap-2">
                    <label className="field-grow space-y-1 text-xs text-faint">
                      {t.t('l9.scale.label')}
                      <input
                        value={band.label}
                        onChange={(e) =>
                          setBands(
                            bands.map((entry, i) =>
                              i === index ? { ...entry, label: e.target.value } : entry,
                            ),
                          )
                        }
                        className={input}
                      />
                    </label>
                    <label className="w-20 space-y-1 text-xs text-faint">
                      {t.t('l9.scale.from')}
                      <input
                        type="number"
                        value={band.from}
                        onChange={(e) =>
                          setBands(
                            bands.map((entry, i) =>
                              i === index ? { ...entry, from: Number(e.target.value) } : entry,
                            ),
                          )
                        }
                        className={input}
                      />
                    </label>
                    <label className="w-20 space-y-1 text-xs text-faint">
                      {t.t('l9.scale.to')}
                      <input
                        type="number"
                        value={band.to}
                        onChange={(e) =>
                          setBands(
                            bands.map((entry, i) =>
                              i === index ? { ...entry, to: Number(e.target.value) } : entry,
                            ),
                          )
                        }
                        className={input}
                      />
                    </label>
                  </div>
                ))
              : null}
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.scale.rounding')}
              <select
                value={rounding}
                onChange={(e) => setRounding(e.target.value)}
                className={input}
              >
                {ROUNDING.map((entry) => (
                  <option key={entry} value={entry}>
                    {t.t(`l9.scale.rounding.${entry}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.scale.threshold')}
              <select
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className={input}
              >
                <option value="">{t.t('l9.scale.threshold.none')}</option>
                {(view?.thresholdOptions ?? []).map((edge) => (
                  <option key={edge} value={edge}>
                    {edge}
                  </option>
                ))}
              </select>
              <span className="block text-xs text-faint">{t.t('l9.scale.threshold.hint')}</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={halfMarks}
                onChange={(e) => setHalfMarks(e.target.checked)}
                className="size-4 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5"
              />
              {t.t('l9.scale.half')}
            </label>
            <Button type="submit" disabled={busy}>
              {t.t('l9.scale.save')}
            </Button>
          </form>
          {assignmentId !== null ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void saveRubric()
              }}
              className="space-y-2 border-t border-neutral-200 dark:border-white/10 pt-3"
            >
              <p className="text-xs font-medium">{t.t('l9.scale.rubric')}</p>
              <p className="text-xs text-faint">{t.t('l9.scale.rubric.hint')}</p>
              {criteria.map((criterion, index) => (
                <div key={`${criterion.id}-${index}`} className="flex flex-wrap items-end gap-2">
                  <label className="w-28 space-y-1 text-xs text-faint">
                    {t.t('l9.scale.rubric.criterion')}
                    <input
                      value={criterion.id}
                      onChange={(e) =>
                        setCriteria(
                          criteria.map((entry, i) =>
                            i === index ? { ...entry, id: e.target.value } : entry,
                          ),
                        )
                      }
                      className={input}
                    />
                  </label>
                  <label className="field-grow space-y-1 text-xs text-faint">
                    {t.t('l9.scale.label')}
                    <input
                      value={criterion.label}
                      onChange={(e) =>
                        setCriteria(
                          criteria.map((entry, i) =>
                            i === index ? { ...entry, label: e.target.value } : entry,
                          ),
                        )
                      }
                      className={input}
                    />
                  </label>
                  <label className="w-40 space-y-1 text-xs text-faint">
                    {t.t('l9.scale.rubric.levels')}
                    <input
                      value={criterion.levels}
                      onChange={(e) =>
                        setCriteria(
                          criteria.map((entry, i) =>
                            i === index ? { ...entry, levels: e.target.value } : entry,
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
                  onClick={() =>
                    setCriteria([...criteria, { id: '', label: '', levels: 'weak:4, good:12' }])
                  }
                  className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                >
                  {t.t('l9.scale.rubric.add')}
                </button>
                <Button type="submit" disabled={busy}>
                  {t.t('l9.scale.rubric.save')}
                </Button>
                {rubricError ? (
                  <LocalizedLoadFailure
                    error={rubricError}
                    what={t.t('failure.what.rubricTotal')}
                    onRetry={() => void loadRubric()}
                  />
                ) : (
                  <span className="text-xs text-faint">
                    {t.t('l9.scale.rubric.total')}: {rubricTotal ?? t.t('l9.scale.rubric.none')}
                  </span>
                )}
              </div>
            </form>
          ) : null}
        </>
      )}
    </Panel>
  )
}
